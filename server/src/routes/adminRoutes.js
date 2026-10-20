/**
 * MediGuide AI — Admin Routes
 *
 * Defines API routing for platform administrator capabilities:
 *  - System & AI metrics overview
 *  - User directory & role governance
 *  - Platform-wide medical reports audit
 *  - System telemetry & health diagnostics
 *
 * Security:
 * - All routes strictly require valid JWT session via `requireAuth`.
 * - All routes strictly require verified administrator role via `requireAdmin`.
 */

import express from 'express';
import {
  getAdminStats,
  getUsers,
  updateUserRole,
  deleteUser,
  getReportsAudit,
  deleteReportByAdmin,
  getSystemHealth,
} from '../controllers/adminController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireAdmin } from '../middleware/adminMiddleware.js';

const router = express.Router();

// Enforce both Authentication and Admin role on every endpoint in this router
router.use(requireAuth, requireAdmin);

// Platform statistics & telemetry
router.get('/stats', getAdminStats);
router.get('/health', getSystemHealth);

// User governance
router.get('/users', getUsers);
router.patch('/users/:id/role', updateUserRole);
router.delete('/users/:id', deleteUser);

// Platform-wide reports audit & moderation
router.get('/reports', getReportsAudit);
router.delete('/reports/:id', deleteReportByAdmin);

export default router;
