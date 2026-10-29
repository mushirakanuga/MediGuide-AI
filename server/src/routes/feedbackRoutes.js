/**
 * MediGuide AI — Feedback Routes
 *
 * Endpoints for submitting and managing user feedback, ratings, and issue reports.
 */

import express from 'express';
import { createFeedback, getAllFeedback, deleteFeedback } from '../controllers/feedbackController.js';
import { optionalAuth, requireAuth, requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

/**
 * POST /api/feedback
 * Submit new feedback (available to guests and authenticated users)
 */
router.post('/', optionalAuth, createFeedback);

/**
 * GET /api/feedback
 * Fetch all feedback records (Admin only)
 */
router.get('/', requireAuth, requireAdmin, getAllFeedback);

/**
 * DELETE /api/feedback/:id
 * Delete a feedback record (Admin only)
 */
router.delete('/:id', requireAuth, requireAdmin, deleteFeedback);

export default router;

