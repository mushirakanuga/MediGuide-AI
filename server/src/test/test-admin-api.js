/**
 * MediGuide AI — Admin Module API & Security Tests
 *
 * Verifies:
 *  1. Non-authenticated access rejection (401)
 *  2. Regular user access rejection (403 Forbidden)
 *  3. Admin role access authorization (200 OK)
 *  4. Admin stats aggregation (users, reports, chats, AI service status, system metrics)
 *  5. Users listing and pagination
 *  6. Self-demotion protection
 *  7. User role updates (promote / demote)
 *  8. Platform-wide reports audit
 *  9. System health diagnostics
 *
 * Run with: node src/test/test-admin-api.js
 */

import 'dotenv/config';
import mongoose from 'mongoose';
import { requireAdmin } from '../middleware/adminMiddleware.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import {
  getAdminStats,
  getUsers,
  updateUserRole,
  deleteUser,
  getReportsAudit,
  getSystemHealth,
} from '../controllers/adminController.js';
import { signAuthToken } from '../services/authOwnershipService.js';
import { inMemoryUsers, inMemoryReports } from '../config/memoryStore.js';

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

async function runAdminTests() {
  console.log('\n======================================================');
  console.log(' MediGuide AI — Admin Module Security & Functionality Tests');
  console.log('======================================================\n');

  // Seed sample data in memory store for testing
  const adminId = 'admin_test_' + Date.now();
  const regularUserId = 'user_test_' + Date.now();
  const targetUserId = 'target_test_' + Date.now();

  inMemoryUsers.set(adminId, {
    _id: adminId,
    email: 'admin@mediguide.ai',
    displayName: 'Super Admin',
    role: 'admin',
    authProvider: 'local',
    createdAt: new Date().toISOString(),
  });

  inMemoryUsers.set(regularUserId, {
    _id: regularUserId,
    email: 'patient@mediguide.ai',
    displayName: 'Regular Patient',
    role: 'user',
    authProvider: 'local',
    createdAt: new Date().toISOString(),
  });

  inMemoryUsers.set(targetUserId, {
    _id: targetUserId,
    email: 'target@mediguide.ai',
    displayName: 'Target Patient',
    role: 'user',
    authProvider: 'local',
    createdAt: new Date().toISOString(),
  });

  inMemoryReports.set('report_test_1', {
    _id: 'report_test_1',
    userId: regularUserId,
    originalFilename: 'blood-test-panel.pdf',
    processingStatus: 'completed',
    fileStorage: {
      provider: 'local',
      mimeType: 'application/pdf',
      sizeBytes: 245000,
    },
    extractedData: {
      findings: ['Normal glucose', 'Slightly elevated LDL'],
      values: [{ label: 'LDL', value: '142', unit: 'mg/dL' }],
    },
    educationalExplanation: { content: 'Educational analysis provided.' },
    uploadedAt: new Date().toISOString(),
  });

  // ── TEST 1: Unauthenticated request rejected with 401 ─────────────────────
  console.log('--- Test 1: Unauthenticated access rejection ---');
  {
    const req = { user: null };
    const res = createMockResponse();
    let nextCalled = false;
    requireAdmin(req, res, () => { nextCalled = true; });

    assert(res.statusCode === 401, 'Unauthenticated request receives 401 status');
    assert(nextCalled === false, 'Next middleware is NOT invoked on unauthenticated request');
    assert(res.body?.status === 'error', 'Error response status returned');
  }

  // ── TEST 2: Regular user rejected with 403 Forbidden ──────────────────────
  console.log('\n--- Test 2: Regular user RBAC enforcement (403 Forbidden) ---');
  {
    const req = { user: { userId: regularUserId, role: 'user' } };
    const res = createMockResponse();
    let nextCalled = false;
    requireAdmin(req, res, () => { nextCalled = true; });

    assert(res.statusCode === 403, 'Regular user receives 403 Forbidden');
    assert(nextCalled === false, 'Next middleware is NOT invoked for regular user');
    assert(
      res.body?.message?.includes('Administrator privileges required'),
      'Clear administrator error message returned'
    );
  }

  // ── TEST 3: Admin role authorized (calls next) ───────────────────────────
  console.log('\n--- Test 3: Admin role authorized ---');
  {
    const req = { user: { userId: adminId, role: 'admin' } };
    const res = createMockResponse();
    let nextCalled = false;
    requireAdmin(req, res, () => { nextCalled = true; });

    assert(nextCalled === true, 'Admin successfully passes requireAdmin middleware');
    assert(res.statusCode === 200, 'Status code remains 200 (not modified by error)');
  }

  // ── TEST 4: Platform statistics aggregation ──────────────────────────────
  console.log('\n--- Test 4: Admin stats overview aggregation ---');
  {
    const req = { user: { userId: adminId, role: 'admin' } };
    const res = createMockResponse();
    await getAdminStats(req, res);

    assert(res.statusCode === 200, 'getAdminStats returns 200 OK');
    assert(res.body?.status === 'success', 'Status is success');
    assert(res.body?.data?.users?.total >= 3, 'User count is correctly computed');
    assert(res.body?.data?.users?.admins >= 1, 'Admin user count is tracked');
    assert(res.body?.data?.reports?.total >= 1, 'Report count is tracked');
    assert(res.body?.data?.aiService?.provider === 'Google Gemini', 'AI service telemetry included');
    assert(typeof res.body?.data?.system?.uptimeSeconds === 'number', 'System runtime uptime included');
  }

  // ── TEST 5: User listing & pagination ────────────────────────────────────
  console.log('\n--- Test 5: Users directory with pagination and search ---');
  {
    const req = {
      user: { userId: adminId, role: 'admin' },
      query: { page: '1', limit: '10' },
    };
    const res = createMockResponse();
    await getUsers(req, res);

    assert(res.statusCode === 200, 'getUsers returns 200 OK');
    assert(Array.isArray(res.body?.data?.users), 'Returns array of users');
    assert(res.body?.data?.pagination?.total >= 3, 'Pagination metadata accurately returned');
    const sampleUser = res.body?.data?.users?.[0];
    assert(sampleUser && sampleUser.email, 'User objects contain email');
    assert(sampleUser.passwordHash === undefined, 'Password hashes are STRICTLY excluded');
  }

  // ── TEST 6: Self-demotion protection ─────────────────────────────────────
  console.log('\n--- Test 6: Self-demotion lockout protection ---');
  {
    const req = {
      user: { userId: adminId, role: 'admin' },
      params: { id: adminId },
      body: { role: 'user' },
    };
    const res = createMockResponse();
    await updateUserRole(req, res);

    assert(res.statusCode === 400, 'Self-demotion rejected with 400 Bad Request');
    assert(
      res.body?.message?.includes('cannot demote your own account'),
      'Helpful explanation preventing self-lockout returned'
    );
  }

  // ── TEST 7: Role update for another user ──────────────────────────────────
  console.log('\n--- Test 7: Promoting user to admin role ---');
  {
    const req = {
      user: { userId: adminId, role: 'admin' },
      params: { id: targetUserId },
      body: { role: 'admin' },
    };
    const res = createMockResponse();
    await updateUserRole(req, res);

    assert(res.statusCode === 200, 'updateUserRole returns 200 OK');
    assert(res.body?.data?.user?.role === 'admin', 'Target user successfully promoted to admin');
  }

  // ── TEST 8: Reports audit log ─────────────────────────────────────────────
  console.log('\n--- Test 8: Platform-wide reports audit log ---');
  {
    const req = {
      user: { userId: adminId, role: 'admin' },
      query: { page: '1', limit: '10' },
    };
    const res = createMockResponse();
    await getReportsAudit(req, res);

    assert(res.statusCode === 200, 'getReportsAudit returns 200 OK');
    assert(Array.isArray(res.body?.data?.reports), 'Returns array of audited reports');
    assert(res.body?.data?.reports?.length >= 1, 'Audited report entries found');
    const audited = res.body?.data?.reports?.[0];
    assert(audited?.originalFilename === 'blood-test-panel.pdf', 'Audit report filename matched');
    assert(audited?.owner?.email !== undefined, 'Report owner details populated');
  }

  // ── TEST 9: System health diagnostics ─────────────────────────────────────
  console.log('\n--- Test 9: System telemetry & diagnostics ---');
  {
    const req = { user: { userId: adminId, role: 'admin' } };
    const res = createMockResponse();
    await getSystemHealth(req, res);

    assert(res.statusCode === 200, 'getSystemHealth returns 200 OK');
    assert(res.body?.data?.server?.status === 'online', 'Server status is online');
    assert(res.body?.data?.aiEngine?.configuredModel !== undefined, 'AI engine model inspected');
    assert(res.body?.data?.database?.driver === 'Mongoose', 'Database telemetry inspected');
  }

  // ── Summary ───────────────────────────────────────────────────────────────
  console.log('\n======================================================');
  console.log(` Tests Completed: ${passed} Passed, ${failed} Failed`);
  console.log('======================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runAdminTests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
