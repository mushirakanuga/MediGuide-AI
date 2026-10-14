/**
 * MediGuide AI — Chat Service (Ownership-Scoped Logic)
 *
 * Manages educational chat conversations, verifying report ownership
 * prior to association and scoping all mutations to the authenticated user.
 */

import ChatHistory from '../models/ChatHistory.js';
import { assertReportBelongsToUser } from './authOwnershipService.js';

export class ChatService {
  /**
   * Create a new conversation session, optionally tied to a validated report
   *
   * @param {Object} params
   * @param {string} params.authenticatedUserId
   * @param {string} [params.reportId]
   * @param {Object} [params.initialMessage]
   * @returns {Promise<Object>} Created ChatHistory document
   */
  async createChat({ authenticatedUserId, reportId = null, initialMessage = null }) {
    if (!authenticatedUserId) {
      throw new Error('authenticatedUserId is required to create a chat.');
    }

    // MANDATORY SECURITY CHECK:
    // If conversation is linked to a report, assert that the report belongs to authenticated user
    if (reportId) {
      await assertReportBelongsToUser(reportId, authenticatedUserId);
    }

    const messages = [];
    if (initialMessage) {
      messages.push({
        role: initialMessage.role || 'user',
        content: initialMessage.content,
        createdAt: new Date(),
      });
    }

    const chat = await ChatHistory.create({
      userId: authenticatedUserId,
      reportId: reportId || null,
      messages,
    });

    return chat;
  }

  /**
   * Append an educational message to an existing conversation
   *
   * @param {Object} params
   * @param {string} params.chatId
   * @param {string} params.authenticatedUserId
   * @param {string} params.role ('user' | 'assistant')
   * @param {string} params.content
   * @returns {Promise<Object>} Updated ChatHistory document
   */
  async appendMessage({ chatId, authenticatedUserId, role, content }) {
    if (!chatId || !authenticatedUserId) {
      throw new Error('Both chatId and authenticatedUserId are required.');
    }

    // ATOMIC SCOPED UPDATE:
    // Guarantees mutation only applies if document belongs to authenticatedUserId
    const updatedChat = await ChatHistory.findOneAndUpdate(
      { _id: chatId, userId: authenticatedUserId },
      {
        $push: {
          messages: {
            role,
            content,
            createdAt: new Date(),
          },
        },
      },
      { new: true, runValidators: true }
    );

    if (!updatedChat) {
      const error = new Error('Conversation not found or access denied.');
      error.statusCode = 404;
      throw error;
    }

    return updatedChat;
  }

  /**
   * Retrieve a conversation scoped by user ID
   *
   * @param {Object} params
   * @param {string} params.chatId
   * @param {string} params.authenticatedUserId
   * @returns {Promise<Object>}
   */
  async getChatByIdScoped({ chatId, authenticatedUserId }) {
    const chat = await ChatHistory.findOne({
      _id: chatId,
      userId: authenticatedUserId,
    }).lean();

    if (!chat) {
      const error = new Error('Conversation not found or access denied.');
      error.statusCode = 404;
      throw error;
    }

    return chat;
  }

  /**
   * List conversations owned by user
   *
   * @param {Object} params
   * @param {string} params.authenticatedUserId
   * @param {string} [params.reportId]
   * @returns {Promise<Array>}
   */
  async listUserChats({ authenticatedUserId, reportId = null }) {
    const query = { userId: authenticatedUserId };
    if (reportId) {
      query.reportId = reportId;
    }

    return ChatHistory.find(query)
      .sort({ updatedAt: -1 })
      .lean();
  }
}

export const chatService = new ChatService();
export default chatService;
