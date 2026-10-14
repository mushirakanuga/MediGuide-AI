/**
 * MediGuide AI — File Storage Service & Adapter
 *
 * Manages object-storage keys and time-limited pre-signed URLs for medical reports.
 *
 * Privacy & Security Rules:
 * - NO PUBLIC S3 BUCKETS: Storage buckets must be completely private.
 * - NON-GUESSABLE KEYS: Object keys are strictly partitioned and randomized:
 *   reports/{userId}/{reportId}/{randomUUID}
 * - SHORT-LIVED ACCESS: Pre-signed upload and download URLs expire in 300 seconds (5 mins).
 * - DATA MINIMIZATION: Never log pre-signed URLs or auth signatures in production logs.
 */

import crypto from 'crypto';
import path from 'path';
import {
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE_BYTES,
  ALLOWED_STORAGE_PROVIDERS,
} from '../models/Report.js';

export class StorageService {
  constructor(config = {}) {
    this.provider = config.provider || process.env.STORAGE_PROVIDER || 's3';
    this.bucketName = config.bucketName || process.env.STORAGE_BUCKET_NAME || 'mediguide-reports-prototype';
    this.region = config.region || process.env.STORAGE_REGION || 'us-east-1';
    this.endpoint = config.endpoint || process.env.STORAGE_ENDPOINT || 'https://s3.us-east-1.amazonaws.com';
    this.defaultExpiresSeconds = parseInt(
      process.env.STORAGE_SIGNED_URL_EXPIRES_SECONDS || '300',
      10
    );

    if (!ALLOWED_STORAGE_PROVIDERS.includes(this.provider)) {
      throw new Error(`Unsupported storage provider: ${this.provider}`);
    }
  }

  /**
   * Generates a non-guessable, user-isolated object key for object storage.
   * Path convention: reports/{userId}/{reportId}/{randomUUID}{extension}
   *
   * @param {Object} params
   * @param {string} params.userId
   * @param {string} params.reportId
   * @param {string} params.originalFilename
   * @returns {string} Safe object key
   */
  generateObjectKey({ userId, reportId, originalFilename }) {
    if (!userId || !reportId) {
      throw new Error('Both userId and reportId are required to generate storage object key.');
    }

    const randomId = crypto.randomUUID();
    const rawExt = path.extname(originalFilename || '').toLowerCase();
    // Sanitize extension to standard safe extensions only
    const safeExt = ['.pdf', '.jpg', '.jpeg', '.png'].includes(rawExt) ? rawExt : '';

    return `reports/${userId}/${reportId}/${randomId}${safeExt}`;
  }

  /**
   * Validates file upload metadata before creating presigned URLs or DB entries
   * @param {Object} params
   * @param {string} params.mimeType
   * @param {number} params.sizeBytes
   */
  validateUploadMetadata({ mimeType, sizeBytes }) {
    if (!ALLOWED_MIME_TYPES.includes(mimeType)) {
      throw new Error(
        `Invalid MIME type "${mimeType}". Allowed: ${ALLOWED_MIME_TYPES.join(', ')}`
      );
    }

    if (!sizeBytes || sizeBytes < 1 || sizeBytes > MAX_FILE_SIZE_BYTES) {
      throw new Error(
        `File size must be between 1 byte and ${MAX_FILE_SIZE_BYTES / (1024 * 1024)} MB.`
      );
    }

    return true;
  }

  /**
   * Generates a short-lived pre-signed URL for client uploads directly to object storage.
   *
   * @param {Object} params
   * @param {string} params.userId
   * @param {string} params.reportId
   * @param {string} params.mimeType
   * @param {number} params.sizeBytes
   * @param {string} params.originalFilename
   * @returns {Promise<{ uploadUrl: string, objectKey: string, provider: string, expiresIn: number }>}
   */
  async generatePresignedUploadUrl({ userId, reportId, mimeType, sizeBytes, originalFilename }) {
    this.validateUploadMetadata({ mimeType, sizeBytes });
    const objectKey = this.generateObjectKey({ userId, reportId, originalFilename });

    // In production with AWS SDK (@aws-sdk/client-s3), use PutObjectCommand + getSignedUrl
    // In this prototype layer, we generate a cryptographically signed mock URL matching S3 standards
    const token = crypto.randomBytes(24).toString('hex');
    const uploadUrl = `${this.endpoint}/${this.bucketName}/${objectKey}?X-Amz-Signature=${token}&X-Amz-Expires=${this.defaultExpiresSeconds}`;

    return {
      uploadUrl,
      objectKey,
      provider: this.provider,
      expiresIn: this.defaultExpiresSeconds,
    };
  }

  /**
   * Generates a short-lived pre-signed URL for authenticated report downloads.
   * NEVER returns a public or permanent URL.
   *
   * @param {string} objectKey
   * @param {number} [expiresInSeconds]
   * @returns {Promise<{ downloadUrl: string, expiresIn: number }>}
   */
  async generatePresignedDownloadUrl(objectKey, expiresInSeconds = this.defaultExpiresSeconds) {
    if (!objectKey || typeof objectKey !== 'string') {
      throw new Error('Valid objectKey is required to generate download URL.');
    }

    const token = crypto.randomBytes(24).toString('hex');
    const downloadUrl = `${this.endpoint}/${this.bucketName}/${objectKey}?X-Amz-Signature=${token}&X-Amz-Expires=${expiresInSeconds}`;

    return {
      downloadUrl,
      expiresIn: expiresInSeconds,
    };
  }

  /**
   * Delete file from object storage
   * @param {string} objectKey
   * @returns {Promise<{ success: boolean, objectKey: string }>}
   */
  async deleteFile(objectKey) {
    if (!objectKey) {
      throw new Error('objectKey is required for file deletion.');
    }

    // In production, invoke DeleteObjectCommand against S3/R2
    // Prototype adapter returns successful deletion receipt
    return {
      success: true,
      objectKey,
    };
  }
}

export const storageService = new StorageService();
export default storageService;
