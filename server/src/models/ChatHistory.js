/**
 * MediGuide AI — ChatHistory Model
 *
 * Stores user-owned educational health dialogues, optionally linked to a specific report.
 *
 * Privacy & Data Minimization Rules:
 * - NO AUTH TOKENS OR SECRETS: Authentication headers, tokens, and API keys must NEVER be stored here.
 * - NO RAW MEDICAL RECORDS: Scanned documents, full OCR dumps, or raw clinical notes must NOT be pasted into chats.
 * - NO AI TRACE ARTIFACTS: System prompts, chain-of-thought traces, or internal hidden reasoning must NOT be retained.
 * - BOUNDARY CONSTRAINTS: Maximum 100 messages per conversation session to prevent runaway resource consumption.
 * - ZERO-TRUST OWNERSHIP: Strictly bound to `userId`.
 */

import mongoose from 'mongoose';

const MAX_MESSAGES_PER_CHAT = 100;
const MAX_MESSAGE_CONTENT_LENGTH = 4000;
const VALID_ROLES = ['user', 'assistant'];

const messageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      required: [true, 'Message role is required.'],
      enum: {
        values: VALID_ROLES,
        message: 'Invalid message role: {VALUE}. Allowed: user, assistant.',
      },
    },
    content: {
      type: String,
      required: [true, 'Message content cannot be empty.'],
      trim: true,
      maxlength: [
        MAX_MESSAGE_CONTENT_LENGTH,
        `Message content cannot exceed ${MAX_MESSAGE_CONTENT_LENGTH} characters.`,
      ],
    },
    createdAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  { _id: false }
);

const chatHistorySchema = new mongoose.Schema(
  {
    /**
     * User Ownership Reference
     * Mandatory foreign key binding conversation to the authenticated user.
     */
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner userId is required.'],
      index: true,
    },

    /**
     * Optional Report Reference
     * Used ONLY when conversation is discussing one specific report.
     * Must be verified by the backend to belong to `userId` before linking.
     */
    reportId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Report',
      default: null,
      index: true,
    },

    /**
     * Educational Message Stream
     */
    messages: {
      type: [messageSchema],
      required: true,
      validate: [
        {
          validator: function (messages) {
            return messages.length <= MAX_MESSAGES_PER_CHAT;
          },
          message: `Conversation history cannot exceed ${MAX_MESSAGES_PER_CHAT} messages.`,
        },
      ],
      default: [],
    },
  },
  {
    timestamps: true,
    strict: 'throw', // Reject unexpected fields
  }
);

// ── Compound Indexes ───────────────────────────────────────────────────────────

// Retrieve user conversations ordered by recent activity
chatHistorySchema.index({ userId: 1, updatedAt: -1 });

// Retrieve chat conversations tied to a specific user report
chatHistorySchema.index({ userId: 1, reportId: 1, updatedAt: -1 });

// ── Serialization Transforms ───────────────────────────────────────────────────

chatHistorySchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

chatHistorySchema.set('toObject', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

export const ChatHistory = mongoose.model('ChatHistory', chatHistorySchema);
export default ChatHistory;
