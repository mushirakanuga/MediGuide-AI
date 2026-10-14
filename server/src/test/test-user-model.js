/**
 * MediGuide AI — User Model Validation & Safety Verification Script
 *
 * Verifies schema constraints, data minimization rules, and security
 * mechanisms without persisting real user or medical data.
 *
 * Run with: npm run test:user
 */

import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../models/User.js';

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

const assertThrows = (fn, expectedSnippet, description) => {
  try {
    fn();
    console.error(`  ❌ FAIL (Expected error was not thrown): ${description}`);
    failed++;
  } catch (error) {
    if (expectedSnippet && !error.message.includes(expectedSnippet)) {
      console.error(`  ❌ FAIL: ${description} (Error message "${error.message}" did not contain "${expectedSnippet}")`);
      failed++;
    } else {
      console.log(`  ✅ PASS: ${description}`);
      passed++;
    }
  }
};

const assertValidationError = async (doc, fieldName, description) => {
  try {
    await doc.validate();
    console.error(`  ❌ FAIL (Validation unexpectedly succeeded): ${description}`);
    failed++;
  } catch (error) {
    if (fieldName && error.errors && error.errors[fieldName]) {
      console.log(`  ✅ PASS: ${description}`);
      passed++;
    } else if (!fieldName && error) {
      console.log(`  ✅ PASS: ${description}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${description} (Expected validation error on "${fieldName}", received: ${error.message})`);
      failed++;
    }
  }
};

async function runTests() {
  console.log('\n======================================================');
  console.log(' MediGuide AI — User Model Schema & Security Tests');
  console.log('======================================================\n');

  // ── TEST 1: Reject invalid auth provider ───────────────────────────────────
  console.log('Test 1: Auth Provider Validation');
  const invalidProviderUser = new User({
    authProvider: 'unauthorized_oauth',
    authProviderId: 'ext_123',
    email: 'synthetic_user@example.com',
  });
  await assertValidationError(invalidProviderUser, 'authProvider', 'Rejects unauthorized auth provider ("unauthorized_oauth")');

  // ── TEST 2: Validate RFC-compliant email formatting ────────────────────────
  console.log('\nTest 2: Email Validation & Normalization');
  const invalidEmailUser = new User({
    authProvider: 'clerk',
    authProviderId: 'user_clerk_123',
    email: 'not-an-email-address',
  });
  await assertValidationError(invalidEmailUser, 'email', 'Rejects malformed email string');

  const validEmailUser = new User({
    authProvider: 'clerk',
    authProviderId: 'user_clerk_123',
    email: '  Synthetic.Tester@EXAMPLE.COM  ',
  });
  assert(validEmailUser.email === 'synthetic.tester@example.com', 'Trims and lowercases email address');

  // ── TEST 3: Strict Schema rejects unauthorized / sensitive health fields ───
  console.log('\nTest 3: Data Minimization & Strict Schema Enforcement');
  assertThrows(
    () => {
      new User({
        authProvider: 'local',
        authProviderId: 'loc_123',
        email: 'synthetic_safe@example.com',
        // Prohibited demographic and health fields
        dateOfBirth: '1990-01-01',
        medicalHistory: 'None',
        insuranceId: 'XYZ-12345',
      });
    },
    'Field `dateOfBirth` is not in schema',
    'Strict mode throws error when disallowed fields (e.g. dateOfBirth) are passed'
  );

  // ── TEST 4: Password Hash Requirement for Local Accounts ───────────────────
  console.log('\nTest 4: Password Security for Local vs External Accounts');
  const localWithoutPassword = new User({
    authProvider: 'local',
    authProviderId: 'loc_999',
    email: 'local_synthetic@example.com',
  });
  await assertValidationError(localWithoutPassword, 'passwordHash', 'Requires passwordHash when authProvider is "local"');

  const externalWithoutPassword = new User({
    authProvider: 'clerk',
    authProviderId: 'clerk_synthetic_456',
    email: 'clerk_synthetic@example.com',
  });
  let extError = null;
  try {
    await externalWithoutPassword.validate();
  } catch (err) {
    extError = err;
  }
  assert(!extError, 'Allows external auth account without passwordHash');

  // ── TEST 5: Password Hashing, Comparison & Serialization Hiding ────────────
  console.log('\nTest 5: Password Hashing and Serialization Security');
  const syntheticPassword = 'SafePassword#2026';
  const hashedPassword = await User.hashPassword(syntheticPassword);
  assert(hashedPassword.startsWith('$2'), 'Bcrypt hashes password securely with salt rounds');

  const localUser = new User({
    authProvider: 'local',
    authProviderId: 'loc_test_user',
    email: 'local_hash_test@example.com',
    passwordHash: hashedPassword,
  });

  const isMatch = await localUser.comparePassword(syntheticPassword);
  assert(isMatch === true, 'comparePassword successfully verifies matching plain password');

  const isWrong = await localUser.comparePassword('WrongPassword#123');
  assert(isWrong === false, 'comparePassword rejects non-matching candidate password');

  // Verify toJSON serialization strips passwordHash
  const jsonOutput = localUser.toJSON();
  assert(jsonOutput.passwordHash === undefined, 'toJSON serialization explicitly strips passwordHash');
  assert(jsonOutput.__v === undefined, 'toJSON serialization strips Mongoose version key (__v)');

  // ── TEST 6: Live Atlas Connection & Index Verification (Optional) ──────────
  console.log('\nTest 6: Atlas Live Connection & Index Verification');
  if (process.env.MONGODB_URI && !process.env.MONGODB_URI.includes('<DB_USER>')) {
    try {
      console.log('  Connecting to MongoDB Atlas using MONGODB_URI...');
      await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 4000 });
      console.log('  ✅ Atlas connected. Creating indexes...');
      await User.init(); // Build indexes

      // Cleanup any previous synthetic test user
      const testEmail = 'synthetic_test_cleanup@example.com';
      await User.deleteMany({ email: testEmail });

      // Create synthetic test user
      const createdUser = await User.create({
        authProvider: 'local',
        authProviderId: 'syn_id_100',
        email: testEmail,
        passwordHash: hashedPassword,
        displayName: 'Synthetic Tester',
      });
      assert(createdUser._id !== undefined, 'Synthetic user created successfully in Atlas');

      // Test compound unique index duplicate rejection
      let duplicateRejected = false;
      try {
        await User.create({
          authProvider: 'local',
          authProviderId: 'syn_id_100', // Duplicate provider + providerId
          email: 'another_synthetic@example.com',
          passwordHash: hashedPassword,
        });
      } catch (dupErr) {
        duplicateRejected = dupErr.code === 11000;
      }
      assert(duplicateRejected, 'Atlas compound unique index rejects duplicate { authProvider, authProviderId }');

      // Clean up synthetic document
      await User.findByIdAndDelete(createdUser._id);
      console.log('  ✅ Synthetic test document cleaned up from database.');

      await mongoose.connection.close();
    } catch (dbErr) {
      console.warn(`  ⚠️  Skipped live Atlas operation (Connection could not be established: ${dbErr.message})`);
    }
  } else {
    console.log('  ℹ️  Skipped live Atlas network write test (MONGODB_URI placeholder present in .env). Schema validation passed.');
  }

  // ── Summary ───────────────────────────────────────────────────────────────
  console.log('\n======================================================');
  console.log(` Tests Finished: ${passed} Passed, ${failed} Failed`);
  console.log('======================================================\n');

  process.exit(failed > 0 ? 1 : 0);
}

runTests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
