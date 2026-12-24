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

let cachedConnectPromise = null;

/**
 * Connect to MongoDB Atlas via Mongoose (caches in-flight connection for serverless reuse)
 * @returns {Promise<typeof mongoose>}
 */
export const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  if (cachedConnectPromise) {
    return cachedConnectPromise;
  }

  const uri = process.env.MONGODB_URI;

  if (!uri) {
    const errorMsg = 'FATAL: MONGODB_URI is not defined in environment variables.';
    console.error(`❌  [Database] ${errorMsg}`);
    throw new Error(errorMsg);
  }

  // Connection options optimized for Atlas stability and resilient reconnection
  const options = {
    serverSelectionTimeoutMS: 15000, // Timeout after 15s for resilient reconnection over DNS/network jitter
    connectTimeoutMS: 15000,
    socketTimeoutMS: 45000,
    maxIdleTimeMS: 60000, // Recycle idle pool connections before cloud NAT/firewalls drop them
    heartbeatFrequencyMS: 10000, // Heartbeat every 10s to keep connection healthy
    autoIndex: process.env.NODE_ENV !== 'production',
    maxPoolSize: 10, // Maintain up to 10 socket connections
    minPoolSize: 1, // Keep at least 1 warm connection ready
    retryWrites: true,
    retryReads: true,
  };

  cachedConnectPromise = mongoose
    .connect(uri, options)
    .then((conn) => {
      // Sanitize host display (strip any potential embedded auth or queries)
      const host = conn.connection.host || 'Atlas Cluster';
      console.log(`✅  [Database] Connected to MongoDB Atlas (${host} / DB: ${conn.connection.name})`);
      return conn;
    })
    .catch((error) => {
      cachedConnectPromise = null;
      console.error(`❌  [Database] Connection failed: ${error.message}`);
      throw error;
    });

  return cachedConnectPromise;
};

// ── Connection Event Listeners with Debounced Logging ──────────────────────────
// Atlas Free/Shared clusters (M0) routinely cycle individual idle sockets in the pool.
// Debouncing prevents momentary sub-second pool socket refreshes from flooding the console.

let disconnectTimer = null;

mongoose.connection.on('disconnected', () => {
  if (!disconnectTimer) {
    disconnectTimer = setTimeout(() => {
      if (mongoose.connection.readyState !== 1) {
        console.warn('⚠️  [Database] Mongoose disconnected from MongoDB Atlas. Driver is attempting automatic reconnection...');
      }
      disconnectTimer = null;
    }, 2500);
  }
});

mongoose.connection.on('reconnected', () => {
  if (disconnectTimer) {
    clearTimeout(disconnectTimer);
    disconnectTimer = null;
  }
  console.log('🔄  [Database] Mongoose reconnected to MongoDB Atlas.');
});

mongoose.connection.on('connected', () => {
  if (disconnectTimer) {
    clearTimeout(disconnectTimer);
    disconnectTimer = null;
  }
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
