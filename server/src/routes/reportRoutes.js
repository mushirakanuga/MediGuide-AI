/**
 * MediGuide AI — Report Routes
 *
 * Defines routes for uploading, listing, viewing, downloading, and deleting medical reports.
 *
 * All endpoints require valid JWT authentication via `requireAuth`.
 */

import express from 'express';
import {
  uploadReport,
  getUserReports,
  getReportById,
  getReportDownloadUrl,
  deleteReport,
} from '../controllers/reportController.js';
import {
  postReportMessage,
  getReportChatHistory,
  explainReport,
} from '../controllers/chatController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { handleReportUpload } from '../middleware/uploadMiddleware.js';

const router = express.Router();

// Enforce authentication on all report endpoints
router.use(requireAuth);

// Direct multipart upload endpoint with error handling wrapper
router.post('/upload', handleReportUpload, uploadReport);

// Report collection listing
router.get('/', getUserReports);

// Individual report operations
router.get('/:id', getReportById);
router.get('/:id/download-url', getReportDownloadUrl);
router.delete('/:id', deleteReport);

// Report-grounded Gemini AI chat & explanations
router.post('/:id/chat', postReportMessage);
router.get('/:id/chat', getReportChatHistory);
router.post('/:id/explain', explainReport);

export default router;
