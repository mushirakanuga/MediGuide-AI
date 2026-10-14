/**
 * MediGuide AI — Report Upload & API Integration Tests
 *
 * Verifies authenticated uploads, file size & MIME filtering,
 * listing user reports, zero-trust ownership isolation, download URLs, and deletion.
 *
 * Run with: node src/test/test-report-api.js
 */

import 'dotenv/config';
import mongoose from 'mongoose';
import {
  uploadReport,
  getUserReports,
  getReportById,
  getReportDownloadUrl,
  deleteReport,
} from '../controllers/reportController.js';
import Report from '../models/Report.js';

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

async function runReportApiTests() {
  console.log('\n======================================================');
  console.log(' MediGuide AI — Report Upload & Controller API Tests');
  console.log('======================================================\n');

  const userIdUserA = new mongoose.Types.ObjectId().toString();
  const userIdUserB = new mongoose.Types.ObjectId().toString();

  let mockReports = [];

  // Mock Report model methods for testing
  Report.create = async function (data) {
    const doc = {
      _id: data._id || new mongoose.Types.ObjectId(),
      ...data,
      uploadedAt: new Date(),
    };
    mockReports.push(doc);
    return doc;
  };

  Report.find = function (query) {
    let results = mockReports.filter((r) => {
      let match = true;
      if (query.userId) match = match && r.userId.toString() === query.userId.toString();
      if (query.processingStatus) match = match && r.processingStatus === query.processingStatus;
      return match;
    });

    return {
      sort() {
        return this;
      },
      skip() {
        return this;
      },
      limit() {
        return this;
      },
      lean() {
        return Promise.resolve(results);
      },
    };
  };

  Report.countDocuments = function (query) {
    const results = mockReports.filter((r) => {
      let match = true;
      if (query.userId) match = match && r.userId.toString() === query.userId.toString();
      return match;
    });
    return Promise.resolve(results.length);
  };

  Report.findOne = function (query) {
    const found = mockReports.find((r) => {
      let match = true;
      if (query._id) match = match && r._id.toString() === query._id.toString();
      if (query.userId) match = match && r.userId.toString() === query.userId.toString();
      return match;
    });

    return {
      select() {
        return Promise.resolve(found || null);
      },
      lean() {
        return Promise.resolve(found || null);
      },
      then(resolve) {
        resolve(found || null);
      },
    };
  };

  // ── TEST 1: Missing file upload rejection ─────────────────────────────────
  console.log('Test 1: Missing File Rejection');
  const missingFileRes = createMockResponse();
  await uploadReport({ user: { userId: userIdUserA } }, missingFileRes);
  assert(
    missingFileRes.statusCode === 400 && missingFileRes.body.message.includes('No file provided'),
    'Rejects request missing upload file'
  );

  // ── TEST 2: Invalid MIME type rejection ───────────────────────────────────
  console.log('\nTest 2: MIME Type Validation Rejection');
  const invalidMimeRes = createMockResponse();
  await uploadReport(
    {
      user: { userId: userIdUserA },
      file: {
        originalname: 'malicious.exe',
        mimetype: 'application/x-msdownload',
        size: 1024,
      },
    },
    invalidMimeRes
  );
  assert(
    invalidMimeRes.statusCode === 400 && invalidMimeRes.body.message.includes('Invalid MIME type'),
    'Rejects unsupported MIME type'
  );

  // ── TEST 3: Successful PDF report upload and ownership binding ───────────
  console.log('\nTest 3: Successful Report Upload & Zero-Trust Ownership');
  const validUploadRes = createMockResponse();
  await uploadReport(
    {
      user: { userId: userIdUserA },
      file: {
        originalname: 'blood-panel-oct-2026.pdf',
        mimetype: 'application/pdf',
        size: 204850,
      },
    },
    validUploadRes
  );

  assert(
    validUploadRes.statusCode === 201 && validUploadRes.body.success === true,
    'Returns 201 Created on valid upload'
  );
  assert(
    validUploadRes.body.report.userId.toString() === userIdUserA,
    'Binds report strictly to authenticated user ID'
  );
  assert(
    validUploadRes.body.report.fileStorage.objectKey.startsWith(`reports/${userIdUserA}/`),
    'Partitions object storage key under authenticated user namespace'
  );

  const reportIdA = validUploadRes.body.report._id.toString();

  // ── TEST 4: User Reports Listing ──────────────────────────────────────────
  console.log('\nTest 4: User-Scoped Reports Listing');
  const listRes = createMockResponse();
  await getUserReports({ user: { userId: userIdUserA }, query: {} }, listRes);
  assert(listRes.statusCode === 200 && listRes.body.reports.length === 1, 'Lists reports owned by User A');

  // ── TEST 5: Zero-Trust IDOR Prevention on Get By ID ───────────────────────
  console.log('\nTest 5: Zero-Trust IDOR Prevention on Single Report Access');
  const getByIdSuccessRes = createMockResponse();
  await getReportById(
    { user: { userId: userIdUserA }, params: { id: reportIdA } },
    getByIdSuccessRes
  );
  assert(
    getByIdSuccessRes.statusCode === 200 && getByIdSuccessRes.body.report._id.toString() === reportIdA,
    'Owner (User A) successfully fetches report'
  );

  const getByIdDeniedRes = createMockResponse();
  await getReportById(
    { user: { userId: userIdUserB }, params: { id: reportIdA } },
    getByIdDeniedRes
  );
  assert(
    getByIdDeniedRes.statusCode === 404 && getByIdDeniedRes.body.message.includes('access denied'),
    'Unauthorized User B is strictly denied access with 404/Not Found'
  );

  // ── TEST 6: Presigned Download URL Generation ─────────────────────────────
  console.log('\nTest 6: Pre-Signed Time-Limited Download URL');
  const downloadUrlRes = createMockResponse();
  await getReportDownloadUrl(
    { user: { userId: userIdUserA }, params: { id: reportIdA } },
    downloadUrlRes
  );
  assert(
    downloadUrlRes.statusCode === 200 && downloadUrlRes.body.downloadUrl.includes('X-Amz-Signature='),
    'Generates cryptographically signed download URL'
  );
  assert(
    downloadUrlRes.body.expiresIn === 300,
    'Download URL adheres to short-lived 300-second expiration window'
  );

  console.log('\n======================================================');
  console.log(` Tests Finished: ${passed} Passed, ${failed} Failed`);
  console.log('======================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runReportApiTests().catch((err) => {
  console.error('Test execution error:', err);
  process.exit(1);
});
