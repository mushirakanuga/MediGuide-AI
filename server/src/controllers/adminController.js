/**
 * MediGuide AI — Admin Controller
 *
 * Implements administrator-scoped endpoints for platform statistics, user management,
 * medical reports audit, system diagnostics, and content moderation.
 *
 * Security & Privacy Invariants:
 * - Administrator identity strictly verified via `requireAdmin`.
 * - Passwords, hashes, and API secret keys are NEVER exposed in any response.
 * - Self-demotion and self-deletion protections prevent administrator lockout.
 * - Supports live MongoDB Atlas operations and graceful in-memory dev mode fallback.
 */

import mongoose from 'mongoose';
import User from '../models/User.js';
import Report from '../models/Report.js';
import ChatHistory from '../models/ChatHistory.js';
import deletionService from '../services/deletionService.js';
import { inMemoryUsers, inMemoryReports, inMemoryChats } from '../config/memoryStore.js';

/**
 * Format bytes to human readable format
 */
const formatBytes = (bytes) => {
  if (!bytes || bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

/**
 * GET /api/admin/stats
 * Overview analytics and operational platform metrics
 */
export const getAdminStats = async (req, res) => {
  try {
    const isDbConnected = mongoose.connection.readyState === 1;

    let totalUsers = 0;
    let adminUsers = 0;
    let regularUsers = 0;
    let recentUsersCount = 0;

    let totalReports = 0;
    let reportsByStatus = {
      completed: 0,
      uploaded: 0,
      processing: 0,
      failed: 0,
    };

    let totalChats = 0;
    let totalMessages = 0;

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    if (isDbConnected) {
      // 1. User stats from MongoDB
      totalUsers = await User.countDocuments();
      adminUsers = await User.countDocuments({ role: 'admin' });
      regularUsers = await User.countDocuments({ role: 'user' });
      recentUsersCount = await User.countDocuments({ createdAt: { $gte: sevenDaysAgo } });

      // 2. Report stats from MongoDB
      totalReports = await Report.countDocuments();
      const statusCounts = await Report.aggregate([
        { $group: { _id: '$processingStatus', count: { $sum: 1 } } },
      ]);
      statusCounts.forEach((sc) => {
        if (reportsByStatus[sc._id] !== undefined) {
          reportsByStatus[sc._id] = sc.count;
        }
      });

      // 3. Chat stats from MongoDB
      totalChats = await ChatHistory.countDocuments();
      const messageStats = await ChatHistory.aggregate([
        { $project: { messageCount: { $size: '$messages' } } },
        { $group: { _id: null, total: { $sum: '$messageCount' } } },
      ]);
      totalMessages = messageStats.length > 0 ? messageStats[0].total : 0;
    } else {
      // Fallback: In-memory store metrics
      const usersList = Array.from(inMemoryUsers.values()).filter(
        (u, idx, arr) => arr.findIndex((x) => x._id === u._id) === idx
      );
      totalUsers = usersList.length;
      adminUsers = usersList.filter((u) => u.role === 'admin').length;
      regularUsers = usersList.filter((u) => u.role !== 'admin').length;
      recentUsersCount = usersList.filter(
        (u) => new Date(u.createdAt || Date.now()) >= sevenDaysAgo
      ).length;

      const reportsList = Array.from(inMemoryReports.values());
      totalReports = reportsList.length;
      reportsList.forEach((r) => {
        const status = r.processingStatus || 'uploaded';
        if (reportsByStatus[status] !== undefined) {
          reportsByStatus[status]++;
        }
      });

      const chatsList = Array.from(inMemoryChats.values());
      totalChats = chatsList.length;
      chatsList.forEach((c) => {
        totalMessages += (c.messages || []).length;
      });
    }

    // 4. Gemini AI Configuration & Status
    const geminiKeyConfigured = Boolean(
      process.env.GEMINI_API_KEY &&
      !process.env.GEMINI_API_KEY.includes('your_') &&
      process.env.GEMINI_API_KEY.length > 10
    );

    const configuredModel = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

    // 5. System metrics
    const memory = process.memoryUsage();

    return res.status(200).json({
      status: 'success',
      data: {
        users: {
          total: totalUsers,
          admins: adminUsers,
          regular: regularUsers,
          newLast7Days: recentUsersCount,
        },
        reports: {
          total: totalReports,
          byStatus: reportsByStatus,
          completionRate:
            totalReports > 0
              ? Math.round((reportsByStatus.completed / totalReports) * 100)
              : 100,
        },
        chats: {
          totalSessions: totalChats,
          totalMessages,
        },
        aiService: {
          provider: 'Google Gemini',
          model: configuredModel,
          configured: geminiKeyConfigured,
          status: geminiKeyConfigured ? 'operational' : 'key_missing',
        },
        system: {
          mode: isDbConnected ? 'production_db' : 'dev_in_memory',
          databaseConnected: isDbConnected,
          uptimeSeconds: Math.floor(process.uptime()),
          nodeVersion: process.version,
          memoryUsed: formatBytes(memory.heapUsed),
          memoryTotal: formatBytes(memory.heapTotal),
          serverTime: new Date().toISOString(),
        },
      },
    });
  } catch (error) {
    console.error('❌  [Admin] Failed to aggregate platform stats:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve administrative statistics.',
    });
  }
};

/**
 * GET /api/admin/users
 * Paginated list of registered users with search, role filter, and counts
 */
export const getUsers = async (req, res) => {
  try {
    const isDbConnected = mongoose.connection.readyState === 1;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const search = (req.query.search || '').trim();
    const roleFilter = (req.query.role || '').trim().toLowerCase();

    if (isDbConnected) {
      const query = {};

      if (roleFilter && ['user', 'admin'].includes(roleFilter)) {
        query.role = roleFilter;
      }

      if (search) {
        query.$or = [
          { email: { $regex: search, $options: 'i' } },
          { displayName: { $regex: search, $options: 'i' } },
        ];
      }

      const total = await User.countDocuments(query);
      const rawUsers = await User.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean();

      // Enrich with report and chat counts
      const enrichedUsers = await Promise.all(
        rawUsers.map(async (u) => {
          const [reportCount, chatCount] = await Promise.all([
            Report.countDocuments({ userId: u._id }),
            ChatHistory.countDocuments({ userId: u._id }),
          ]);

          return {
            _id: u._id,
            email: u.email,
            displayName: u.displayName || null,
            role: u.role,
            authProvider: u.authProvider,
            createdAt: u.createdAt,
            updatedAt: u.updatedAt,
            reportCount,
            chatCount,
          };
        })
      );

      return res.status(200).json({
        status: 'success',
        data: {
          users: enrichedUsers,
          pagination: {
            total,
            page,
            limit,
            pages: Math.ceil(total / limit) || 1,
          },
        },
      });
    }

    // In-memory fallback
    let allUsers = Array.from(inMemoryUsers.values()).filter(
      (u, idx, arr) => arr.findIndex((x) => x._id === u._id) === idx
    );

    if (roleFilter && ['user', 'admin'].includes(roleFilter)) {
      allUsers = allUsers.filter((u) => u.role === roleFilter);
    }

    if (search) {
      const lower = search.toLowerCase();
      allUsers = allUsers.filter(
        (u) =>
          u.email?.toLowerCase().includes(lower) ||
          u.displayName?.toLowerCase().includes(lower)
      );
    }

    const total = allUsers.length;
    const startIndex = (page - 1) * limit;
    const paginated = allUsers.slice(startIndex, startIndex + limit);

    const enriched = paginated.map((u) => {
      const reportCount = Array.from(inMemoryReports.values()).filter(
        (r) => r.userId === u._id
      ).length;
      const chatCount = Array.from(inMemoryChats.values()).filter(
        (c) => c.userId === u._id
      ).length;

      return {
        _id: u._id,
        email: u.email,
        displayName: u.displayName || null,
        role: u.role || 'user',
        authProvider: u.authProvider || 'local',
        createdAt: u.createdAt || new Date().toISOString(),
        reportCount,
        chatCount,
      };
    });

    return res.status(200).json({
      status: 'success',
      data: {
        users: enriched,
        pagination: {
          total,
          page,
          limit,
          pages: Math.ceil(total / limit) || 1,
        },
      },
    });
  } catch (error) {
    console.error('❌  [Admin] Failed to fetch users list:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve users list.',
    });
  }
};

/**
 * PATCH /api/admin/users/:id/role
 * Promote or demote user account role
 */
export const updateUserRole = async (req, res) => {
  try {
    const targetUserId = req.params.id;
    const { role } = req.body || {};
    const currentAdminId = req.user.userId;

    if (!role || !['user', 'admin'].includes(role)) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid role specified. Allowed values: user, admin.',
      });
    }

    // Safety check: Prevent admin from demoting their own current session
    if (targetUserId === currentAdminId && role !== 'admin') {
      return res.status(400).json({
        status: 'error',
        message: 'You cannot demote your own account. Ask another administrator to perform this change.',
      });
    }

    const isDbConnected = mongoose.connection.readyState === 1;

    if (isDbConnected) {
      if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
        return res.status(400).json({
          status: 'error',
          message: 'Invalid user ID format.',
        });
      }

      const user = await User.findById(targetUserId);
      if (!user) {
        return res.status(404).json({
          status: 'error',
          message: 'User account not found.',
        });
      }

      user.role = role;
      await user.save();

      return res.status(200).json({
        status: 'success',
        message: `User ${user.email} role updated to "${role}".`,
        data: {
          user: {
            _id: user._id,
            email: user.email,
            displayName: user.displayName,
            role: user.role,
          },
        },
      });
    }

    // In-memory fallback
    const user = inMemoryUsers.get(targetUserId);
    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User account not found.',
      });
    }

    user.role = role;
    inMemoryUsers.set(targetUserId, user);
    if (user.email) {
      inMemoryUsers.set(user.email, user);
    }

    return res.status(200).json({
      status: 'success',
      message: `User ${user.email} role updated to "${role}".`,
      data: {
        user: {
          _id: user._id,
          email: user.email,
          displayName: user.displayName,
          role: user.role,
        },
      },
    });
  } catch (error) {
    console.error('❌  [Admin] Failed to update user role:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Failed to update user role.',
    });
  }
};

/**
 * DELETE /api/admin/users/:id
 * Remove a user account and purge all associated medical data
 */
export const deleteUser = async (req, res) => {
  try {
    const targetUserId = req.params.id;
    const currentAdminId = req.user.userId;

    // Safety check: Prevent admin from deleting their own current session
    if (targetUserId === currentAdminId) {
      return res.status(400).json({
        status: 'error',
        message: 'You cannot delete your own account from the administrator portal.',
      });
    }

    const isDbConnected = mongoose.connection.readyState === 1;

    if (isDbConnected) {
      if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
        return res.status(400).json({
          status: 'error',
          message: 'Invalid user ID format.',
        });
      }

      const user = await User.findById(targetUserId);
      if (!user) {
        return res.status(404).json({
          status: 'error',
          message: 'User account not found.',
        });
      }

      // Cascading deletion of reports and chat histories
      await deletionService.deleteUserAccountCascade({ authenticatedUserId: targetUserId });

      return res.status(200).json({
        status: 'success',
        message: `User account for ${user.email} and all associated records have been permanently deleted.`,
      });
    }

    // In-memory fallback
    const user = inMemoryUsers.get(targetUserId);
    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User account not found.',
      });
    }

    // Clean up in-memory reports and chats
    for (const [key, report] of inMemoryReports.entries()) {
      if (report.userId === targetUserId) {
        inMemoryReports.delete(key);
      }
    }
    for (const [key, chat] of inMemoryChats.entries()) {
      if (chat.userId === targetUserId) {
        inMemoryChats.delete(key);
      }
    }

    inMemoryUsers.delete(targetUserId);
    if (user.email) inMemoryUsers.delete(user.email);

    return res.status(200).json({
      status: 'success',
      message: `User account for ${user.email} and all associated records have been permanently deleted (Dev Mode).`,
    });
  } catch (error) {
    console.error('❌  [Admin] Failed to delete user:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Failed to delete user account.',
    });
  }
};

/**
 * GET /api/admin/reports
 * Paginated platform-wide medical report audit logs
 */
export const getReportsAudit = async (req, res) => {
  try {
    const isDbConnected = mongoose.connection.readyState === 1;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const search = (req.query.search || '').trim();
    const statusFilter = (req.query.status || '').trim().toLowerCase();

    if (isDbConnected) {
      const query = {};

      if (statusFilter && ['completed', 'uploaded', 'processing', 'failed'].includes(statusFilter)) {
        query.processingStatus = statusFilter;
      }

      if (search) {
        query.originalFilename = { $regex: search, $options: 'i' };
      }

      const total = await Report.countDocuments(query);
      const reports = await Report.find(query)
        .populate('userId', 'email displayName role')
        .sort({ uploadedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean();

      const sanitizedReports = reports.map((r) => {
        const owner = r.userId || {};
        return {
          _id: r._id,
          originalFilename: r.originalFilename,
          processingStatus: r.processingStatus,
          mimeType: r.fileStorage?.mimeType,
          sizeBytes: r.fileStorage?.sizeBytes,
          formattedSize: formatBytes(r.fileStorage?.sizeBytes),
          storageProvider: r.fileStorage?.provider,
          uploadedAt: r.uploadedAt,
          findingsCount: r.extractedData?.findings?.length || 0,
          valuesCount: r.extractedData?.values?.length || 0,
          hasExplanation: Boolean(r.educationalExplanation?.content),
          owner: {
            _id: owner._id || null,
            email: owner.email || 'Deleted User',
            displayName: owner.displayName || null,
          },
        };
      });

      return res.status(200).json({
        status: 'success',
        data: {
          reports: sanitizedReports,
          pagination: {
            total,
            page,
            limit,
            pages: Math.ceil(total / limit) || 1,
          },
        },
      });
    }

    // In-memory fallback
    let allReports = Array.from(inMemoryReports.values());

    if (statusFilter && ['completed', 'uploaded', 'processing', 'failed'].includes(statusFilter)) {
      allReports = allReports.filter((r) => r.processingStatus === statusFilter);
    }

    if (search) {
      const lower = search.toLowerCase();
      allReports = allReports.filter((r) =>
        r.originalFilename?.toLowerCase().includes(lower)
      );
    }

    const total = allReports.length;
    const startIndex = (page - 1) * limit;
    const paginated = allReports.slice(startIndex, startIndex + limit);

    const sanitized = paginated.map((r) => {
      const owner = inMemoryUsers.get(r.userId) || {};
      return {
        _id: r._id,
        originalFilename: r.originalFilename,
        processingStatus: r.processingStatus || 'uploaded',
        mimeType: r.fileStorage?.mimeType || 'application/pdf',
        sizeBytes: r.fileStorage?.sizeBytes || 0,
        formattedSize: formatBytes(r.fileStorage?.sizeBytes || 0),
        storageProvider: r.fileStorage?.provider || 'local',
        uploadedAt: r.uploadedAt || r.createdAt || new Date().toISOString(),
        findingsCount: r.extractedData?.findings?.length || 0,
        valuesCount: r.extractedData?.values?.length || 0,
        hasExplanation: Boolean(r.educationalExplanation?.content),
        owner: {
          _id: r.userId,
          email: owner.email || 'Demo User',
          displayName: owner.displayName || null,
        },
      };
    });

    return res.status(200).json({
      status: 'success',
      data: {
        reports: sanitized,
        pagination: {
          total,
          page,
          limit,
          pages: Math.ceil(total / limit) || 1,
        },
      },
    });
  } catch (error) {
    console.error('❌  [Admin] Failed to fetch reports audit log:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve reports audit log.',
    });
  }
};

/**
 * DELETE /api/admin/reports/:id
 * Moderate/delete any medical report on the platform
 */
export const deleteReportByAdmin = async (req, res) => {
  try {
    const reportId = req.params.id;
    const isDbConnected = mongoose.connection.readyState === 1;

    if (isDbConnected) {
      if (!mongoose.Types.ObjectId.isValid(reportId)) {
        return res.status(400).json({
          status: 'error',
          message: 'Invalid report ID format.',
        });
      }

      const report = await Report.findById(reportId);
      if (!report) {
        return res.status(404).json({
          status: 'error',
          message: 'Report not found.',
        });
      }

      // Execute cascade deletion of the report and its chat history
      await deletionService.deleteSingleReportCascade({
        reportId,
        authenticatedUserId: report.userId.toString(),
      });

      return res.status(200).json({
        status: 'success',
        message: `Report "${report.originalFilename}" and associated conversations removed by admin.`,
      });
    }

    // In-memory fallback
    const report = inMemoryReports.get(reportId);
    if (!report) {
      return res.status(404).json({
        status: 'error',
        message: 'Report not found.',
      });
    }

    inMemoryReports.delete(reportId);
    return res.status(200).json({
      status: 'success',
      message: `Report "${report.originalFilename}" removed by admin (Dev Mode).`,
    });
  } catch (error) {
    console.error('❌  [Admin] Failed to delete report:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Failed to delete report.',
    });
  }
};

/**
 * GET /api/admin/health
 * Detailed system diagnostics, database connection state, and AI telemetry
 */
export const getSystemHealth = async (req, res) => {
  try {
    const dbStateCodes = ['disconnected', 'connected', 'connecting', 'disconnecting'];
    const dbState = dbStateCodes[mongoose.connection.readyState] || 'unknown';

    const memory = process.memoryUsage();

    const geminiKeyConfigured = Boolean(
      process.env.GEMINI_API_KEY &&
      !process.env.GEMINI_API_KEY.includes('your_') &&
      process.env.GEMINI_API_KEY.length > 10
    );

    const diagnostics = {
      server: {
        status: 'online',
        uptimeSeconds: Math.floor(process.uptime()),
        uptimeFormatted: `${Math.floor(process.uptime() / 60)} minutes`,
        environment: process.env.NODE_ENV || 'development',
        nodeVersion: process.version,
        platform: process.platform,
        architecture: process.arch,
      },
      database: {
        driver: 'Mongoose',
        state: dbState,
        connected: mongoose.connection.readyState === 1,
        host: mongoose.connection.host || 'in-memory-fallback',
        name: mongoose.connection.name || 'mediguide',
      },
      aiEngine: {
        provider: 'Google Gemini',
        sdk: '@google/genai',
        configuredModel: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
        apiKeyPresent: geminiKeyConfigured,
        status: geminiKeyConfigured ? 'ready' : 'unconfigured',
        rateLimiterActive: true,
      },
      memory: {
        heapUsed: formatBytes(memory.heapUsed),
        heapTotal: formatBytes(memory.heapTotal),
        rss: formatBytes(memory.rss),
      },
      timestamp: new Date().toISOString(),
    };

    return res.status(200).json({
      status: 'success',
      data: diagnostics,
    });
  } catch (error) {
    console.error('❌  [Admin] Failed to run system diagnostics:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Failed to run system diagnostics.',
    });
  }
};

export default {
  getAdminStats,
  getUsers,
  updateUserRole,
  deleteUser,
  getReportsAudit,
  deleteReportByAdmin,
  getSystemHealth,
};
