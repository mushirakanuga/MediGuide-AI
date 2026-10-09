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
 *
 * NOT included yet (added in future steps):
 *  - MongoDB / Mongoose connection
 *  - Authentication routes (JWT / bcrypt)
 *  - Report upload (Multer)
 *  - Gemini AI integration
 */

import 'dotenv/config';
import express from 'express';
import cors from 'cors';

const app = express();
const PORT = process.env.PORT || 5000;

// ── Middleware ────────────────────────────────────────────────────────────────

// Allow requests from our React dev server.
// In production, replace the origin with your real frontend URL.
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Parse JSON bodies (needed for POST / PUT requests later)
app.use(express.json());

// ── Routes ────────────────────────────────────────────────────────────────────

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

// ── Start listening ───────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`✅  MediGuide AI server running on http://localhost:${PORT}`);
  console.log(`   Health check → http://localhost:${PORT}/api/health`);
  console.log(`   Environment  → ${process.env.NODE_ENV || 'development'}`);
});
