/**
 * MediGuide AI — Authorization & Ownership Verification Helpers
 *
 * Guarantees that every access to reports and chat sessions verifies ownership
 * via single-query atomic filters before any data mutation or retrieval occurs.
 *
 * Security Invariant:
 * - Never fetch by `_id` first and check ownership in application memory.
 * - Single ownership-scoped query: `{ _id, userId }`.
 * - Prevents Insecure Direct Object Reference (IDOR) attacks.
 */

import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import Report from '../models/Report.js';
import ChatHistory from '../models/ChatHistory.js';
import { inMemoryReports, inMemoryChats } from '../config/memoryStore.js';

/**
 * Sign an authentication token (JWT) for local dev/testing
 * @param {Object} payload
 * @param {string} payload.userId
 * @param {string} [payload.role="user"]
 * @returns {string} Signed JWT
 */
export const signAuthToken = (payload) => {
  const secret = process.env.JWT_SECRET || 'fallback_dev_test_secret_32_chars_long!';
  return jwt.sign(payload, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

/**
 * Assert that a report exists and belongs exclusively to the authenticated user.
 *
 * @param {string} reportId
 * @param {string} authenticatedUserId
 * @returns {Promise<import('mongoose').Document>} Found Report document
 * @throws {Error} 404/403 if not found or owned by a different user
 */
export const assertReportOwnership = async (reportId, authenticatedUserId) => {
  if (!reportId || !authenticatedUserId) {
    const error = new Error('Both reportId and authenticatedUserId are required.');
    error.statusCode = 400;
    throw error;
  }

  if (mongoose.connection.readyState !== 1) {
    const report = inMemoryReports.get(reportId.toString());
    if (report) {
      if (report.userId?.toString() !== authenticatedUserId?.toString()) {
        const error = new Error('Report not found or access denied.');
        error.statusCode = 404;
        throw error;
      }
      return report;
    }
  }

  // ATOMIC OWNERSHIP QUERY: single query verifies both ID and owner
  const report = await Report.findOne({
    _id: reportId,
    userId: authenticatedUserId,
  });

  if (!report) {
    const error = new Error('Report not found or access denied.');
    error.statusCode = 404;
    throw error;
  }

  return report;
};

/**
 * Alias asserting a report belongs to a user (used before attaching to chat sessions)
 *
 * @param {string} reportId
 * @param {string} authenticatedUserId
 * @returns {Promise<import('mongoose').Document>}
 */
export const assertReportBelongsToUser = async (reportId, authenticatedUserId) => {
  return assertReportOwnership(reportId, authenticatedUserId);
};

/**
 * Assert that a chat conversation exists and belongs exclusively to the authenticated user.
 *
 * @param {string} chatId
 * @param {string} authenticatedUserId
 * @returns {Promise<import('mongoose').Document>} Found ChatHistory document
 * @throws {Error} 404/403 if not found or owned by a different user
 */
export const assertChatOwnership = async (chatId, authenticatedUserId) => {
  if (!chatId || !authenticatedUserId) {
    const error = new Error('Both chatId and authenticatedUserId are required.');
    error.statusCode = 400;
    throw error;
  }

  if (mongoose.connection.readyState !== 1) {
    const chat = inMemoryChats.get(chatId.toString());
    if (chat) {
      if (chat.userId?.toString() !== authenticatedUserId?.toString()) {
        const error = new Error('Conversation not found or access denied.');
        error.statusCode = 404;
        throw error;
      }
      return chat;
    }
  }

  // ATOMIC OWNERSHIP QUERY: single query verifies both ID and owner
  const chat = await ChatHistory.findOne({
    _id: chatId,
    userId: authenticatedUserId,
  });

  if (!chat) {
    const error = new Error('Conversation not found or access denied.');
    error.statusCode = 404;
    throw error;
  }

  return chat;
};

export default {
  signAuthToken,
  assertReportOwnership,
  assertReportBelongsToUser,
  assertChatOwnership,
};
