/**
 * MediGuide AI — Rate Limiting Middleware
 *
 * Mitigates credential stuffing, brute-force password guessing, and DoS attacks.
 */

import rateLimit from 'express-rate-limit';

/**
 * Rate limiter for authentication endpoints (/api/auth/login, /api/auth/register).
 * Restricts an IP to 10 requests per 15-minute window in production.
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'test' ? 1000 : 10, // Generous limit in test mode
  standardHeaders: true, // Return rate limit info in `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  message: {
    status: 'error',
    message: 'Too many authentication attempts from this IP. Please try again after 15 minutes.',
  },
  skipSuccessfulRequests: false,
});

export default {
  authLimiter,
};
