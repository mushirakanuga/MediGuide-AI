/**
 * MediGuide AI — Chat Routes
 *
 * Provides endpoints for retrieving user-owned educational chats
 * and interacting with report-grounded AI sessions.
 */

import express from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import chatService from '../services/chatService.js';
import {
  postReportMessage,
  getReportChatHistory,
} from '../controllers/chatController.js';

const router = express.Router();

// Enforce authentication on all chat endpoints
router.use(requireAuth);

/**
 * GET /api/chats
 * List all chat conversations owned by the authenticated user
 */
router.get('/', async (req, res) => {
  try {
    const authenticatedUserId = req.user.userId;
    const reportId = req.query.reportId || null;

    const chats = await chatService.listUserChats({
      authenticatedUserId,
      reportId,
    });

    return res.status(200).json({
      success: true,
      chats,
    });
  } catch (error) {
    console.error('Error listing chats:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve chat conversations.',
    });
  }
});

/**
 * GET /api/chats/:id
 * Retrieve a single chat conversation by ID
 */
router.get('/:id', async (req, res) => {
  try {
    const authenticatedUserId = req.user.userId;
    const chatId = req.params.id;

    const chat = await chatService.getChatByIdScoped({
      chatId,
      authenticatedUserId,
    });

    return res.status(200).json({
      success: true,
      chat,
    });
  } catch (error) {
    const statusCode = error.statusCode || 500;
    return res.status(statusCode).json({
      success: false,
      message: error.message || 'Failed to retrieve conversation.',
    });
  }
});

export default router;
