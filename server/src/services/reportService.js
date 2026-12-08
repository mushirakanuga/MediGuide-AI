/**
 * MediGuide AI — Report Service (Ownership-Scoped Logic)
 *
 * Enforces server-side zero-trust authorization on every report operation.
 *
 * Privacy & Security Invariant:
 * - Every database query MUST filter by `{ _id: reportId, userId: authenticatedUserId }`.
 * - Never fetch by ID alone and check ownership later in application memory.
 * - Client-supplied userIds are completely discarded.
 */

import mongoose from 'mongoose';
import Report from '../models/Report.js';
import storageService from './storageService.js';
import { inMemoryReports } from '../config/memoryStore.js';

export const isMongoConfigured = () =>
  Boolean(
    process.env.MONGODB_URI &&
    !process.env.MONGODB_URI.includes('<DB_USER>') &&
    !process.env.MONGODB_URI.includes('<username>') &&
    mongoose.connection.readyState === 1
  );

export class ReportService {
  /**
   * Retrieve a single report owned by the authenticated user
   *
   * @param {Object} params
   * @param {string} params.reportId
   * @param {string} params.authenticatedUserId
   * @returns {Promise<Object|null>}
   */
  async getReportByIdScoped({ reportId, authenticatedUserId }) {
    if (!reportId || !authenticatedUserId) {
      throw new Error('Both reportId and authenticatedUserId are required.');
    }

    if (!isMongoConfigured()) {
      const rep = inMemoryReports.get(reportId);
      return rep && rep.userId === authenticatedUserId ? rep : null;
    }

    // MANDATORY OWNERSHIP FILTER: Scoped by _id AND userId simultaneously
    return Report.findOne({
      _id: reportId,
      userId: authenticatedUserId,
    }).lean();
  }

  /**
   * List reports belonging exclusively to the authenticated user
   *
   * @param {Object} params
   * @param {string} params.authenticatedUserId
   * @param {string} [params.status]
   * @param {number} [params.page=1]
   * @param {number} [params.limit=20]
   * @returns {Promise<{ reports: Array, total: number, page: number }>}
   */
  async listUserReports({ authenticatedUserId, status, page = 1, limit = 20 }) {
    if (!authenticatedUserId) {
      throw new Error('authenticatedUserId is required to list reports.');
    }

    if (!isMongoConfigured()) {
      const allReports = Array.from(inMemoryReports.values()).filter(
        (r) => r.userId === authenticatedUserId && (!status || r.processingStatus === status)
      );
      return { reports: allReports, total: allReports.length, page };
    }

    const query = { userId: authenticatedUserId };
    if (status) {
      query.processingStatus = status;
    }

    const skip = (Math.max(1, page) - 1) * limit;

    const [reports, total] = await Promise.all([
      Report.find(query)
        .sort({ uploadedAt: -1 })
        .skip(skip)
        .limit(Math.min(limit, 50))
        .lean(),
      Report.countDocuments(query),
    ]);

    return { reports, total, page };
  }

  /**
   * Create an initial report entry bound to the authenticated user
   *
   * @param {Object} params
   * @param {string} params.authenticatedUserId
   * @param {string} params.originalFilename
   * @param {string} params.mimeType
   * @param {number} params.sizeBytes
   * @returns {Promise<{ report: Object, uploadUrl: string }>}
   */
  async initializeReportUpload({
    authenticatedUserId,
    originalFilename,
    mimeType,
    sizeBytes,
  }) {
    // 1. Validate file metadata before document initialization
    storageService.validateUploadMetadata({ mimeType, sizeBytes });

    // 2. Generate a temporary Mongoose ID for key namespacing
    const tempReportId = new (Report.base.Types.ObjectId)();

    // 3. Obtain pre-signed upload URL from storage adapter
    const uploadDetails = await storageService.generatePresignedUploadUrl({
      userId: authenticatedUserId,
      reportId: tempReportId.toString(),
      mimeType,
      sizeBytes,
      originalFilename,
    });

    if (!isMongoConfigured()) {
      const mockReport = {
        _id: tempReportId.toString(),
        userId: authenticatedUserId,
        originalFilename,
        fileStorage: {
          provider: uploadDetails.provider,
          objectKey: uploadDetails.objectKey,
          mimeType,
          sizeBytes,
        },
        processingStatus: 'uploaded',
        uploadedAt: new Date().toISOString(),
      };
      inMemoryReports.set(mockReport._id, mockReport);
      return {
        report: mockReport,
        uploadUrl: uploadDetails.uploadUrl,
        expiresIn: uploadDetails.expiresIn,
      };
    }

    // 4. Create database report record with ownership bound strictly to authenticatedUserId
    const report = await Report.create({
      _id: tempReportId,
      userId: authenticatedUserId, // FORCED from verified auth context
      originalFilename,
      fileStorage: {
        provider: uploadDetails.provider,
        objectKey: uploadDetails.objectKey,
        mimeType,
        sizeBytes,
      },
      processingStatus: 'uploaded',
    });

    return {
      report,
      uploadUrl: uploadDetails.uploadUrl,
      expiresIn: uploadDetails.expiresIn,
    };
  }

  /**
   * Retrieve a secure, short-lived download link for a user's report
   *
   * @param {Object} params
   * @param {string} params.reportId
   * @param {string} params.authenticatedUserId
   * @returns {Promise<{ downloadUrl: string, expiresIn: number }>}
   */
  async getSecureDownloadUrl({ reportId, authenticatedUserId }) {
    if (!isMongoConfigured()) {
      const rep = inMemoryReports.get(reportId);
      if (!rep || rep.userId !== authenticatedUserId) {
        const error = new Error('Report not found or access denied.');
        error.statusCode = 404;
        throw error;
      }
      return storageService.generatePresignedDownloadUrl(rep.fileStorage.objectKey);
    }

    // Verify ownership directly in the find query
    const report = await Report.findOne({
      _id: reportId,
      userId: authenticatedUserId,
    }).select('fileStorage.objectKey');

    if (!report) {
      const error = new Error('Report not found or access denied.');
      error.statusCode = 404;
      throw error;
    }

    return storageService.generatePresignedDownloadUrl(report.fileStorage.objectKey);
  }

  /**
   * Apply user corrections with strict ownership check
   *
   * @param {Object} params
   * @param {string} params.reportId
   * @param {string} params.authenticatedUserId
   * @param {string} params.correctedSummary
   * @returns {Promise<Object>}
   */
  async applyUserCorrection({ reportId, authenticatedUserId, correctedSummary }) {
    const updated = await Report.findOneAndUpdate(
      { _id: reportId, userId: authenticatedUserId },
      {
        $set: {
          'userCorrections.confirmed': true,
          'userCorrections.correctedSummary': correctedSummary,
          'userCorrections.correctedAt': new Date(),
        },
      },
      { new: true, runValidators: true }
    );

    if (!updated) {
      const error = new Error('Report not found or access denied.');
      error.statusCode = 404;
      throw error;
    }

    return updated;
  }

  /**
   * Update report with AI extracted data and educational explanation
   *
   * @param {Object} params
   * @param {string} params.reportId
   * @param {string} params.authenticatedUserId
   * @param {Object} params.extractedData
   * @param {string} params.educationalExplanation
   * @param {Object} [params.aiMetadata]
   * @param {string} [params.processingStatus='completed']
   * @returns {Promise<Object>} Updated report document
   */
  async updateReportWithAiData({
    reportId,
    authenticatedUserId,
    extractedData,
    educationalExplanation,
    aiMetadata = {},
    processingStatus = 'completed',
  }) {
    if (!reportId || !authenticatedUserId) {
      throw new Error('Both reportId and authenticatedUserId are required.');
    }

    if (!isMongoConfigured()) {
      const rep = inMemoryReports.get(reportId);
      if (!rep || rep.userId !== authenticatedUserId) {
        const error = new Error('Report not found or access denied.');
        error.statusCode = 404;
        throw error;
      }
      rep.extractedData = extractedData || rep.extractedData || { summary: null, findings: [], values: [] };
      rep.educationalExplanation = {
        content: educationalExplanation || null,
        generatedAt: new Date().toISOString(),
        disclaimerVersion: 'v1.0-educational-only',
      };
      rep.aiMetadata = {
        extractionModel: aiMetadata.extractionModel || process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
        explanationModel: aiMetadata.explanationModel || process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
        processingNotes: aiMetadata.processingNotes || null,
        completedAt: new Date().toISOString(),
        processingVersion: '1.0.0',
        errorCode: null,
      };
      rep.processingStatus = processingStatus;
      rep.updatedAt = new Date().toISOString();
      inMemoryReports.set(reportId, rep);
      return rep;
    }

    const updateFields = {
      processingStatus,
      'educationalExplanation.content': educationalExplanation,
      'educationalExplanation.generatedAt': new Date(),
      'educationalExplanation.disclaimerVersion': 'v1.0-educational-only',
      'aiMetadata.extractionModel': aiMetadata.extractionModel || process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
      'aiMetadata.explanationModel': aiMetadata.explanationModel || process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
      'aiMetadata.completedAt': new Date(),
      'aiMetadata.processingVersion': '1.0.0',
    };

    if (aiMetadata.processingNotes) {
      updateFields['aiMetadata.processingNotes'] = aiMetadata.processingNotes;
    }

    if (extractedData) {
      if (extractedData.summary !== undefined) {
        updateFields['extractedData.summary'] = extractedData.summary;
      }
      if (extractedData.findings) {
        updateFields['extractedData.findings'] = extractedData.findings;
      }
      if (extractedData.values) {
        updateFields['extractedData.values'] = extractedData.values;
      }
    }

    const updated = await Report.findOneAndUpdate(
      { _id: reportId, userId: authenticatedUserId },
      { $set: updateFields },
      { new: true, runValidators: true }
    );

    if (!updated) {
      const error = new Error('Report not found or access denied.');
      error.statusCode = 404;
      throw error;
    }

    return updated;
  }
}

export const reportService = new ReportService();
export default reportService;
