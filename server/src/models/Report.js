/**
 * MediGuide AI — Report Model
 *
 * Defines the user-owned medical report schema, minimized extracted data,
 * educational explanation, and file storage reference.
 *
 * Privacy & Data Minimization Rules:
 * - DATA MINIMIZATION: Full OCR text dumps, unreferenced clinical notes, and
 *   patient identifiers are strictly prohibited from this collection.
 * - NO BINARIES IN MONGO: Only minimal file storage references (objectKey, mimeType,
 *   sizeBytes) are stored. Actual file binaries are stored in object storage.
 * - NO AI TRACE ARTIFACTS: System prompts, intermediate chain-of-thought, API keys,
 *   and raw provider payloads are never persisted.
 * - STRICT OWNERSHIP: Every document is strictly bound to `userId`.
 */

import mongoose from 'mongoose';

export const ALLOWED_STORAGE_PROVIDERS = ['s3', 'r2', 'cloudinary'];
export const ALLOWED_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB maximum
export const PROCESSING_STATUSES = [
  'uploaded',
  'queued',
  'processing',
  'completed',
  'failed',
  'deleted',
];

// Sub-schema for minimized clinical test value readings (e.g. Hemoglobin: 13.5 g/dL)
const extractedValueSchema = new mongoose.Schema(
  {
    label: {
      type: String,
      trim: true,
      maxlength: [120, 'Value label cannot exceed 120 characters.'],
      required: [true, 'Extracted value label is required.'],
    },
    value: {
      type: String,
      trim: true,
      maxlength: [200, 'Extracted value cannot exceed 200 characters.'],
      required: [true, 'Extracted measurement value is required.'],
    },
    unit: {
      type: String,
      trim: true,
      maxlength: [50, 'Measurement unit cannot exceed 50 characters.'],
      default: '',
    },
    referenceRange: {
      type: String,
      trim: true,
      maxlength: [100, 'Reference range cannot exceed 100 characters.'],
      default: '',
    },
  },
  { _id: false }
);

const reportSchema = new mongoose.Schema(
  {
    /**
     * User Ownership Reference
     * Direct foreign key binding this report to its authenticated owner.
     */
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner userId is required.'],
      index: true,
    },

    /**
     * Sanitized client filename for UI presentation
     */
    originalFilename: {
      type: String,
      required: [true, 'Original filename is required.'],
      trim: true,
      maxlength: [255, 'Filename cannot exceed 255 characters.'],
    },

    /**
     * Secure Object Storage Reference
     * Files are stored under non-guessable paths: reports/{userId}/{reportId}/{randomId}
     */
    fileStorage: {
      provider: {
        type: String,
        required: [true, 'Storage provider is required.'],
        enum: {
          values: ALLOWED_STORAGE_PROVIDERS,
          message: 'Unsupported storage provider: {VALUE}. Allowed: s3, r2, cloudinary.',
        },
      },
      objectKey: {
        type: String,
        required: [true, 'Storage objectKey is required.'],
        trim: true,
      },
      mimeType: {
        type: String,
        required: [true, 'MIME type is required.'],
        enum: {
          values: ALLOWED_MIME_TYPES,
          message: 'Unsupported file type: {VALUE}. Allowed: application/pdf, image/jpeg, image/png.',
        },
      },
      sizeBytes: {
        type: Number,
        required: [true, 'File size in bytes is required.'],
        min: [1, 'File size must be at least 1 byte.'],
        max: [MAX_FILE_SIZE_BYTES, 'File size exceeds maximum limit of 10 MB.'],
      },
    },

    uploadedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },

    processingStatus: {
      type: String,
      required: true,
      enum: {
        values: PROCESSING_STATUSES,
        message: 'Invalid processing status: {VALUE}.',
      },
      default: 'uploaded',
    },

    /**
     * Minimized Extracted Data
     * DATA MINIMIZATION RULE:
     * We explicitly do not store full raw OCR text or unstructured doctor notes.
     * Only distilled, educational-relevant observations and lab values are retained.
     */
    extractedData: {
      summary: {
        type: String,
        maxlength: [5000, 'Extracted summary cannot exceed 5000 characters.'],
        default: null,
      },
      findings: {
        type: [
          {
            type: String,
            maxlength: [1000, 'Individual finding cannot exceed 1000 characters.'],
          },
        ],
        default: [],
      },
      values: {
        type: [extractedValueSchema],
        default: [],
      },
    },

    /**
     * User Corrections
     * Allows patient to confirm or adjust AI interpretations for educational context.
     */
    userCorrections: {
      confirmed: {
        type: Boolean,
        default: false,
      },
      correctedSummary: {
        type: String,
        maxlength: [5000, 'User correction cannot exceed 5000 characters.'],
        default: null,
      },
      correctedAt: {
        type: Date,
        default: null,
      },
    },

    /**
     * Educational Explanation
     * Patient-friendly translation of laboratory measurements.
     * EDUCATIONAL RULE: Contains educational context only, not diagnostic instructions.
     */
    educationalExplanation: {
      content: {
        type: String,
        maxlength: [6000, 'Educational explanation cannot exceed 6000 characters.'],
        default: null,
      },
      generatedAt: {
        type: Date,
        default: null,
      },
      disclaimerVersion: {
        type: String,
        maxlength: [30, 'Disclaimer version cannot exceed 30 characters.'],
        default: 'v1.0-educational-only',
      },
    },

    /**
     * AI Metadata
     * DATA MINIMIZATION:
     * Never stores prompts, internal chain-of-thought, or provider secrets.
     */
    aiMetadata: {
      extractionModel: {
        type: String,
        maxlength: [100, 'Extraction model name cannot exceed 100 characters.'],
        default: null,
      },
      explanationModel: {
        type: String,
        maxlength: [100, 'Explanation model name cannot exceed 100 characters.'],
        default: null,
      },
      processingNotes: {
        type: String,
        maxlength: [1000, 'Processing notes cannot exceed 1000 characters.'],
        default: null,
      },
      processingVersion: {
        type: String,
        maxlength: [50, 'Processing version cannot exceed 50 characters.'],
        default: '1.0.0',
      },
      completedAt: {
        type: Date,
        default: null,
      },
      errorCode: {
        type: String,
        maxlength: [100, 'Error code cannot exceed 100 characters.'],
        default: null,
      },
    },
  },
  {
    timestamps: true,
    strict: 'throw', // Reject unexpected fields to enforce schema boundary
  }
);

// ── Compound Indexes ───────────────────────────────────────────────────────────

// Efficient chronological retrieval of user's own reports
reportSchema.index({ userId: 1, uploadedAt: -1 });

// Efficient retrieval by processing pipeline status
reportSchema.index({ userId: 1, processingStatus: 1, updatedAt: -1 });

// ── Schema Validation Hooks ───────────────────────────────────────────────────

/**
 * Validate status-dependent constraints:
 * - "failed" status requires aiMetadata.errorCode
 * - "completed" status requires aiMetadata.completedAt
 */
reportSchema.pre('validate', function () {
  if (this.processingStatus === 'failed') {
    if (!this.aiMetadata || !this.aiMetadata.errorCode) {
      this.invalidate(
        'aiMetadata.errorCode',
        'An error code is required when report processing status is "failed".'
      );
    }
  }

  if (this.processingStatus === 'completed') {
    if (!this.aiMetadata || !this.aiMetadata.completedAt) {
      this.invalidate(
        'aiMetadata.completedAt',
        'A completion timestamp (completedAt) is required when processing status is "completed".'
      );
    }
  }
});

// ── Serialization Transforms ───────────────────────────────────────────────────

reportSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

reportSchema.set('toObject', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

export const Report = mongoose.model('Report', reportSchema);
export default Report;
