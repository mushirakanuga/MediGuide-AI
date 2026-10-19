/**
 * MediGuide AI — Report Controller
 *
 * Implements endpoints for uploading, listing, viewing, and deleting user-owned reports.
 *
 * Privacy & Security Invariant:
 * - All actions require an authenticated user.
 * - Every operation strictly binds to req.user.userId.
 * - IDOR prevention: Never trust client-supplied userIds.
 */

import reportService from '../services/reportService.js';
import deletionService from '../services/deletionService.js';
import storageService from '../services/storageService.js';
import geminiService from '../services/geminiService.js';
import Report from '../models/Report.js';

/**
 * POST /api/reports/upload
 * Handles direct file upload via multipart/form-data
 */
export const uploadReport = async (req, res) => {
  try {
    const authenticatedUserId = req.user.userId;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file provided. Please upload a PDF, JPEG, or PNG document.',
      });
    }

    const { originalname, mimetype, size, buffer } = req.file;

    // 1. Initialize upload metadata & storage details
    const initResult = await reportService.initializeReportUpload({
      authenticatedUserId,
      originalFilename: originalname,
      mimeType: mimetype,
      sizeBytes: size,
    });

    let finalReport = initResult.report;

    // 2. Perform multimodal extraction & educational explanation via Gemini if buffer available
    if (buffer) {
      try {
        const extraction = await geminiService.extractAndExplainDocument({
          fileBuffer: buffer,
          mimeType: mimetype,
          originalFilename: originalname,
        });

        if (extraction) {
          finalReport = await reportService.updateReportWithAiData({
            reportId: initResult.report._id,
            authenticatedUserId,
            extractedData: {
              summary: extraction.summary,
              findings: extraction.findings,
              values: extraction.values,
            },
            educationalExplanation: extraction.educationalExplanation,
            aiMetadata: {
              extractionModel: extraction.modelUsed || process.env.GEMINI_MODEL || geminiService.getModelName() || 'gemini-3.5-flash',
              explanationModel: extraction.modelUsed || process.env.GEMINI_MODEL || geminiService.getModelName() || 'gemini-3.5-flash',
            },
            processingStatus: 'completed',
          });
        }
      } catch (aiErr) {
        console.warn('⚠️  Non-fatal AI extraction notice during report upload:', aiErr.message);
        const isQuota = aiErr.statusCode === 429 || aiErr.errorType === 'QUOTA_EXHAUSTED';
        try {
          finalReport = await reportService.updateReportWithAiData({
            reportId: initResult.report._id,
            authenticatedUserId,
            extractedData: {
              summary: 'Document uploaded. Automated educational analysis is deferred due to temporary AI service limits.',
              findings: [],
              values: [],
            },
            educationalExplanation: 'Educational explanation is deferred. You can generate an explanation anytime using the Overview tab.',
            aiMetadata: {
              processingNotes: isQuota ? 'Deferred due to AI quota limits' : 'Deferred due to temporary AI unavailability',
            },
            processingStatus: 'uploaded',
          });
        } catch (updateErr) {
          console.warn('⚠️  Could not attach deferred status note to report:', updateErr.message);
        }
      }
    }

    res.status(201).json({
      success: true,
      message: 'Report uploaded and registered successfully.',
      report: finalReport,
      uploadUrl: initResult.uploadUrl,
    });
  } catch (error) {
    console.error('Error during report upload:', error);
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to process report upload.',
    });
  }
};

/**
 * GET /api/reports
 * Returns paginated reports owned strictly by the authenticated user
 */
export const getUserReports = async (req, res) => {
  try {
    const authenticatedUserId = req.user.userId;
    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '20', 10);
    const status = req.query.status;

    const data = await reportService.listUserReports({
      authenticatedUserId,
      status,
      page,
      limit,
    });

    res.status(200).json({
      success: true,
      reports: data.reports,
      total: data.total,
      page: data.page,
    });
  } catch (error) {
    console.error('Error listing user reports:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve reports.',
    });
  }
};

/**
 * GET /api/reports/:id
 * Retrieves a single report owned by the authenticated user
 */
export const getReportById = async (req, res) => {
  try {
    const authenticatedUserId = req.user.userId;
    const reportId = req.params.id;

    const report = await reportService.getReportByIdScoped({
      reportId,
      authenticatedUserId,
    });

    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'Report not found or access denied.',
      });
    }

    res.status(200).json({
      success: true,
      report,
    });
  } catch (error) {
    console.error('Error retrieving report:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve report.',
    });
  }
};

/**
 * GET /api/reports/:id/download-url
 * Generates a short-lived presigned download URL for the report
 */
export const getReportDownloadUrl = async (req, res) => {
  try {
    const authenticatedUserId = req.user.userId;
    const reportId = req.params.id;

    const { downloadUrl, expiresIn } = await reportService.getSecureDownloadUrl({
      reportId,
      authenticatedUserId,
    });

    res.status(200).json({
      success: true,
      downloadUrl,
      expiresIn,
    });
  } catch (error) {
    const statusCode = error.statusCode || 500;
    res.status(statusCode).json({
      success: false,
      message: error.message || 'Failed to generate download URL.',
    });
  }
};

/**
 * DELETE /api/reports/:id
 * Deletes a report with cascading cleanup of linked chats and storage
 */
export const deleteReport = async (req, res) => {
  try {
    const authenticatedUserId = req.user.userId;
    const reportId = req.params.id;

    const result = await deletionService.deleteReportScoped({
      reportId,
      authenticatedUserId,
    });

    if (!result.success) {
      return res.status(404).json({
        success: false,
        message: 'Report not found or access denied.',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Report and associated resources deleted successfully.',
    });
  } catch (error) {
    console.error('Error deleting report:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete report.',
    });
  }
};
