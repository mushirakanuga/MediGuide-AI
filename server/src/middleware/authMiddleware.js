/**
 * MediGuide AI — Authentication & Role Authorization Middleware
 *
 * Enforces authenticated identity verification before any controller or service executes.
 *
 * Privacy & Security Invariants:
 * - Cookie & Header Support: Prioritizes secure HttpOnly cookie `token` for web browsers;
 *   falls back to `Authorization: Bearer <token>` for API clients/mobile/tests.
 * - Client-supplied user IDs from request body, query params, or headers are NEVER trusted.
 * - Authenticated user identity is derived strictly from verified cryptographic tokens.
 * - Role-Based Access Control (RBAC): Enforces role hierarchy ('user', 'admin').
 */

import jwt from 'jsonwebtoken';

/**
 * Express middleware to authenticate JWT bearer tokens or HttpOnly cookies.
 * Attaches verified payload to `req.user`.
 */
export const requireAuth = (req, res, next) => {
  let token = null;

  // 1. Check HttpOnly cookie first (recommended for browser SPAs to mitigate XSS token theft)
  if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }
  // 2. Fall back to Authorization: Bearer <token> header (standard for REST API clients and mobile)
  else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({
      status: 'error',
      message: 'Authentication required. Please sign in to access this resource.',
    });
  }

  const secret = process.env.JWT_SECRET || 'fallback_dev_test_secret_32_chars_long!';

  try {
    const decoded = jwt.verify(token, secret);

    if (!decoded || !decoded.userId) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid authentication token: missing user identifier.',
      });
    }

    // Attach validated identity directly to request context
    req.user = {
      userId: decoded.userId.toString(),
      role: decoded.role || 'user',
    };

    next();
  } catch (error) {
    return res.status(401).json({
      status: 'error',
      message: error.name === 'TokenExpiredError' ? 'Session expired. Please sign in again.' : 'Invalid or malformed authentication token.',
    });
  }
};

/**
 * Role-Based Access Control (RBAC) middleware factory.
 * Enforces that the authenticated user possesses one of the allowed roles.
 *
 * @param {...string} allowedRoles (e.g. 'admin', 'user')
 */
export const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return res.status(401).json({
        status: 'error',
        message: 'Authentication required before checking permissions.',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        status: 'error',
        message: 'Access forbidden: Insufficient permissions for this action.',
      });
    }

    next();
  };
};

/**
 * Extracts and asserts the authenticated user ID from the request object.
 * Guaranteed to fail closed if called on an unauthenticated route.
 *
 * @param {import('express').Request} req
 * @returns {string} Authenticated user ID string
 */
export const getAuthenticatedUserId = (req) => {
  const userId = req.user?.userId;

  if (!userId) {
    const error = new Error('Unauthorized: No authenticated user session found in request context.');
    error.statusCode = 401;
    throw error;
  }

  return userId;
};

export const requireAdmin = requireRole('admin');

export const optionalAuth = (req, _res, next) => {
  let token = null;
  if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  } else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }
  if (!token) {
    req.user = null;
    return next();
  }
  const secret = process.env.JWT_SECRET || 'fallback_dev_test_secret_32_chars_long!';
  try {
    const decoded = jwt.verify(token, secret);
    if (decoded && decoded.userId) {
      req.user = { userId: decoded.userId.toString(), role: decoded.role || 'user' };
    } else {
      req.user = null;
    }
  } catch {
    req.user = null;
  }
  next();
};

export default {
  requireAuth,
  requireRole,
  requireAdmin,
  getAuthenticatedUserId,
};
