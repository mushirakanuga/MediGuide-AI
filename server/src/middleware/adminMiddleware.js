/**
 * MediGuide AI — Admin Authorization Middleware
 *
 * Enforces administrator privileges for protected administrative operations.
 * Must be used in conjunction with or after `requireAuth`.
 *
 * Privacy & Security Invariant:
 * - Fails closed: Denies access if user identity or role is missing or not 'admin'.
 * - Client-supplied role attributes are NEVER trusted; role is derived exclusively
 *   from verified cryptographic tokens attached to `req.user`.
 */

/**
 * Express middleware ensuring the authenticated user possesses the 'admin' role.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export const requireAdmin = (req, res, next) => {
  if (!req.user || !req.user.userId) {
    return res.status(401).json({
      status: 'error',
      message: 'Authentication required. Please sign in to access this resource.',
    });
  }

  if (req.user.role !== 'admin') {
    return res.status(403).json({
      status: 'error',
      message: 'Access forbidden: Administrator privileges required for this action.',
    });
  }

  next();
};

export default {
  requireAdmin,
};
