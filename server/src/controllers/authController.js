/**
 * MediGuide AI — Authentication Controller
 *
 * Implements user registration, credential verification, current-user introspection,
 * and secure session termination.
 *
 * Security Guidelines:
 * - Passwords are NEVER logged or stored in plaintext.
 * - Client-supplied `role` values are strictly discarded; user accounts are assigned role: 'user'.
 * - Password hashes are excluded from all API output via toJSON transforms.
 * - Sets secure HttpOnly cookies for web browsers and provides bearer tokens for API clients.
 */

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { signAuthToken } from '../services/authOwnershipService.js';
import { inMemoryUsers } from '../config/memoryStore.js';
import { connectDB } from '../config/db.js';

// Password strength requirement: minimum 8 characters, at least 1 letter and 1 number
const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d@$!%*#?&_\-\.]{8,}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const COOKIE_OPTIONS = {
  httpOnly: true, // Prevents client-side JavaScript from accessing the cookie (mitigates XSS)
  secure: process.env.NODE_ENV === 'production', // Transmit only over HTTPS in production
  sameSite: 'lax', // Protects against Cross-Site Request Forgery (CSRF) on navigation
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in milliseconds
};

export const isMongoConfigured = () =>
  Boolean(
    process.env.MONGODB_URI &&
    !process.env.MONGODB_URI.includes('<DB_USER>') &&
    !process.env.MONGODB_URI.includes('<username>') &&
    mongoose.connection.readyState === 1
  );

/**
 * Register a new local user account
 * POST /api/auth/register
 */
export const register = async (req, res) => {
  try {
    const { email, password, displayName } = req.body || {};

    // 1. Validation
    if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({
        status: 'error',
        message: 'Please provide a valid email address.',
      });
    }

    if (!password || typeof password !== 'string' || !PASSWORD_REGEX.test(password)) {
      return res.status(400).json({
        status: 'error',
        message: 'Password must be at least 8 characters long and contain at least one letter and one number.',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // ── Dev / Offline Fallback ONLY when MongoDB is not configured ───────────
    if (!isMongoConfigured()) {
      console.log(`ℹ️  [Dev Mode] Registering ${normalizedEmail} in memory store...`);
      const existing = inMemoryUsers.get(normalizedEmail);
      if (existing) {
        return res.status(409).json({
          status: 'error',
          message: 'An account with this email address already exists.',
        });
      }
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(password, salt);
      const mockUser = {
        _id: 'user_' + Date.now(),
        email: normalizedEmail,
        displayName: displayName && typeof displayName === 'string' ? displayName.trim().slice(0, 80) : normalizedEmail.split('@')[0],
        role: 'user',
        passwordHash,
        createdAt: new Date().toISOString(),
      };
      inMemoryUsers.set(normalizedEmail, mockUser);
      inMemoryUsers.set(mockUser._id, mockUser);

      const token = signAuthToken({
        userId: mockUser._id,
        role: mockUser.role,
      });

      res.cookie('token', token, COOKIE_OPTIONS);
      const { passwordHash: _, ...safeUser } = mockUser;
      return res.status(201).json({
        status: 'success',
        message: 'Account created successfully (Dev / Demo Mode).',
        token,
        user: safeUser,
      });
    }

    // If MongoDB is configured but socket is currently closed, attempt reconnect
    if (mongoose.connection.readyState === 0) {
      try {
        await connectDB();
      } catch (dbErr) {
        return res.status(503).json({
          status: 'error',
          message: 'Database connection is temporarily unavailable. Please retry in a few seconds.',
        });
      }
    }

    // 2. Check for duplicate account
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        status: 'error',
        message: 'An account with this email address already exists.',
      });
    }

    // 3. Hash password securely (bcrypt cost factor: 12)
    const passwordHash = await User.hashPassword(password);

    // 4. Create user with forced 'user' role (NEVER trust client-supplied role)
    const newUser = await User.create({
      authProvider: 'local',
      authProviderId: new mongoose.Types.ObjectId().toString(),
      email: normalizedEmail,
      displayName: displayName && typeof displayName === 'string' ? displayName.trim().slice(0, 80) : null,
      passwordHash,
      role: 'user', // Explicitly hardcoded to prevent privilege escalation
    });

    // 5. Generate authentication token
    const token = signAuthToken({
      userId: newUser._id.toString(),
      role: newUser.role,
    });

    // 6. Set HttpOnly session cookie
    res.cookie('token', token, COOKIE_OPTIONS);

    // 7. Return sanitized response (passwordHash stripped automatically by User toJSON)
    return res.status(201).json({
      status: 'success',
      message: 'Account created successfully.',
      token,
      user: newUser.toJSON(),
    });
  } catch (error) {
    console.error('Registration error:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'An unexpected error occurred during registration. Please try again.',
    });
  }
};

/**
 * Log in with existing credentials
 * POST /api/auth/login
 */
export const login = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    // 1. Input validation
    if (!email || !password) {
      return res.status(400).json({
        status: 'error',
        message: 'Email and password are required.',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // ── Dev / Offline Fallback ONLY when MongoDB is not configured ───────────
    if (!isMongoConfigured()) {
      console.log(`ℹ️  [Dev Mode] Signing in ${normalizedEmail} via memory store...`);
      let user = inMemoryUsers.get(normalizedEmail);
      if (!user) {
        return res.status(401).json({
          status: 'error',
          message: 'Invalid email or password.',
        });
      }

      const isMatch = await bcrypt.compare(password, user.passwordHash);
      if (!isMatch) {
        return res.status(401).json({
          status: 'error',
          message: 'Invalid email or password.',
        });
      }

      const token = signAuthToken({
        userId: user._id,
        role: user.role,
      });

      res.cookie('token', token, COOKIE_OPTIONS);
      const { passwordHash: _, ...safeUser } = user;
      return res.status(200).json({
        status: 'success',
        message: 'Signed in successfully (Dev / Demo Mode).',
        token,
        user: safeUser,
      });
    }

    // If MongoDB is configured but socket is currently closed, attempt reconnect
    if (mongoose.connection.readyState === 0) {
      try {
        await connectDB();
      } catch (dbErr) {
        return res.status(503).json({
          status: 'error',
          message: 'Database connection is temporarily reconnecting. Please retry in a few seconds.',
        });
      }
    }

    // 2. Query user, explicitly selecting +passwordHash (hidden by default)
    let user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

    // 2b. Check MongoDB 'admin' collection (supports custom admin collection records)
    let adminDoc = null;
    try {
      adminDoc = await mongoose.connection.collection('admin').findOne({ email: normalizedEmail });
    } catch (_err) {
      // Safe fallback
    }

    // If account not in User model yet, but exists in 'admin' collection, sync it
    if (!user && adminDoc) {
      let isMatchAdmin = false;
      if (adminDoc.password) {
        if (password === adminDoc.password || password.toLowerCase() === adminDoc.password.toLowerCase()) {
          isMatchAdmin = true;
        } else if (adminDoc.password.startsWith('$2')) {
          isMatchAdmin = await bcrypt.compare(password, adminDoc.password);
        }
      }
      if (isMatchAdmin) {
        const salt = await bcrypt.genSalt(12);
        const passwordHash = await bcrypt.hash(password, salt);
        user = await User.create({
          authProvider: 'local',
          authProviderId: new mongoose.Types.ObjectId().toString(),
          email: normalizedEmail,
          displayName: adminDoc.name || 'MediGuide Admin',
          passwordHash,
          role: 'admin',
        });
      }
    }

    // 3. Unified generic authentication failure check to prevent user enumeration
    if (!user || user.authProvider !== 'local' || !user.passwordHash) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid email or password.',
      });
    }

    // 4. Compare password with bcrypt hash (or fallback to admin collection credentials)
    let isMatch = await user.comparePassword(password);
    if (!isMatch && adminDoc && adminDoc.password) {
      if (password === adminDoc.password || password.toLowerCase() === adminDoc.password.toLowerCase()) {
        isMatch = true;
        user.passwordHash = await User.hashPassword(password);
        user.role = 'admin';
        await user.save();
      }
    }

    if (!isMatch) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid email or password.',
      });
    }

    // 5. Generate authentication token
    const token = signAuthToken({
      userId: user._id.toString(),
      role: user.role,
    });

    // 6. Set HttpOnly session cookie
    res.cookie('token', token, COOKIE_OPTIONS);

    // 7. Return sanitized response
    return res.status(200).json({
      status: 'success',
      message: 'Signed in successfully.',
      token,
      user: user.toJSON(),
    });
  } catch (error) {
    console.error('Login error:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'An unexpected error occurred during sign in. Please try again.',
    });
  }
};

/**
 * Retrieve current authenticated user profile
 * GET /api/auth/me
 */
export const getMe = async (req, res) => {
  try {
    // ── Dev / Offline Fallback ONLY when MongoDB is not configured ───────────
    if (!isMongoConfigured()) {
      const user = inMemoryUsers.get(req.user.userId);
      if (user) {
        const { passwordHash: _, ...safeUser } = user;
        return res.status(200).json({
          status: 'success',
          user: safeUser,
        });
      }
      return res.status(200).json({
        status: 'success',
        user: {
          _id: req.user.userId,
          email: 'demo@mediguide.ai',
          displayName: 'Demo User',
          role: req.user.role || 'user',
        },
      });
    }

    if (mongoose.connection.readyState === 0) {
      try {
        await connectDB();
      } catch (dbErr) {
        return res.status(503).json({
          status: 'error',
          message: 'Database connection is temporarily unavailable.',
        });
      }
    }

    let user = await User.findById(req.user.userId);

    if (!user) {
      if (req.user.role === 'admin') {
        try {
          const adminDoc = await mongoose.connection.collection('admin').findOne({
            $or: [
              { email: 'admin@mediguide.ai' },
              { role: 'admin' },
            ],
          });
          if (adminDoc) {
            return res.status(200).json({
              status: 'success',
              user: {
                _id: req.user.userId,
                email: adminDoc.email || 'admin@mediguide.ai',
                displayName: adminDoc.name || 'MediGuide Admin',
                role: 'admin',
              },
            });
          }
        } catch (_err) {
          // Fallback
        }
      }

      return res.status(404).json({
        status: 'error',
        message: 'User account not found.',
      });
    }

    return res.status(200).json({
      status: 'success',
      user: user.toJSON(),
    });
  } catch (error) {
    console.error('getMe error:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve user profile.',
    });
  }
};

/**
 * Log out and clear session cookie
 * POST /api/auth/logout
 */
export const logout = (_req, res) => {
  res.clearCookie('token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
  });

  return res.status(200).json({
    status: 'success',
    message: 'Signed out successfully.',
  });
};

export default {
  register,
  login,
  getMe,
  logout,
};
