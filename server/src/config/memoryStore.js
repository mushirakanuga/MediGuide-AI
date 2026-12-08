/**
 * MediGuide AI — Dev Fallback In-Memory Store
 *
 * Provides instant in-memory storage for local development and offline preview
 * when a live MongoDB Atlas connection URI has not yet been supplied.
 */

export const inMemoryUsers = new Map();
export const inMemoryReports = new Map();
export const inMemoryChats = new Map();

// Seed default dev admin account into in-memory store
const defaultAdminId = 'user_admin_default';
const defaultAdmin = {
  _id: defaultAdminId,
  email: 'admin@mediguide.ai',
  displayName: 'MediGuide Admin',
  role: 'admin',
  passwordHash: '$2b$10$/1VRQKfMn8OFgPMw4oXQaOCdBhEOBIMjJYcKyke0p9/NWxuCJQSBC', // Admin@12345
  authProvider: 'local',
  createdAt: new Date().toISOString(),
};
inMemoryUsers.set('admin@mediguide.ai', defaultAdmin);
inMemoryUsers.set(defaultAdminId, defaultAdmin);
