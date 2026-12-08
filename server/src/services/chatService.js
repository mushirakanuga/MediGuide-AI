/**
 * MediGuide AI — Chat Service (Ownership-Scoped Logic)
 *
 * Manages educational chat conversations, verifying report ownership
 * prior to association and scoping all mutations to the authenticated user.
 */

import mongoose from 'mongoose';
import ChatHistory from '../models/ChatHistory.js';
import { assertReportBelongsToUser } from './authOwnershipService.js';
import { inMemoryChats } from '../config/memoryStore.js';

export const isMongoConfigured = () =>
  Boolean(
    process.env.MONGODB_URI &&
    !process.env.MONGODB_URI.includes('<DB_USER>') &&
    !process.env.MONGODB_URI.includes('<username>') &&
    mongoose.connection.readyState === 1
  );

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

    if (!isMongoConfigured()) {
      const mockChat = {
        _id: 'chat_' + Date.now(),
        userId: authenticatedUserId,
        reportId: reportId ? reportId.toString() : null,
        messages,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      inMemoryChats.set(mockChat._id, mockChat);
      return mockChat;
    }

    const chat = await ChatHistory.create({
      userId: authenticatedUserId,
      reportId: reportId || null,
      messages,
    });

    return chat;
  }

  /**
   * Find existing conversation for report or create a new session
   *
   * @param {Object} params
   * @param {string} params.authenticatedUserId
   * @param {string} params.reportId
   * @returns {Promise<Object>}
   */
  async getOrCreateReportChat({ authenticatedUserId, reportId }) {
    if (!authenticatedUserId || !reportId) {
      throw new Error('Both authenticatedUserId and reportId are required.');
    }

    await assertReportBelongsToUser(reportId, authenticatedUserId);

    if (!isMongoConfigured()) {
      const existing = Array.from(inMemoryChats.values()).find(
        (c) => c.userId === authenticatedUserId && c.reportId === reportId.toString()
      );
      if (existing) return existing;
      return this.createChat({ authenticatedUserId, reportId });
    }

    let chat = await ChatHistory.findOne({
      userId: authenticatedUserId,
      reportId,
    });

    if (!chat) {
      chat = await ChatHistory.create({
        userId: authenticatedUserId,
        reportId,
        messages: [],
      });
    }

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

    if (!isMongoConfigured()) {
      const chat = inMemoryChats.get(chatId.toString());
      if (!chat || chat.userId?.toString() !== authenticatedUserId?.toString()) {
        const error = new Error('Conversation not found or access denied.');
        error.statusCode = 404;
        throw error;
      }
      const newMsg = {
        role,
        content,
        createdAt: new Date().toISOString(),
      };
      chat.messages.push(newMsg);
      chat.updatedAt = new Date().toISOString();
      inMemoryChats.set(chatId.toString(), chat);
      return chat;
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
    if (!isMongoConfigured()) {
      const chat = inMemoryChats.get(chatId.toString());
      if (!chat || chat.userId?.toString() !== authenticatedUserId?.toString()) {
        const error = new Error('Conversation not found or access denied.');
        error.statusCode = 404;
        throw error;
      }
      return chat;
    }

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
    if (!isMongoConfigured()) {
      return Array.from(inMemoryChats.values()).filter(
        (c) =>
          c.userId?.toString() === authenticatedUserId?.toString() &&
          (!reportId || c.reportId?.toString() === reportId.toString())
      );
    }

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
