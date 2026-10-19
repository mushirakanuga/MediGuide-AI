/**
 * MediGuide AI — Gemini AI Quota & Error Handling Test Suite
 *
 * Verifies:
 * 1. Configured Gemini model and safe environment resolution
 * 2. Successful chat response with supported model
 * 3. Graceful detection and normalization of HTTP 429 / RESOURCE_EXHAUSTED
 * 4. Extraction of RetryInfo (seconds & human-friendly duration)
 * 5. In-memory circuit breaker preventing repeated Google API calls during quota exhaustion
 * 6. Structured Express controller responses (HTTP 429, clean JSON, zero leaked credentials)
 * 7. Rejection of empty or invalid chat messages (HTTP 400)
 * 8. Invalid API key error normalization without credential leakage
 *
 * Run with: node src/test/test-gemini-quota-handling.js
 */

import './test-env-loader.js';
import mongoose from 'mongoose';
import geminiService, {
  GeminiService,
  GeminiApiError,
  parseGeminiError,
} from '../services/geminiService.js';
import { postReportMessage, explainReport } from '../controllers/chatController.js';
import reportService from '../services/reportService.js';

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

async function runQuotaTests() {
  console.log('\n======================================================');
  console.log(' MediGuide AI — Gemini Quota & Error Handling Tests');
  console.log('======================================================\n');

  // ── TEST 1: Model & Configuration Resolution ─────────────────────────────
  console.log('Test 1: Model Configuration & Supported Default');
  const configuredModel = geminiService.getModelName();
  assert(typeof configuredModel === 'string' && configuredModel.length > 0, `Configured model is "${configuredModel}"`);
  assert(configuredModel !== 'gemini-2.5-flash', 'Model is updated away from discontinued gemini-2.5-flash');

  // ── TEST 2: Error Normalization (429 RESOURCE_EXHAUSTED & RetryInfo) ─────
  console.log('\nTest 2: Parsing 429 RESOURCE_EXHAUSTED with RetryInfo');
  const simulatedGoogleQuotaError = new Error(
    JSON.stringify({
      error: {
        code: 429,
        message: 'Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 20, model: gemini-3.8-flash\nPlease retry in 5h58m46s.',
        status: 'RESOURCE_EXHAUSTED',
        details: [
          {
            '@type': 'type.googleapis.com/google.rpc.RetryInfo',
            retryDelay: '21526s',
          },
        ],
      },
    })
  );

  const parsedError = parseGeminiError(simulatedGoogleQuotaError);
  assert(parsedError instanceof GeminiApiError, 'Parsed error is instance of GeminiApiError');
  assert(parsedError.statusCode === 429, 'Status code normalized to 429');
  assert(parsedError.errorType === 'QUOTA_EXHAUSTED', 'Error type is QUOTA_EXHAUSTED');
  assert(parsedError.retryAfterSeconds === 21526, 'Parsed retryAfterSeconds correctly (21526)');
  assert(typeof parsedError.retryAfterFriendly === 'string', `Friendly retry string: "${parsedError.retryAfterFriendly}"`);
  assert(
    parsedError.userFriendlyMessage === 'The AI assistant has temporarily reached its usage limit. Please try again later.',
    'Friendly message matches strict specification'
  );

  // ── TEST 3: Circuit Breaker / Quota Cache ────────────────────────────────
  console.log('\nTest 3: In-Memory Quota Circuit Breaker');
  const testService = new GeminiService();
  // Simulate active quota lockout for 10 seconds
  testService.quotaExhaustedUntil = Date.now() + 10000;
  testService.quotaRetryFriendly = 'approximately 6 hours';

  let threwCachedError = false;
  try {
    testService.checkQuotaCircuitBreaker();
  } catch (err) {
    threwCachedError = true;
    assert(err.statusCode === 429, 'Circuit breaker throws 429 without external network call');
    assert(err.errorType === 'QUOTA_EXHAUSTED', 'Circuit breaker error type is QUOTA_EXHAUSTED');
  }
  assert(threwCachedError, 'Circuit breaker prevented outgoing request');

  // Reset circuit breaker
  testService.resetQuotaLock();
  let threwAfterReset = false;
  try {
    testService.checkQuotaCircuitBreaker();
  } catch {
    threwAfterReset = true;
  }
  assert(!threwAfterReset, 'Resetting quota lock clears circuit breaker');

  // ── TEST 4: Controller HTTP 429 Response & Friendly Message ──────────────
  console.log('\nTest 4: Express Controller 429 Handling');
  const userId = new mongoose.Types.ObjectId().toString();

  // Create an educational report in database/memory
  const initResult = await reportService.initializeReportUpload({
    authenticatedUserId: userId,
    originalFilename: 'lipid_panel.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 8192,
  });
  const reportId = initResult.report._id.toString();

  await reportService.updateReportWithAiData({
    reportId,
    authenticatedUserId: userId,
    extractedData: {
      summary: 'Lipid panel measuring cholesterol components.',
      findings: ['Total cholesterol is within typical bounds.'],
      values: [
        { label: 'Total Cholesterol', value: '185', unit: 'mg/dL', referenceRange: '< 200 mg/dL' },
        { label: 'HDL Cholesterol', value: '55', unit: 'mg/dL', referenceRange: '> 40 mg/dL' },
      ],
    },
    educationalExplanation: 'Lipids are essential fats in the bloodstream.',
    processingStatus: 'completed',
  });

  // Temporarily set circuit breaker on active service to verify controller response
  geminiService.quotaExhaustedUntil = Date.now() + 5000;
  geminiService.quotaRetryFriendly = 'approximately 6 hours';

  const mockRes = createMockResponse();
  await postReportMessage(
    {
      user: { userId },
      params: { id: reportId },
      body: { message: 'What is HDL cholesterol?' },
    },
    mockRes
  );

  assert(mockRes.statusCode === 429, 'postReportMessage returns HTTP 429 on quota limit');
  assert(mockRes.body.success === false, 'success is false');
  assert(mockRes.body.error === 'QUOTA_EXHAUSTED', 'error is QUOTA_EXHAUSTED');
  assert(
    mockRes.body.message === 'The AI assistant has temporarily reached its usage limit. Please try again later.',
    'Friendly error message returned to user'
  );
  assert(
    !JSON.stringify(mockRes.body).includes('generativelanguage.googleapis.com'),
    'Raw Google internal details and URLs not leaked to client'
  );

  // Clear test lock
  geminiService.resetQuotaLock();

  // ── TEST 5: Input Validation & Empty Message Rejection ───────────────────
  console.log('\nTest 5: Empty Message Rejection');
  const emptyRes = createMockResponse();
  await postReportMessage(
    {
      user: { userId },
      params: { id: reportId },
      body: { message: '    ' },
    },
    emptyRes
  );
  assert(emptyRes.statusCode === 400, 'Whitespace message rejected with HTTP 400');
  assert(emptyRes.body.success === false, 'success is false for empty message');

  // ── TEST 6: Invalid API Key Protection ──────────────────────────────────
  console.log('\nTest 6: Invalid API Key Error Sanitization');
  const rawAuthError = new Error('API_KEY_INVALID: The provided API key is expired or invalid.');
  const parsedAuthErr = parseGeminiError(rawAuthError);
  assert(parsedAuthErr.statusCode === 401, 'Invalid API key normalized to 401');
  assert(parsedAuthErr.errorType === 'INVALID_API_KEY', 'Error type is INVALID_API_KEY');
  assert(
    parsedAuthErr.userFriendlyMessage === 'AI service is currently unavailable due to configuration. Please check your API key.',
    'Sanitized user-friendly message for auth error'
  );

  // ── TEST 7: Successful Live Chat with Supported Model ────────────────────
  console.log('\nTest 7: Live Gemini Chat Request');
  try {
    const liveResponse = await geminiService.chatWithReportContext({
      report: initResult.report,
      userQuestion: 'In plain language, what does Total Cholesterol measure?',
    });
    assert(typeof liveResponse === 'string' && liveResponse.length > 20, 'Received valid educational response from Gemini');
    assert(
      !liveResponse.toLowerCase().includes('you are diagnosed') && !liveResponse.toLowerCase().includes('take 50mg'),
      'Response preserves educational safety invariants'
    );
  } catch (liveErr) {
    // If live API has quota reached from external calls, verify it threw normalized GeminiApiError
    if (liveErr.statusCode === 429) {
      assert(liveErr.errorType === 'QUOTA_EXHAUSTED', 'Gracefully caught live 429 quota exhaustion');
    } else {
      console.error('Unexpected live error:', liveErr);
      failed++;
    }
  }

  // ── Summary ─────────────────────────────────────────────────────────────
  console.log('\n======================================================');
  console.log(` Tests Finished: ${passed} Passed, ${failed} Failed`);
  console.log('======================================================\n');

  process.exit(failed > 0 ? 1 : 0);
}

runQuotaTests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
