/**
 * MediGuide AI — Minimal Express Server (Step 1)
 *
 * What this file does:
 *  - Loads environment variables from .env (via dotenv)
 *  - Creates an Express app
 *  - Enables CORS so the React frontend (on a different port) can talk to it
 *  - Parses incoming JSON request bodies
 *  - Mounts a health-check endpoint at GET /api/health
 *  - Handles unknown routes with a clear 404 JSON response
 *  - Listens on the port defined in .env (defaults to 5000)
 */

import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config(); // Fallback to process.cwd()

import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import feedbackRoutes from './routes/feedbackRoutes.js';

const app = express();
const PORT = process.env.PORT || 5000;

// Trust first proxy (required for express-rate-limit behind Vercel/Render reverse proxies)
app.set('trust proxy', 1);

const isDatabaseConfigured = () =>
  Boolean(
    process.env.MONGODB_URI &&
      !process.env.MONGODB_URI.includes('<DB_USER>') &&
      !process.env.MONGODB_URI.includes('<username>')
  );

// ── Middleware ────────────────────────────────────────────────────────────────

// Allow requests from our React dev server with credentials for HttpOnly cookies.
const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  process.env.CLIENT_ORIGIN,
  process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null,
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, or same-origin)
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, true); // Dev permissive fallback
    },
    credentials: true, // Enables sending/receiving cookies across origins
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Parse cookies from incoming requests
app.use(cookieParser());

// Parse JSON bodies (needed for POST / PUT requests)
app.use(express.json());

// Ensure MongoDB connection is established before API route handlers on serverless cold starts
app.use('/api', async (req, _res, next) => {
  if (req.path === '/health' || req.path === '/' || !isDatabaseConfigured()) {
    return next();
  }
  if (mongoose.connection.readyState !== 1) {
    try {
      await connectDB();
    } catch (err) {
      console.error('❌  [Database] Request connection check failed:', err.message);
    }
  }
  next();
});

// ── Routes ────────────────────────────────────────────────────────────────────

// Mount Authentication routes (/api/auth/register, /api/auth/login, /api/auth/me, /api/auth/logout)
app.use('/api/auth', authRoutes);

// Mount Report routes (/api/reports/upload, /api/reports, /api/reports/:id, etc.)
app.use('/api/reports', reportRoutes);

// Mount Chat routes (/api/chats, /api/chats/:id)
app.use('/api/chats', chatRoutes);

// Mount Admin routes (/api/admin/stats, /api/admin/users, /api/admin/reports, etc.)
app.use('/api/admin', adminRoutes);

// Mount Feedback routes (/api/feedback)
app.use('/api/feedback', feedbackRoutes);

/**
 * GET /
 * Root server welcome endpoint
 */
app.get('/', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    name: 'MediGuide AI API',
    message: 'Backend server is active and running',
    version: '1.0.0',
    documentation: {
      healthCheck: '/api/health',
      reports: '/api/reports',
      chats: '/api/chats',
    },
  });
});

/**
 * GET /api
 * API Index endpoint
 */
app.get('/api', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'MediGuide AI API v1 root',
    healthCheck: '/api/health',
  });
});

/**
 * GET /api/health
 * A simple health-check so we can confirm the server is running.
 * Frontend or a monitoring tool can call this to check availability.
 */
app.get('/api/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'MediGuide AI server is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// ── 404 handler (must come AFTER all defined routes) ─────────────────────────
app.use((_req, res) => {
  res.status(404).json({
    status: 'error',
    message: 'Route not found',
  });
});

// ── Global Error Handler ───────────────────────────────────────────────────────
app.use((err, _req, res, _next) => {
  console.error('Unhandled server error:', err);
  const status = err.status || err.statusCode || 500;
  res.status(status).json({
    status: 'error',
    message: err.message || 'Internal server error',
  });
});

// ── Start server & Database connection ─────────────────────────────────────────
const startServer = async () => {
  if (isDatabaseConfigured()) {
    try {
      await connectDB();
    } catch (err) {
      console.error('❌  Failed to connect to MongoDB Atlas during server startup:', err.message);
    }
  } else {
    console.log('ℹ️  [Database] MONGODB_URI not configured in .env. Running server without database connection.');
  }

  app.listen(PORT, (err) => {
    if (err) {
      console.error(`❌  Failed to start MediGuide AI server on port ${PORT}:`, err.message);
      process.exit(1);
    }
    console.log(`✅  MediGuide AI server running on http://localhost:${PORT}`);
    console.log(`   Health check → http://localhost:${PORT}/api/health`);
    console.log(`   Environment  → ${process.env.NODE_ENV || 'development'}`);
  });
};

const isMainModule =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (!process.env.VERCEL && isMainModule) {
  startServer();
}

export default app;
