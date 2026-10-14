/**
 * MediGuide AI — PendingFileCleanup Model
 *
 * Tracks orphaned object-storage keys requiring asynchronous retry deletion.
 *
 * Privacy & Security Rules:
 * - DATA MINIMIZATION: Never stores user IDs, filenames, or medical metadata.
 * - Stores ONLY the storage provider and objectKey for background deletion workers.
 */

import mongoose from 'mongoose';
import { ALLOWED_STORAGE_PROVIDERS } from './Report.js';

const pendingFileCleanupSchema = new mongoose.Schema(
  {
    objectKey: {
      type: String,
      required: [true, 'objectKey is required for cleanup queue.'],
      trim: true,
      index: true,
    },
    provider: {
      type: String,
      required: true,
      enum: ALLOWED_STORAGE_PROVIDERS,
      default: 's3',
    },
    attempts: {
      type: Number,
      required: true,
      default: 1,
      min: 1,
    },
    status: {
      type: String,
      required: true,
      enum: ['pending', 'retrying', 'exhausted'],
      default: 'pending',
      index: true,
    },
    lastError: {
      type: String,
      maxlength: [500, 'Last error cannot exceed 500 characters.'],
      default: null,
    },
  },
  {
    timestamps: true,
    strict: 'throw',
  }
);

// TTL index to automatically purge old exhausted cleanup tasks after 30 days
pendingFileCleanupSchema.index({ createdAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

export const PendingFileCleanup = mongoose.model(
  'PendingFileCleanup',
  pendingFileCleanupSchema
);
export default PendingFileCleanup;
