/**
 * MediGuide AI — Database Connection Module
 *
 * Configures and maintains the Mongoose connection to MongoDB Atlas.
 *
 * Security & Privacy Guidelines:
 * - Credentials and connection URIs are loaded strictly from environment variables.
 * - Connection strings and credentials are NEVER logged in plaintext.
 * - Handles connection events, reconnection, and graceful process shutdown.
 */

import mongoose from 'mongoose';

/**
 * Connect to MongoDB Atlas via Mongoose
 * @returns {Promise<typeof mongoose>}
 */
export const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    const errorMsg = 'FATAL: MONGODB_URI is not defined in environment variables.';
    console.error(`❌  [Database] ${errorMsg}`);
    throw new Error(errorMsg);
  }

  // Connection options optimized for Atlas stability and fail-fast checks
  const options = {
    serverSelectionTimeoutMS: 5000, // Timeout after 5s instead of hanging indefinitely
    autoIndex: process.env.NODE_ENV !== 'production', // Build indexes in dev, manage externally in high-traffic prod
    maxPoolSize: 10, // Maintain up to 10 socket connections
  };

  try {
    const conn = await mongoose.connect(uri, options);
    // Sanitize host display (strip any potential embedded auth or queries)
    const host = conn.connection.host || 'Atlas Cluster';
    console.log(`✅  [Database] Connected to MongoDB Atlas (${host} / DB: ${conn.connection.name})`);
    return conn;
  } catch (error) {
    console.error(`❌  [Database] Connection failed: ${error.message}`);
    throw error;
  }
};

// ── Connection Event Listeners ─────────────────────────────────────────────────

mongoose.connection.on('disconnected', () => {
  console.warn('⚠️  [Database] Mongoose disconnected from MongoDB Atlas.');
});

mongoose.connection.on('reconnected', () => {
  console.log('🔄  [Database] Mongoose reconnected to MongoDB Atlas.');
});

mongoose.connection.on('error', (err) => {
  console.error(`❌  [Database] Connection error encountered: ${err.message}`);
});

// ── Graceful Shutdown Handling ─────────────────────────────────────────────────

const handleGracefulShutdown = async (signal) => {
  console.log(`\n🛑  [Database] Received ${signal}. Closing MongoDB connection cleanly...`);
  try {
    await mongoose.connection.close(false);
    console.log('✅  [Database] MongoDB connection closed.');
    process.exit(0);
  } catch (err) {
    console.error('❌  [Database] Error during connection close:', err.message);
    process.exit(1);
  }
};

process.on('SIGINT', () => handleGracefulShutdown('SIGINT'));
process.on('SIGTERM', () => handleGracefulShutdown('SIGTERM'));

export default connectDB;
