/**
 * MediGuide AI — ChatHistory & Cross-User Authorization Test Suite
 *
 * Verifies conversation schema constraints, message caps, JWT verification,
 * and zero-trust cross-user access denial using synthetic identities.
 *
 * Run with: npm run test:chat
 */

import 'dotenv/config';
import mongoose from 'mongoose';
import ChatHistory from '../models/ChatHistory.js';
import Report from '../models/Report.js';
import { requireAuth, getAuthenticatedUserId } from '../middleware/authMiddleware.js';
import {
  signAuthToken,
  assertReportOwnership,
  assertChatOwnership,
  assertReportBelongsToUser,
} from '../services/authOwnershipService.js';
import chatService from '../services/chatService.js';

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

async function runChatAuthTests() {
  console.log('\n======================================================');
  console.log(' MediGuide AI — Chat & Cross-User Authorization Tests');
  console.log('======================================================\n');

  const userAId = new mongoose.Types.ObjectId();
  const userBId = new mongoose.Types.ObjectId(); // Attacker / Other User
  const reportAId = new mongoose.Types.ObjectId();
  const chatAId = new mongoose.Types.ObjectId();

  // ── TEST 1: Message Role & Content Length Validation ───────────────────────
  console.log('Test 1: Chat Message Schema Constraints');
  const invalidRoleChat = new ChatHistory({
    userId: userAId,
    messages: [
      {
        role: 'system_root', // Disallowed role
        content: 'Explaining lab results',
      },
    ],
  });
  let roleErr = null;
  try {
    await invalidRoleChat.validate();
  } catch (err) {
    roleErr = err;
  }
  assert(
    roleErr && roleErr.errors['messages.0.role'],
    'Rejects disallowed message role ("system_root")'
  );

  const oversizedMessageChat = new ChatHistory({
    userId: userAId,
    messages: [
      {
        role: 'user',
        content: 'A'.repeat(4001), // Exceeds 4000 character limit
      },
    ],
  });
  let lengthErr = null;
  try {
    await oversizedMessageChat.validate();
  } catch (err) {
    lengthErr = err;
  }
  assert(
    lengthErr && lengthErr.errors['messages.0.content'],
    'Rejects message content exceeding 4,000 characters'
  );

  // ── TEST 2: Message Count Boundary (Max 100) ───────────────────────────────
  console.log('\nTest 2: Conversation Message Limit Enforcement (Max 100)');
  const hundredMessages = Array.from({ length: 100 }, (_, i) => ({
    role: i % 2 === 0 ? 'user' : 'assistant',
    content: `Synthetic educational query ${i}`,
  }));

  const maxValidChat = new ChatHistory({
    userId: userAId,
    messages: hundredMessages,
  });
  let maxValidErr = null;
  try {
    await maxValidChat.validate();
  } catch (err) {
    maxValidErr = err;
  }
  assert(!maxValidErr, 'Accepts conversation with exactly 100 messages');

  const hundredAndOneMessages = [
    ...hundredMessages,
    { role: 'user', content: '101st message' },
  ];
  const exceededChat = new ChatHistory({
    userId: userAId,
    messages: hundredAndOneMessages,
  });
  let exceededErr = null;
  try {
    await exceededChat.validate();
  } catch (err) {
    exceededErr = err;
  }
  assert(
    exceededErr && exceededErr.errors['messages'],
    'Rejects conversation exceeding 100 messages limit'
  );

  // ── TEST 3: JWT Middleware Verification ────────────────────────────────────
  console.log('\nTest 3: Auth Middleware & Identity Extraction');
  const validToken = signAuthToken({ userId: userAId.toString(), role: 'user' });

  // Test 3a: Valid token attached to request
  let reqMock = { headers: { authorization: `Bearer ${validToken}` } };
  let resMock = { status: () => resMock, json: () => {} };
  let nextCalled = false;
  requireAuth(reqMock, resMock, () => {
    nextCalled = true;
  });
  assert(nextCalled === true, 'requireAuth passes valid Bearer token to next()');
  assert(
    reqMock.user?.userId === userAId.toString(),
    'requireAuth attaches verified userId to req.user'
  );

  const extractedId = getAuthenticatedUserId(reqMock);
  assert(
    extractedId === userAId.toString(),
    'getAuthenticatedUserId correctly extracts verified user ID'
  );

  // Test 3b: Missing header rejected
  let unauthStatus = null;
  let unauthJson = null;
  const unauthRes = {
    status: (code) => {
      unauthStatus = code;
      return unauthRes;
    },
    json: (payload) => {
      unauthJson = payload;
    },
  };
  requireAuth({ headers: {} }, unauthRes, () => {});
  assert(unauthStatus === 401, 'requireAuth returns 401 when Authorization header is missing');

  // Test 3c: Invalid token rejected
  requireAuth({ headers: { authorization: 'Bearer invalid.jwt.token' } }, unauthRes, () => {});
  assert(unauthStatus === 401, 'requireAuth returns 401 when token is invalid or tampered');

  // ── TEST 4: Cross-User Access Denial & IDOR Protection ─────────────────────
  console.log('\nTest 4: Zero-Trust Cross-User Access Denial (IDOR Prevention)');

  // Stub Report and ChatHistory findOne behavior to verify atomic ownership logic
  const originalReportFindOne = Report.findOne;
  const originalChatFindOne = ChatHistory.findOne;

  // Simulate database containing a report and chat owned strictly by User A
  Report.findOne = function (query) {
    return {
      async lean() {
        if (query._id?.equals?.(reportAId) && query.userId?.equals?.(userAId)) {
          return { _id: reportAId, userId: userAId, originalFilename: 'userA_report.pdf' };
        }
        return null;
      },
      then(resolve) {
        if (query._id?.equals?.(reportAId) && query.userId?.equals?.(userAId)) {
          resolve({ _id: reportAId, userId: userAId });
        } else {
          resolve(null);
        }
      },
    };
  };

  ChatHistory.findOne = function (query) {
    return {
      async lean() {
        if (query._id?.equals?.(chatAId) && query.userId?.equals?.(userAId)) {
          return { _id: chatAId, userId: userAId, messages: [] };
        }
        return null;
      },
      then(resolve) {
        if (query._id?.equals?.(chatAId) && query.userId?.equals?.(userAId)) {
          resolve({ _id: chatAId, userId: userAId });
        } else {
          resolve(null);
        }
      },
    };
  };

  // 4a: User A accessing own report succeeds
  const reportA = await assertReportOwnership(reportAId, userAId);
  assert(reportA !== null, 'User A successfully asserts ownership of own report');

  // 4b: User B (attacker) accessing User A's report is denied (404/403)
  await assertAsyncThrows(
    () => assertReportOwnership(reportAId, userBId),
    'Report not found or access denied',
    'User B (attacker) is strictly denied access to User A\'s report'
  );

  // 4c: User B attempting to attach User A's report to a new chat is blocked
  await assertAsyncThrows(
    () => chatService.createChat({ authenticatedUserId: userBId, reportId: reportAId }),
    'Report not found or access denied',
    'User B is blocked from creating a chat referencing User A\'s report'
  );

  // 4d: User B attempting to read User A's chat is denied
  await assertAsyncThrows(
    () => assertChatOwnership(chatAId, userBId),
    'Conversation not found or access denied',
    'User B is strictly denied access to User A\'s conversation history'
  );

  // Restore originals
  Report.findOne = originalReportFindOne;
  ChatHistory.findOne = originalChatFindOne;

  // ── Summary ───────────────────────────────────────────────────────────────
  console.log('\n======================================================');
  console.log(` Tests Finished: ${passed} Passed, ${failed} Failed`);
  console.log('======================================================\n');

  process.exit(failed > 0 ? 1 : 0);
}

runChatAuthTests().catch((err) => {
  console.error('Fatal chat auth test error:', err);
  process.exit(1);
});
