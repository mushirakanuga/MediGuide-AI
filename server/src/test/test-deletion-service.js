/**
 * MediGuide AI — Deletion & Cascade Lifecycle Test Suite
 *
 * Verifies cascading report deletion, linked chat history removal,
 * account erasure, and storage cleanup fault tolerance using synthetic data.
 *
 * Run with: npm run test:deletion
 */

import 'dotenv/config';
import mongoose from 'mongoose';
import Report from '../models/Report.js';
import ChatHistory from '../models/ChatHistory.js';
import User from '../models/User.js';
import PendingFileCleanup from '../models/PendingFileCleanup.js';
import deletionService from '../services/deletionService.js';
import storageService from '../services/storageService.js';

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

async function runDeletionTests() {
  console.log('\n======================================================');
  console.log(' MediGuide AI — Deletion & Cascade Safety Tests');
  console.log('======================================================\n');

  const userAId = new mongoose.Types.ObjectId();
  const userBId = new mongoose.Types.ObjectId(); // Other user / attacker

  const reportA1Id = new mongoose.Types.ObjectId();
  const reportA2Id = new mongoose.Types.ObjectId();
  const reportBId = new mongoose.Types.ObjectId();

  const chatA_linkedToReport1 = new mongoose.Types.ObjectId();
  const chatA_linkedToReport2 = new mongoose.Types.ObjectId();
  const chatB_linkedToReportB = new mongoose.Types.ObjectId();

  const keyReportA1 = `reports/${userAId}/${reportA1Id}/sample1.pdf`;
  const keyReportA2 = `reports/${userAId}/${reportA2Id}/sample2.pdf`;
  const keyReportB = `reports/${userBId}/${reportBId}/sampleB.pdf`;

  // Track deleted files in storage mock
  const deletedStorageKeys = [];
  const originalDeleteFile = storageService.deleteFile;
  storageService.deleteFile = async (key) => {
    deletedStorageKeys.push(key);
    return { success: true, objectKey: key };
  };

  // Mock database stores
  let mockReports = [
    { _id: reportA1Id, userId: userAId, fileStorage: { objectKey: keyReportA1, provider: 's3' } },
    { _id: reportA2Id, userId: userAId, fileStorage: { objectKey: keyReportA2, provider: 's3' } },
    { _id: reportBId, userId: userBId, fileStorage: { objectKey: keyReportB, provider: 's3' } },
  ];

  let mockChats = [
    { _id: chatA_linkedToReport1, userId: userAId, reportId: reportA1Id },
    { _id: chatA_linkedToReport2, userId: userAId, reportId: reportA2Id },
    { _id: chatB_linkedToReportB, userId: userBId, reportId: reportBId },
  ];

  let mockUsers = [
    { _id: userAId, email: 'usera@example.com' },
    { _id: userBId, email: 'userb@example.com' },
  ];

  const originalReadyState = mongoose.connection.readyState;
  Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });

  // Intercept Mongoose queries with synthetic data
  const originalReportFindOne = Report.findOne;
  const originalReportDeleteOne = Report.deleteOne;
  const originalReportDeleteMany = Report.deleteMany;
  const originalReportFind = Report.find;
  const originalChatDeleteMany = ChatHistory.deleteMany;
  const originalUserDeleteOne = User.deleteOne;

  Report.findOne = function (query) {
    const found = mockReports.find(
      (r) => r._id.equals(query._id) && r.userId.equals(query.userId)
    );
    return Promise.resolve(found || null);
  };

  Report.deleteOne = function (query) {
    const beforeLen = mockReports.length;
    mockReports = mockReports.filter(
      (r) => !(r._id.equals(query._id) && r.userId.equals(query.userId))
    );
    return Promise.resolve({ deletedCount: beforeLen - mockReports.length });
  };

  Report.deleteMany = function (query) {
    const beforeLen = mockReports.length;
    mockReports = mockReports.filter((r) => !r.userId.equals(query.userId));
    return Promise.resolve({ deletedCount: beforeLen - mockReports.length });
  };

  Report.find = function (query) {
    const matching = mockReports.filter((r) => r.userId.equals(query.userId));
    return {
      select() {
        return {
          async lean() {
            return matching;
          },
        };
      },
    };
  };

  ChatHistory.deleteMany = function (query) {
    const beforeLen = mockChats.length;
    mockChats = mockChats.filter((c) => {
      if (query.reportId) {
        return !(c.userId.equals(query.userId) && c.reportId.equals(query.reportId));
      }
      return !c.userId.equals(query.userId);
    });
    return Promise.resolve({ deletedCount: beforeLen - mockChats.length });
  };

  User.deleteOne = function (query) {
    const beforeLen = mockUsers.length;
    mockUsers = mockUsers.filter((u) => !u._id.equals(query._id));
    return Promise.resolve({ deletedCount: beforeLen - mockUsers.length });
  };

  // Mock transaction bypass for unit testing
  deletionService.executeWithTransactionFallback = async (fn) => fn(null);

  // ── TEST 1: User A deletes Report 1 (Cascading Chat & Storage Deletion) ─────
  console.log('Test 1: Report Deletion with Cascading Chat & Storage Cleanup');
  const deleteResult = await deletionService.deleteReportScoped({
    reportId: reportA1Id,
    authenticatedUserId: userAId,
  });

  assert(deleteResult.success === true, 'deleteReportScoped completes successfully');
  assert(deleteResult.deletedChatsCount === 1, 'Cascading chat deletion removed exactly 1 linked chat');
  assert(
    mockReports.find((r) => r._id.equals(reportA1Id)) === undefined,
    'Report 1 is removed from database'
  );
  assert(
    mockChats.find((c) => c._id.equals(chatA_linkedToReport1)) === undefined,
    'Chat linked to Report 1 is removed from database'
  );
  assert(
    mockChats.find((c) => c._id.equals(chatA_linkedToReport2)) !== undefined,
    'Unrelated chat for Report 2 is preserved'
  );
  assert(
    mockReports.find((r) => r._id.equals(reportBId)) !== undefined,
    'User B\'s report is completely untouched'
  );
  assert(
    deletedStorageKeys.includes(keyReportA1),
    'Storage service was instructed to delete objectKey for Report 1'
  );

  // ── TEST 2: Cross-User Deletion Denial ─────────────────────────────────────
  console.log('\nTest 2: Cross-User Deletion Denial (IDOR Prevention)');
  await assertAsyncThrows(
    () =>
      deletionService.deleteReportScoped({
        reportId: reportBId,
        authenticatedUserId: userAId, // User A trying to delete User B's report
      }),
    'Report not found or access denied',
    'User A is strictly prevented from deleting User B\'s report'
  );
  assert(
    mockReports.find((r) => r._id.equals(reportBId)) !== undefined,
    'User B\'s report remains intact after unauthorized deletion attempt'
  );

  // ── TEST 3: Resilient Storage Failure Handling (Pending Cleanup Queue) ──────
  console.log('\nTest 3: Resilient Storage Failure Handling');
  // Configure storage mock to throw an error
  storageService.deleteFile = async () => {
    throw new Error('S3 503 Service Unavailable: Simulated Network Failure');
  };

  // Intercept PendingFileCleanup.create
  const createdPendingCleanups = [];
  const originalPendingCreate = PendingFileCleanup.create;
  PendingFileCleanup.create = async (doc) => {
    createdPendingCleanups.push(doc);
    return doc;
  };

  const deleteWithS3Failure = await deletionService.deleteReportScoped({
    reportId: reportA2Id,
    authenticatedUserId: userAId,
  });

  assert(
    deleteWithS3Failure.storageCleanup === 'pending_retry',
    'Deletion marks storageCleanup as "pending_retry" instead of crashing'
  );
  assert(
    createdPendingCleanups.length === 1 && createdPendingCleanups[0].objectKey === keyReportA2,
    'Object key safely enqueued in PendingFileCleanup for background retry'
  );
  assert(
    createdPendingCleanups[0].userId === undefined,
    'Pending cleanup record contains NO user identifiers (Strict Data Minimization)'
  );

  // ── TEST 4: Full Account Deletion (GDPR / Right to Erasure) ────────────────
  console.log('\nTest 4: Full User Account Deletion & Teardown');
  // Reset storage mock to succeed
  storageService.deleteFile = async (key) => {
    deletedStorageKeys.push(key);
    return { success: true };
  };

  const accountDeleteResult = await deletionService.deleteAccountScoped({
    authenticatedUserId: userBId,
  });

  assert(accountDeleteResult.success === true, 'deleteAccountScoped completes successfully');
  assert(accountDeleteResult.deletedReportsCount === 1, 'Deleted all reports owned by User B');
  assert(accountDeleteResult.deletedChatsCount === 1, 'Deleted all chats owned by User B');
  assert(
    mockUsers.find((u) => u._id.equals(userBId)) === undefined,
    'User B identity record removed from database'
  );
  assert(
    mockUsers.find((u) => u._id.equals(userAId)) !== undefined,
    'User A identity record preserved untouched'
  );
  assert(
    deletedStorageKeys.includes(keyReportB),
    'User B\'s stored file in object storage was purged'
  );

  // Restore originals
  storageService.deleteFile = originalDeleteFile;
  Report.findOne = originalReportFindOne;
  Report.deleteOne = originalReportDeleteOne;
  Report.deleteMany = originalReportDeleteMany;
  Report.find = originalReportFind;
  ChatHistory.deleteMany = originalChatDeleteMany;
  User.deleteOne = originalUserDeleteOne;
  PendingFileCleanup.create = originalPendingCreate;
  Object.defineProperty(mongoose.connection, 'readyState', { value: originalReadyState, configurable: true });

  // ── Summary ───────────────────────────────────────────────────────────────
  console.log('\n======================================================');
  console.log(` Tests Finished: ${passed} Passed, ${failed} Failed`);
  console.log('======================================================\n');

  process.exit(failed > 0 ? 1 : 0);
}

runDeletionTests().catch((err) => {
  console.error('Fatal deletion test error:', err);
  process.exit(1);
});
