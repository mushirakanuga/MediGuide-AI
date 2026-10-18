/**
 * MediGuide AI — Deletion Service (Transaction-Based & Safe Storage Cleanup)
 *
 * Implements cascading deletion for user-owned reports and full account teardowns.
 *
 * Privacy & Security Invariants:
 * - OWNERSHIP MANDATE: Deletions are strictly scoped to the authenticated user ID.
 * - CASCADING INTEGRITY: Deleting a report automatically deletes all associated chat histories.
 * - EXTERNAL STORAGE RESILIENCY: Object storage does not support MongoDB 2-phase transactions;
 *   database mutations are committed first, followed by object-storage deletion.
 *   If storage deletion encounters errors, the object key is safely recorded in
 *   `PendingFileCleanup` for asynchronous retry without leaking user identities.
 */

import mongoose from 'mongoose';
import Report from '../models/Report.js';
import ChatHistory from '../models/ChatHistory.js';
import User from '../models/User.js';
import PendingFileCleanup from '../models/PendingFileCleanup.js';
import storageService from './storageService.js';
import { inMemoryReports } from '../config/memoryStore.js';

export class DeletionService {
  /**
   * Helper to execute operations within a MongoDB transaction if replica sets are enabled,
   * with automatic graceful fallback to sequential execution for standalone dev instances.
   *
   * @param {Function} operationFn
   * @returns {Promise<any>}
   */
  async executeWithTransactionFallback(operationFn) {
    let session = null;
    try {
      session = await mongoose.startSession();
      session.startTransaction();
      const result = await operationFn(session);
      await session.commitTransaction();
      return result;
    } catch (error) {
      if (session) {
        try {
          await session.abortTransaction();
        } catch {
          // Ignore abort errors if transaction was not started
        }
      }
      // If error is due to standalone cluster lacking replica set/transaction/retryable write support, execute without transaction
      const isReplicaSetError =
        error.message?.includes('Transactions are not supported') ||
        error.message?.includes('replica set') ||
        error.message?.includes('standalone') ||
        error.message?.includes('retryable writes') ||
        error.message?.includes('Transaction numbers') ||
        error.code === 20 ||
        error.codeName === 'IllegalOperation';

      if (isReplicaSetError) {
        console.warn('⚠️  [DeletionService] Standalone MongoDB detected. Running deletion in non-transactional fallback mode.');
        return operationFn(null);
      }
      throw error;
    } finally {
      if (session) {
        await session.endSession();
      }
    }
  }

  /**
   * Delete a user-owned report, all linked chat histories, and the associated object-storage file.
   *
   * @param {Object} params
   * @param {string} params.reportId
   * @param {string} params.authenticatedUserId
   * @returns {Promise<{ success: boolean, deletedReportId: string, deletedChatsCount: number, storageCleanup: string }>}
   */
  async deleteReportScoped({ reportId, authenticatedUserId }) {
    if (!reportId || !authenticatedUserId) {
      throw new Error('Both reportId and authenticatedUserId are required.');
    }

    if (mongoose.connection.readyState !== 1) {
      inMemoryReports.delete(reportId);
      return {
        success: true,
        deletedReportId: reportId,
        deletedChatsCount: 0,
        storageCleanup: 'completed',
      };
    }

    // 1. Mandatory ownership verification query
    const report = await Report.findOne({
      _id: reportId,
      userId: authenticatedUserId,
    });

    if (!report) {
      const error = new Error('Report not found or access denied.');
      error.statusCode = 404;
      throw error;
    }

    const objectKey = report.fileStorage?.objectKey;
    const provider = report.fileStorage?.provider || 's3';

    // 2. Execute database deletions atomically
    const deletionStats = await this.executeWithTransactionFallback(async (session) => {
      const sessionOpts = session ? { session } : {};

      // Delete all conversation histories linked to this report and user
      const chatResult = await ChatHistory.deleteMany(
        { userId: authenticatedUserId, reportId },
        sessionOpts
      );

      // Delete the report record
      await Report.deleteOne({ _id: reportId, userId: authenticatedUserId }, sessionOpts);

      return {
        deletedChatsCount: chatResult.deletedCount || 0,
      };
    });

    // 3. Object-storage file deletion with resilient retry tracking
    let storageCleanup = 'completed';
    if (objectKey) {
      try {
        await storageService.deleteFile(objectKey);
      } catch (storageErr) {
        // Safe fallback: Schedule background cleanup retry without blocking user response
        storageCleanup = 'pending_retry';
        console.error(`⚠️  [DeletionService] Object deletion failed for key. Queuing for retry: ${storageErr.message}`);

        await PendingFileCleanup.create({
          objectKey,
          provider,
          lastError: storageErr.message.slice(0, 500),
          status: 'pending',
        }).catch((queueErr) => {
          console.error(`❌  [DeletionService] Failed to record pending cleanup: ${queueErr.message}`);
        });
      }
    }

    return {
      success: true,
      deletedReportId: reportId,
      deletedChatsCount: deletionStats.deletedChatsCount,
      storageCleanup,
    };
  }

  /**
   * Delete a user account, all associated reports, all chat conversations,
   * and all stored object-storage files (Data Subject Right to Erasure / GDPR).
   *
   * @param {Object} params
   * @param {string} params.authenticatedUserId
   * @returns {Promise<{ success: boolean, deletedUserId: string, deletedReportsCount: number, deletedChatsCount: number, filesScheduledForDeletion: number }>}
   */
  async deleteAccountScoped({ authenticatedUserId }) {
    if (!authenticatedUserId) {
      throw new Error('authenticatedUserId is required to delete account.');
    }

    // 1. Collect all report object keys before database deletion
    const userReports = await Report.find({ userId: authenticatedUserId })
      .select('fileStorage.objectKey fileStorage.provider')
      .lean();

    const filesToClean = userReports
      .map((r) => ({
        objectKey: r.fileStorage?.objectKey,
        provider: r.fileStorage?.provider || 's3',
      }))
      .filter((item) => Boolean(item.objectKey));

    // 2. Cascade delete database collections
    const stats = await this.executeWithTransactionFallback(async (session) => {
      const sessionOpts = session ? { session } : {};

      // Delete all chat conversations owned by user
      const chatRes = await ChatHistory.deleteMany({ userId: authenticatedUserId }, sessionOpts);

      // Delete all reports owned by user
      const reportRes = await Report.deleteMany({ userId: authenticatedUserId }, sessionOpts);

      // Delete the User record
      await User.deleteOne({ _id: authenticatedUserId }, sessionOpts);

      return {
        deletedChatsCount: chatRes.deletedCount || 0,
        deletedReportsCount: reportRes.deletedCount || 0,
      };
    });

    // 3. Batch delete object-storage files with retry safety
    for (const file of filesToClean) {
      try {
        await storageService.deleteFile(file.objectKey);
      } catch (storageErr) {
        await PendingFileCleanup.create({
          objectKey: file.objectKey,
          provider: file.provider,
          lastError: storageErr.message.slice(0, 500),
          status: 'pending',
        }).catch(() => {});
      }
    }

    return {
      success: true,
      deletedUserId: authenticatedUserId,
      deletedReportsCount: stats.deletedReportsCount,
      deletedChatsCount: stats.deletedChatsCount,
      filesScheduledForDeletion: filesToClean.length,
    };
  }

  /**
   * Background worker helper to process pending failed file cleanups
   * @param {number} [batchSize=50]
   * @returns {Promise<{ processed: number, succeeded: number, failed: number }>}
   */
  async processPendingCleanups(batchSize = 50) {
    const pendingItems = await PendingFileCleanup.find({ status: { $in: ['pending', 'retrying'] } })
      .limit(batchSize)
      .lean();

    let succeeded = 0;
    let failed = 0;

    for (const item of pendingItems) {
      try {
        await storageService.deleteFile(item.objectKey);
        await PendingFileCleanup.deleteOne({ _id: item._id });
        succeeded++;
      } catch (err) {
        failed++;
        const newAttempts = item.attempts + 1;
        await PendingFileCleanup.updateOne(
          { _id: item._id },
          {
            $set: {
              attempts: newAttempts,
              status: newAttempts >= 5 ? 'exhausted' : 'retrying',
              lastError: err.message.slice(0, 500),
            },
          }
        );
      }
    }

    return { processed: pendingItems.length, succeeded, failed };
  }
}

export const deletionService = new DeletionService();
export default deletionService;
