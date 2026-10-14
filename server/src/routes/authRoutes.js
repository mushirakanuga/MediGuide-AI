/**
 * MediGuide AI — Authentication Routes
 *
 * Defines API routing for user registration, authentication, introspection, and logout.
 */

import express from 'express';
import { register, login, getMe, logout } from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { authLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

// Public Authentication Endpoints (Rate Limited)
router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.post('/logout', logout);

// Protected Identity Introspection Endpoint
router.get('/me', requireAuth, getMe);

export default router;
