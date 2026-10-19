/**
 * MediGuide AI — Report Chat & Explanation Controller
 *
 * Implements report-grounded conversational health Q&A and on-demand
 * educational explanations using Gemini AI.
 *
 * Privacy & Security Invariants:
 * - ZERO-TRUST OWNERSHIP: Strictly verifies that req.user.userId owns the report.
 * - IDOR PREVENTION: Requests for unauthorized reports are strictly rejected with 404/Not Found.
 * - NO API KEYS EXPOSED: All Gemini interactions occur exclusively on the backend.
 * - BOUNDARY CONSTRAINTS: Respects ChatHistory model limits (max 100 messages, max 4000 chars/msg).
 */

import { assertReportOwnership } from '../services/authOwnershipService.js';
import chatService from '../services/chatService.js';
import reportService from '../services/reportService.js';
import geminiService from '../services/geminiService.js';

/**
 * POST /api/reports/:id/chat
 * Ask a health literacy question grounded in a specific medical report
 */
export const postReportMessage = async (req, res) => {
  try {
    const authenticatedUserId = req.user.userId;
    const reportId = req.params.id;
    const { message } = req.body || {};

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Message content is required and cannot be empty.',
      });
    }

    if (message.length > 4000) {
      return res.status(400).json({
        success: false,
        message: 'Message exceeds maximum length of 4000 characters.',
      });
    }

    // 1. Mandatory Zero-Trust Ownership verification
    const report = await assertReportOwnership(reportId, authenticatedUserId);

    // 2. Fetch or initialize chat conversation session bound to this report & user
    const chat = await chatService.getOrCreateReportChat({
      authenticatedUserId,
      reportId,
    });

    // 3. Atomically append user's message to ChatHistory
    await chatService.appendMessage({
      chatId: chat._id,
      authenticatedUserId,
      role: 'user',
      content: message.trim(),
    });

    // 4. Generate AI response grounded in the report's actual data
    let assistantReply = '';
    try {
      assistantReply = await geminiService.chatWithReportContext({
        report,
        conversationHistory: chat.messages || [],
        userQuestion: message.trim(),
      });
    } catch (aiError) {
      console.error('Gemini chat generation failed:', aiError.message);
      const isQuota = aiError.statusCode === 429 || aiError.errorType === 'QUOTA_EXHAUSTED';
      const statusCode = aiError.statusCode || (isQuota ? 429 : 502);
      return res.status(statusCode).json({
        success: false,
        error: isQuota ? 'QUOTA_EXHAUSTED' : (aiError.errorType || 'AI_SERVICE_ERROR'),
        message:
          aiError.userFriendlyMessage ||
          (isQuota
            ? 'The AI assistant has temporarily reached its usage limit. Please try again later.'
            : 'The AI assistant is temporarily unavailable. Please try again in a few moments.'),
        retryAfter: aiError.retryAfterSeconds || undefined,
        retryAfterFriendly: aiError.retryAfterFriendly || undefined,
      });
    }

    // 5. Atomically append assistant's response to ChatHistory
    const updatedChat = await chatService.appendMessage({
      chatId: chat._id,
      authenticatedUserId,
      role: 'assistant',
      content: assistantReply,
    });

    return res.status(200).json({
      success: true,
      message: assistantReply,
      chat: updatedChat,
    });
  } catch (error) {
    console.error('Error in postReportMessage:', error);
    const statusCode = error.statusCode || 500;
    return res.status(statusCode).json({
      success: false,
      message: error.message || 'Failed to process chat message.',
    });
  }
};

/**
 * GET /api/reports/:id/chat
 * Retrieve existing educational chat messages for a specific report
 */
export const getReportChatHistory = async (req, res) => {
  try {
    const authenticatedUserId = req.user.userId;
    const reportId = req.params.id;

    // 1. Mandatory ownership verification
    await assertReportOwnership(reportId, authenticatedUserId);

    // 2. Retrieve or initialize chat session
    const chat = await chatService.getOrCreateReportChat({
      authenticatedUserId,
      reportId,
    });

    return res.status(200).json({
      success: true,
      chat,
    });
  } catch (error) {
    console.error('Error in getReportChatHistory:', error);
    const statusCode = error.statusCode || 500;
    return res.status(statusCode).json({
      success: false,
      message: error.message || 'Failed to retrieve conversation history.',
    });
  }
};

/**
 * POST /api/reports/:id/explain
 * Generate or refresh educational explanation for a report
 */
export const explainReport = async (req, res) => {
  try {
    const authenticatedUserId = req.user.userId;
    const reportId = req.params.id;

    // 1. Mandatory ownership verification
    const report = await assertReportOwnership(reportId, authenticatedUserId);

    // 2. Generate educational explanation via Gemini
    const explanationContent = await geminiService.generateReportExplanation(report);

    // 3. Save explanation to database
    const updatedReport = await reportService.updateReportWithAiData({
      reportId,
      authenticatedUserId,
      extractedData: report.extractedData,
      educationalExplanation: explanationContent,
      aiMetadata: {
        explanationModel: process.env.GEMINI_MODEL || geminiService.getModelName() || 'gemini-3.5-flash',
      },
      processingStatus: 'completed',
    });

    return res.status(200).json({
      success: true,
      message: 'Educational explanation generated successfully.',
      report: updatedReport,
    });
  } catch (error) {
    console.error('Error in explainReport:', error);
    const isQuota = error.statusCode === 429 || error.errorType === 'QUOTA_EXHAUSTED';
    const statusCode = error.statusCode || (isQuota ? 429 : 500);
    return res.status(statusCode).json({
      success: false,
      error: isQuota ? 'QUOTA_EXHAUSTED' : (error.errorType || 'AI_SERVICE_ERROR'),
      message:
        error.userFriendlyMessage ||
        (isQuota
          ? 'The AI assistant has temporarily reached its usage limit. Please try again later.'
          : error.message || 'Failed to generate report explanation.'),
      retryAfter: error.retryAfterSeconds || undefined,
      retryAfterFriendly: error.retryAfterFriendly || undefined,
    });
  }
};

export default {
  postReportMessage,
  getReportChatHistory,
  explainReport,
};
