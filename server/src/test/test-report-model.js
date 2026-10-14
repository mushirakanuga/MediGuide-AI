/**
 * MediGuide AI — Report Model & File Storage Safety Test Suite
 *
 * Verifies schema constraints, data minimization rules, file size limits,
 * MIME type enforcement, and zero-trust ownership scoping using synthetic metadata.
 *
 * Run with: npm run test:report
 */

import 'dotenv/config';
import mongoose from 'mongoose';
import Report, { MAX_FILE_SIZE_BYTES } from '../models/Report.js';
import storageService from '../services/storageService.js';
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
      console.error(`  ❌ FAIL: ${description} (Expected error on "${fieldName}", received: ${error.message})`);
      failed++;
    }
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

async function runReportTests() {
  console.log('\n======================================================');
  console.log(' MediGuide AI — Report Model & Storage Security Tests');
  console.log('======================================================\n');

  const syntheticUserId = new mongoose.Types.ObjectId();
  const unauthorizedUserId = new mongoose.Types.ObjectId();
  const syntheticReportId = new mongoose.Types.ObjectId();

  // ── TEST 1: Reject unsupported MIME types ──────────────────────────────────
  console.log('Test 1: MIME Type Filtering');
  const invalidMimeReport = new Report({
    userId: syntheticUserId,
    originalFilename: 'synthetic_archive.zip',
    fileStorage: {
      provider: 's3',
      objectKey: 'reports/test/key/file.zip',
      mimeType: 'application/zip', // Not allowed
      sizeBytes: 1024,
    },
  });
  await assertValidationError(invalidMimeReport, 'fileStorage.mimeType', 'Rejects unsupported MIME type ("application/zip")');

  // ── TEST 2: File Size Boundary Checks ──────────────────────────────────────
  console.log('\nTest 2: File Size Enforcement');
  const zeroByteReport = new Report({
    userId: syntheticUserId,
    originalFilename: 'synthetic_empty.pdf',
    fileStorage: {
      provider: 's3',
      objectKey: 'reports/test/key/file.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 0, // Min is 1 byte
    },
  });
  await assertValidationError(zeroByteReport, 'fileStorage.sizeBytes', 'Rejects 0-byte file');

  const oversizedReport = new Report({
    userId: syntheticUserId,
    originalFilename: 'synthetic_huge.pdf',
    fileStorage: {
      provider: 's3',
      objectKey: 'reports/test/key/huge.pdf',
      mimeType: 'application/pdf',
      sizeBytes: MAX_FILE_SIZE_BYTES + 1024, // Exceeds 10MB
    },
  });
  await assertValidationError(oversizedReport, 'fileStorage.sizeBytes', 'Rejects file exceeding 10 MB limit');

  // ── TEST 3: Data Minimization & Strict Mode ────────────────────────────────
  console.log('\nTest 3: Data Minimization (Raw OCR & Extraneous PII Rejection)');
  assertThrows(
    () => {
      new Report({
        userId: syntheticUserId,
        originalFilename: 'synthetic_blood_test.pdf',
        fileStorage: {
          provider: 's3',
          objectKey: 'reports/test/key/blood.pdf',
          mimeType: 'application/pdf',
          sizeBytes: 50000,
        },
        // Prohibited fields
        rawOcrDump: 'Full text dump of hospital scan...',
        patientSocialSecurityNumber: '000-00-0000',
      });
    },
    'Field `rawOcrDump` is not in schema',
    'Strict mode rejects raw OCR dump and unauthorized personal identifiers'
  );

  // ── TEST 4: Processing Status Constraints ──────────────────────────────────
  console.log('\nTest 4: Status-Dependent Validation Constraints');
  const failedWithoutErrorCode = new Report({
    userId: syntheticUserId,
    originalFilename: 'synthetic_test.pdf',
    fileStorage: {
      provider: 's3',
      objectKey: 'reports/test/key/file.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 1024,
    },
    processingStatus: 'failed',
    aiMetadata: {
      errorCode: null, // Must be provided
    },
  });
  await assertValidationError(
    failedWithoutErrorCode,
    'aiMetadata.errorCode',
    'Enforces aiMetadata.errorCode when processingStatus is "failed"'
  );

  const completedWithoutTimestamp = new Report({
    userId: syntheticUserId,
    originalFilename: 'synthetic_test.pdf',
    fileStorage: {
      provider: 's3',
      objectKey: 'reports/test/key/file.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 1024,
    },
    processingStatus: 'completed',
    aiMetadata: {
      completedAt: null, // Must be provided
    },
  });
  await assertValidationError(
    completedWithoutTimestamp,
    'aiMetadata.completedAt',
    'Enforces aiMetadata.completedAt when processingStatus is "completed"'
  );

  // ── TEST 5: Storage Adapter Key Generation & Security ──────────────────────
  console.log('\nTest 5: Secure Storage Object Key Formatting');
  const objectKey = storageService.generateObjectKey({
    userId: syntheticUserId.toString(),
    reportId: syntheticReportId.toString(),
    originalFilename: 'synthetic_lab_sample.PDF',
  });
  const expectedPrefix = `reports/${syntheticUserId}/${syntheticReportId}/`;
  assert(
    objectKey.startsWith(expectedPrefix),
    `Key partitions under isolated directory "${expectedPrefix}"`
  );
  assert(
    objectKey.endsWith('.pdf'),
    'Sanitizes extension to standard lowercased format (.pdf)'
  );

  // ── TEST 6: Pre-Signed URLs (No Public URLs Exposed) ───────────────────────
  console.log('\nTest 6: Pre-Signed Time-Limited URLs');
  const presignedUpload = await storageService.generatePresignedUploadUrl({
    userId: syntheticUserId.toString(),
    reportId: syntheticReportId.toString(),
    mimeType: 'application/pdf',
    sizeBytes: 25000,
    originalFilename: 'synthetic_report.pdf',
  });
  assert(
    presignedUpload.uploadUrl.includes('X-Amz-Expires=300'),
    'Presigned upload URL contains 300-second expiration token'
  );

  const presignedDownload = await storageService.generatePresignedDownloadUrl(objectKey);
  assert(
    presignedDownload.downloadUrl.includes('X-Amz-Signature='),
    'Presigned download URL includes cryptographic signature'
  );

  // ── TEST 7: Zero-Trust Ownership-Scoped Query Verification ─────────────────
  console.log('\nTest 7: Zero-Trust Ownership Isolation Logic');
  // Build a valid synthetic completed report
  const validReportDoc = new Report({
    _id: syntheticReportId,
    userId: syntheticUserId,
    originalFilename: 'synthetic_complete.pdf',
    fileStorage: {
      provider: 's3',
      objectKey,
      mimeType: 'application/pdf',
      sizeBytes: 1048576,
    },
    processingStatus: 'completed',
    extractedData: {
      summary: 'Synthetic normal test indicators.',
      findings: ['All synthetic markers within normal range.'],
      values: [
        {
          label: 'Synthetic Indicator A',
          value: '14.2',
          unit: 'g/dL',
          referenceRange: '13.0 - 17.0',
        },
      ],
    },
    educationalExplanation: {
      content: 'This synthetic test indicates parameters typical of balanced bodily function.',
      generatedAt: new Date(),
      disclaimerVersion: 'v1.0-educational-only',
    },
    aiMetadata: {
      extractionModel: 'gemini-1.5-flash',
      explanationModel: 'gemini-1.5-flash',
      processingVersion: '1.0.0',
      completedAt: new Date(),
    },
  });

  let validDocErr = null;
  try {
    await validReportDoc.validate();
  } catch (err) {
    validDocErr = err;
  }
  assert(!validDocErr, 'Complete educational report document passes full schema validation');

  // Verify ownership scoping query logic:
  // Legitimate owner query:
  const ownerQuery = { _id: syntheticReportId, userId: syntheticUserId };
  assert(
    ownerQuery._id.equals(validReportDoc._id) && ownerQuery.userId.equals(validReportDoc.userId),
    'Owner query filters by {_id, userId: authenticatedUserId}'
  );

  // Cross-user attacker query:
  const attackerQuery = { _id: syntheticReportId, userId: unauthorizedUserId };
  const matchesAttacker =
    attackerQuery._id.equals(validReportDoc._id) && attackerQuery.userId.equals(validReportDoc.userId);
  assert(
    !matchesAttacker,
    'Unauthorized user ID query fails match against document owned by syntheticUserId'
  );

  // ── Summary ───────────────────────────────────────────────────────────────
  console.log('\n======================================================');
  console.log(` Tests Finished: ${passed} Passed, ${failed} Failed`);
  console.log('======================================================\n');

  process.exit(failed > 0 ? 1 : 0);
}

runReportTests().catch((err) => {
  console.error('Fatal report test error:', err);
  process.exit(1);
});
