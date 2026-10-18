/**
 * MediGuide AI — Dev Fallback In-Memory Store
 *
 * Provides instant in-memory storage for local development and offline preview
 * when a live MongoDB Atlas connection URI has not yet been supplied.
 */

export const inMemoryUsers = new Map();
export const inMemoryReports = new Map();
export const inMemoryChats = new Map();
