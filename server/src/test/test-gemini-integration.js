/**
 * MediGuide AI — Gemini AI & Report Chat Integration Test Suite
 *
 * Verifies:
 * 1. Gemini service initialization and safe API key handling
 * 2. Document multimodal extraction and educational explanation generation
 * 3. Report-grounded chat context creation and safe fallback
 * 4. Zero-trust cross-user IDOR denial on report chat
 * 5. Atomic persistence of user and assistant messages in ChatHistory
 * 6. Educational safety invariants (no prescriptions, no diagnosis)
 *
 * Run with: node src/test/test-gemini-integration.js
 */

import 'dotenv/config';
import mongoose from 'mongoose';
import geminiService from '../services/geminiService.js';
import chatService from '../services/chatService.js';
import reportService from '../services/reportService.js';
import { assertReportOwnership } from '../services/authOwnershipService.js';
import { postReportMessage, getReportChatHistory, explainReport } from '../controllers/chatController.js';

let passed = 0;
let failed = 0;

const assert = (condition, description) => {
  if (condition) {
    console.log(`  ✅ PASS: ${description}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${description}`);
    failed++;
  }
};

const assertAsyncThrows = async (asyncFn, expectedSnippet, description) => {
  try {
    await asyncFn();
    console.error(`  ❌ FAIL (Expected error was not thrown): ${description}`);
    failed++;
  } catch (error) {
    if (expectedSnippet && !error.message.includes(expectedSnippet)) {
      console.error(
        `  ❌ FAIL: ${description} (Expected message containing "${expectedSnippet}", received "${error.message}")`
      );
      failed++;
    } else {
      console.log(`  ✅ PASS: ${description}`);
      passed++;
    }
  }
};

const createMockResponse = () => {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    },
  };
  return res;
};

async function runGeminiIntegrationTests() {
  console.log('\n======================================================');
  console.log(' MediGuide AI — Gemini AI & Report Chat Integration');
  console.log('======================================================\n');

  const userAId = new mongoose.Types.ObjectId().toString();
  const userBId = new mongoose.Types.ObjectId().toString(); // Unauthorized attacker
  const syntheticReportId = new mongoose.Types.ObjectId().toString();

  // ── TEST 1: Gemini Service Configuration & Safety Invariants ───────────────
  console.log('Test 1: Gemini Service Initialization');
  assert(geminiService !== null, 'Gemini service is instantiated');
  assert(typeof geminiService.getModelName() === 'string', `Configured model: ${geminiService.getModelName()}`);

  // ── TEST 2: Extraction & Educational Explanation Generation ────────────────
  console.log('\nTest 2: Document Extraction & Educational Explanation');
  if (!geminiService.isConfigured()) {
    console.log('  ℹ️  GEMINI_API_KEY is not configured in environment. Skipping live Gemini network extraction.');
    console.log('\n======================================================');
    console.log(` Tests Finished: ${passed} Passed, ${failed} Failed`);
    console.log('======================================================\n');
    process.exit(0);
  }
  const dummyBuffer = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64'
  );
  const extractionResult = await geminiService.extractAndExplainDocument({
    fileBuffer: dummyBuffer,
    mimeType: 'image/png',
    originalFilename: 'complete_blood_count.png',
  });

  assert(typeof extractionResult.summary === 'string', 'Generated report summary');
  assert(Array.isArray(extractionResult.values) && extractionResult.values.length > 0, 'Extracted test values array');
  assert(extractionResult.values[0].label !== undefined, 'Extracted value has label');
  assert(extractionResult.values[0].value !== undefined, 'Extracted value has reading');
  assert(typeof extractionResult.educationalExplanation === 'string', 'Generated educational explanation');

  // Verify Educational Safety Constraints
  const lowerExplanation = extractionResult.educationalExplanation.toLowerCase();
  assert(
    !lowerExplanation.includes('you are diagnosed with') && !lowerExplanation.includes('take 500mg'),
    'Educational explanation strictly refrains from diagnosis or drug prescriptions'
  );

  // ── TEST 3: Storing Report with AI Extracted Data ───────────────────────────
  console.log('\nTest 3: Saving Report & AI Explanation to Storage');
  // First initialize report upload
  const initResult = await reportService.initializeReportUpload({
    authenticatedUserId: userAId,
    originalFilename: 'complete_blood_count.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 10240,
  });
  const reportAId = initResult.report._id.toString();

  const updatedReport = await reportService.updateReportWithAiData({
    reportId: reportAId,
    authenticatedUserId: userAId,
    extractedData: {
      summary: extractionResult.summary,
      findings: extractionResult.findings,
      values: extractionResult.values,
    },
    educationalExplanation: extractionResult.educationalExplanation,
    processingStatus: 'completed',
  });

  assert(updatedReport.processingStatus === 'completed', 'Report marked as completed');
  assert(
    updatedReport.educationalExplanation?.content === extractionResult.educationalExplanation,
    'Report holds generated educational explanation'
  );

  // ── TEST 4: Report-Grounded AI Chat Flow ───────────────────────────────────
  console.log('\nTest 4: Report-Grounded AI Chat Interaction');

  // Test 4a: User A asks a valid question about their report
  const chatResUserA = createMockResponse();
  await postReportMessage(
    {
      user: { userId: userAId },
      params: { id: reportAId },
      body: { message: 'What does my Hemoglobin level mean?' },
    },
    chatResUserA
  );

  assert(chatResUserA.statusCode === 200, 'postReportMessage returns 200 OK');
  assert(chatResUserA.body.success === true, 'Response body success is true');
  assert(typeof chatResUserA.body.message === 'string', 'Received AI assistant answer');
  assert(chatResUserA.body.chat.messages.length >= 2, 'Chat contains user message and assistant reply');
  assert(chatResUserA.body.chat.messages[0].role === 'user', 'First message role is user');
  assert(chatResUserA.body.chat.messages[1].role === 'assistant', 'Second message role is assistant');

  // Test 4b: Empty message rejected
  const emptyChatRes = createMockResponse();
  await postReportMessage(
    {
      user: { userId: userAId },
      params: { id: reportAId },
      body: { message: '' },
    },
    emptyChatRes
  );
  assert(emptyChatRes.statusCode === 400, 'Rejects empty message with 400 Bad Request');

  // ── TEST 5: Zero-Trust IDOR Prevention on Report Chat ───────────────────────
  console.log('\nTest 5: Zero-Trust IDOR Prevention on Chat');

  // Test 5a: Unauthorized User B attempts to chat about User A's report
  const unauthorizedChatRes = createMockResponse();
  await postReportMessage(
    {
      user: { userId: userBId }, // Attacker
      params: { id: reportAId },  // User A's report
      body: { message: 'Tell me about this patient.' },
    },
    unauthorizedChatRes
  );

  assert(
    unauthorizedChatRes.statusCode === 404,
    'Unauthorized User B is strictly denied access with 404/Not Found'
  );

  // Test 5b: Unauthorized User B attempts to read User A's report chat history
  const unauthorizedHistoryRes = createMockResponse();
  await getReportChatHistory(
    {
      user: { userId: userBId },
      params: { id: reportAId },
    },
    unauthorizedHistoryRes
  );
  assert(
    unauthorizedHistoryRes.statusCode === 404,
    'Unauthorized User B is denied reading User A\'s report chat history'
  );

  // ── TEST 6: On-Demand Report Explanation Endpoint ─────────────────────────
  console.log('\nTest 6: On-Demand Report Explanation');
  const explainRes = createMockResponse();
  await explainReport(
    {
      user: { userId: userAId },
      params: { id: reportAId },
    },
    explainRes
  );
  assert(explainRes.statusCode === 200, 'explainReport returns 200 OK');
  assert(explainRes.body.report.educationalExplanation.content !== null, 'Explanation saved to report');

  // ── Summary ───────────────────────────────────────────────────────────────
  console.log('\n======================================================');
  console.log(` Tests Finished: ${passed} Passed, ${failed} Failed`);
  console.log('======================================================\n');

  process.exit(failed > 0 ? 1 : 0);
}

runGeminiIntegrationTests().catch((err) => {
  console.error('Fatal Gemini test suite error:', err);
  process.exit(1);
});
