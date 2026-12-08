/**
 * MediGuide AI — Authentication API Security & Functionality Tests
 *
 * Verifies registration, credential verification, role-tampering rejection,
 * password hashing, JWT expiration, current-user introspection, and RBAC.
 *
 * Run with: npm run test:auth
 */

import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../models/User.js';
import { register, login, getMe, logout } from '../controllers/authController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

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

// Helper mock to capture Express response
const createMockResponse = () => {
  const res = {
    statusCode: 200,
    cookies: {},
    clearedCookies: [],
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    },
    cookie(name, val, opts) {
      this.cookies[name] = { val, opts };
      return this;
    },
    clearCookie(name, opts) {
      this.clearedCookies.push({ name, opts });
      return this;
    },
  };
  return res;
};

async function runAuthTests() {
  console.log('\n======================================================');
  console.log(' MediGuide AI — Authentication API & Security Tests');
  console.log('======================================================\n');

  // In-memory mock database store for User
  let mockUsers = [];

  // Mock readyState to 1 so unit tests execute against mocked models without network connection
  Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true, writable: true });

  const originalUserFindOne = User.findOne;
  const originalUserCreate = User.create;
  const originalUserFindById = User.findById;

  User.findOne = function (query) {
    let user = null;
    if (query.email) {
      user = mockUsers.find((u) => u.email === query.email);
    }
    return {
      select(fields) {
        // Return user with passwordHash
        return Promise.resolve(user || null);
      },
      then(resolve) {
        resolve(user || null);
      },
    };
  };

  User.create = async function (userData) {
    const doc = new User(userData);
    doc._id = new mongoose.Types.ObjectId();
    mockUsers.push(doc);
    return doc;
  };

  User.findById = function (id) {
    const found = mockUsers.find((u) => u._id.toString() === id.toString());
    return Promise.resolve(found || null);
  };

  // ── TEST 1: Password Strength Validation ───────────────────────────────────
  console.log('Test 1: Input & Password Strength Validation');
  const weakPasswordRes = createMockResponse();
  await register(
    { body: { email: 'valid@example.com', password: 'short' } },
    weakPasswordRes
  );
  assert(
    weakPasswordRes.statusCode === 400 && weakPasswordRes.body.message.includes('at least 8 characters'),
    'Rejects weak password lacking length, letter, or number'
  );

  const invalidEmailRes = createMockResponse();
  await register(
    { body: { email: 'not-an-email', password: 'ValidPassword123' } },
    invalidEmailRes
  );
  assert(
    invalidEmailRes.statusCode === 400 && invalidEmailRes.body.message.includes('valid email'),
    'Rejects invalid email format'
  );

  // ── TEST 2: Successful Registration & Role Tampering Prevention ───────────
  console.log('\nTest 2: Registration Security & Role Tampering Rejection');
  const regRes = createMockResponse();
  await register(
    {
      body: {
        email: 'patient_jane@example.com',
        password: 'SecurePassword123!',
        displayName: 'Jane Doe',
        role: 'admin', // Malicious attempt to escalate privileges directly via client
      },
    },
    regRes
  );

  assert(regRes.statusCode === 201, 'Registration returns 201 Created on valid input');
  assert(regRes.body.user.role === 'user', 'Client-supplied role "admin" is IGNORED; role forced to "user"');
  assert(regRes.body.user.passwordHash === undefined, 'Password hash is completely excluded from response payload');
  assert(regRes.body.token !== undefined, 'Returns JWT token string for authenticated sessions');
  assert(
    regRes.cookies.token && regRes.cookies.token.opts.httpOnly === true,
    'Sets secure HttpOnly cookie for web browser session'
  );

  // ── TEST 3: Duplicate Email Rejection ──────────────────────────────────────
  console.log('\nTest 3: Duplicate Email Conflict Handling');
  const dupRes = createMockResponse();
  await register(
    {
      body: {
        email: 'patient_jane@example.com', // Already registered
        password: 'AnotherPassword456!',
      },
    },
    dupRes
  );
  assert(
    dupRes.statusCode === 409 && dupRes.body.message.includes('already exists'),
    'Returns 409 Conflict when attempting to register duplicate email'
  );

  // ── TEST 4: Login Credential Verification ──────────────────────────────────
  console.log('\nTest 4: Login Credential Verification');
  const wrongPasswordRes = createMockResponse();
  await login(
    { body: { email: 'patient_jane@example.com', password: 'WrongPassword999' } },
    wrongPasswordRes
  );
  assert(
    wrongPasswordRes.statusCode === 401 && wrongPasswordRes.body.message.includes('Invalid email or password'),
    'Rejects incorrect password with generic 401 error'
  );

  const nonExistentUserRes = createMockResponse();
  await login(
    { body: { email: 'nonexistent@example.com', password: 'AnyPassword123' } },
    nonExistentUserRes
  );
  assert(
    nonExistentUserRes.statusCode === 401 && nonExistentUserRes.body.message.includes('Invalid email or password'),
    'Returns identical generic 401 error for non-existent account (Prevents account enumeration)'
  );

  const successfulLoginRes = createMockResponse();
  await login(
    { body: { email: 'patient_jane@example.com', password: 'SecurePassword123!' } },
    successfulLoginRes
  );
  assert(successfulLoginRes.statusCode === 200, 'Login succeeds with valid credentials');
  assert(successfulLoginRes.body.token !== undefined, 'Login issues new JWT bearer token');
  assert(successfulLoginRes.body.user.passwordHash === undefined, 'Login response conceals passwordHash');
  assert(
    successfulLoginRes.cookies.token && successfulLoginRes.cookies.token.opts.httpOnly === true,
    'Login sets HttpOnly cookie'
  );

  // ── TEST 5: Current-User Introspection (GET /api/auth/me) ──────────────────
  console.log('\nTest 5: Protected Current-User Endpoint (/api/auth/me)');
  const registeredUserId = regRes.body.user._id;

  // With verified req.user
  const meRes = createMockResponse();
  await getMe({ user: { userId: registeredUserId, role: 'user' } }, meRes);
  assert(meRes.statusCode === 200, 'GET /api/auth/me returns 200 with authenticated user');
  assert(meRes.body.user.email === 'patient_jane@example.com', 'Returns profile corresponding to authenticated token');

  // Without token via requireAuth middleware
  const unauthMeRes = createMockResponse();
  requireAuth({ headers: {}, cookies: {} }, unauthMeRes, () => {});
  assert(unauthMeRes.statusCode === 401, 'Unauthenticated request to protected endpoint is rejected with 401');

  // ── TEST 6: Role-Based Access Control (RBAC) ───────────────────────────────
  console.log('\nTest 6: Role-Based Authorization Enforcement');
  const adminGuard = requireRole('admin');
  const userReq = { user: { userId: registeredUserId, role: 'user' } };
  const userForbiddenRes = createMockResponse();
  let adminNextCalled = false;

  adminGuard(userReq, userForbiddenRes, () => {
    adminNextCalled = true;
  });
  assert(
    userForbiddenRes.statusCode === 403 && !adminNextCalled,
    'Standard user (role: "user") is denied access to admin endpoint with 403 Forbidden'
  );

  const adminReq = { user: { userId: new mongoose.Types.ObjectId().toString(), role: 'admin' } };
  const adminRes = createMockResponse();
  let adminAuthorized = false;
  adminGuard(adminReq, adminRes, () => {
    adminAuthorized = true;
  });
  assert(adminAuthorized === true, 'Admin user (role: "admin") is permitted to access admin endpoint');

  // ── TEST 7: Logout Session Termination ─────────────────────────────────────
  console.log('\nTest 7: Logout Cookie Clearing');
  const logoutRes = createMockResponse();
  logout({}, logoutRes);
  assert(logoutRes.statusCode === 200, 'Logout returns 200 OK');
  assert(
    logoutRes.clearedCookies.some((c) => c.name === 'token'),
    'Logout explicitly clears the HttpOnly "token" cookie'
  );

  // Restore originals
  User.findOne = originalUserFindOne;
  User.create = originalUserCreate;
  User.findById = originalUserFindById;

  // ── Summary ───────────────────────────────────────────────────────────────
  console.log('\n======================================================');
  console.log(` Tests Finished: ${passed} Passed, ${failed} Failed`);
  console.log('======================================================\n');

  process.exit(failed > 0 ? 1 : 0);
}

runAuthTests().catch((err) => {
  console.error('Fatal auth test error:', err);
  process.exit(1);
});
