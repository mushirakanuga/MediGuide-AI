/**
 * MediGuide AI — User Model
 *
 * Defines the user identity schema and indexes.
 *
 * Privacy & Data Minimization Rules:
 * - DATA MINIMIZATION: Only minimal account identity attributes are stored.
 * - SENSITIVE DATA EXCLUSION: Do NOT add date of birth, home address, phone number,
 *   insurance identifiers, or any medical/health details to this collection.
 * - PASSWORDS: Plaintext passwords are NEVER persisted. For local authentication,
 *   only bcrypt salted hashes are stored in `passwordHash` with `select: false`.
 * - Third-party identity (Clerk, Auth0, Firebase) stores only the provider subject ID.
 */

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const VALID_AUTH_PROVIDERS = ['clerk', 'auth0', 'firebase', 'local'];
const VALID_ROLES = ['user', 'admin'];

// Basic RFC 5322 compliant email regex pattern for validation
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const userSchema = new mongoose.Schema(
  {
    authProvider: {
      type: String,
      required: [true, 'Authentication provider is required.'],
      enum: {
        values: VALID_AUTH_PROVIDERS,
        message: 'Invalid auth provider: {VALUE}. Allowed: clerk, auth0, firebase, local.',
      },
      index: true,
    },

    authProviderId: {
      type: String,
      required: [true, 'Auth provider user identifier is required.'],
      trim: true,
      maxlength: [255, 'Auth provider ID cannot exceed 255 characters.'],
    },

    email: {
      type: String,
      required: [true, 'Email address is required.'],
      lowercase: true,
      trim: true,
      match: [EMAIL_REGEX, 'Please provide a valid email address.'],
      maxlength: [254, 'Email address cannot exceed 254 characters.'],
    },

    displayName: {
      type: String,
      trim: true,
      maxlength: [80, 'Display name cannot exceed 80 characters.'],
      default: null,
    },

    role: {
      type: String,
      required: true,
      enum: {
        values: VALID_ROLES,
        message: 'Invalid user role: {VALUE}. Allowed: user, admin.',
      },
      default: 'user',
    },

    /**
     * Password Hash (Local Authentication Only)
     * - Stored ONLY if authProvider === 'local'.
     * - `select: false` ensures this field is excluded by default in all queries.
     * - Never exposed to frontend or logged in service layers.
     */
    passwordHash: {
      type: String,
      select: false,
      required: [
        function () {
          return this.authProvider === 'local';
        },
        'Password hash is required for local accounts.',
      ],
    },

    // ─────────────────────────────────────────────────────────────────────────
    // DATA MINIMIZATION NOTICE:
    // Explicitly excluded fields:
    // - dateOfBirth, gender, phone, ssn, insuranceId, address, medicalHistory
    // MediGuide AI is an educational tool; patient demographic identifiers
    // are strictly prohibited from being collected or stored in user records.
    // ─────────────────────────────────────────────────────────────────────────
  },
  {
    timestamps: true, // Automatically manages createdAt and updatedAt
    strict: 'throw',  // Reject unexpected fields to enforce strict schema boundaries
  }
);

// ── Indexes ────────────────────────────────────────────────────────────────────

// Compound unique index ensuring an identity provider account can only exist once
userSchema.index({ authProvider: 1, authProviderId: 1 }, { unique: true });

// Unique index on email ensuring single account per verified email address
userSchema.index({ email: 1 }, { unique: true });

// ── Serialization Transforms ───────────────────────────────────────────────────

userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    // Strip sensitive internal fields and version key on serialization
    delete ret.passwordHash;
    delete ret.__v;
    return ret;
  },
});

userSchema.set('toObject', {
  transform: (_doc, ret) => {
    delete ret.passwordHash;
    delete ret.__v;
    return ret;
  },
});

// ── Static & Instance Methods ──────────────────────────────────────────────────

/**
 * Hash a plain password using bcrypt (cost factor: 12)
 * @param {string} plainPassword
 * @returns {Promise<string>}
 */
userSchema.statics.hashPassword = async function (plainPassword) {
  if (!plainPassword || typeof plainPassword !== 'string' || plainPassword.length < 8) {
    throw new Error('Password must be at least 8 characters long.');
  }
  const salt = await bcrypt.genSalt(12);
  return bcrypt.hash(plainPassword, salt);
};

/**
 * Compare candidate plaintext password against user's stored bcrypt hash
 * Note: Caller must explicitly select `+passwordHash` in the query to compare.
 * @param {string} candidatePassword
 * @returns {Promise<boolean>}
 */
userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.passwordHash) {
    throw new Error('Password hash not loaded. Ensure "+passwordHash" was selected in query.');
  }
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

export const User = mongoose.model('User', userSchema);
export default User;
