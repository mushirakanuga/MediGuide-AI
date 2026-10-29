/**
 * MediGuide AI — Upload Middleware (Multer)
 *
 * Configures secure file uploads in memory for medical report processing.
 *
 * Security & Data Privacy Rules:
 * - Memory Storage: Files are kept in memory buffer (not written to arbitrary unmanaged disk temp paths)
 * - Size limit: 10 MB maximum
 * - MIME filtering: Only 'application/pdf', 'image/jpeg', and 'image/png'
 * - Single file per request
 */

import multer from 'multer';
import { ALLOWED_MIME_TYPES, MAX_FILE_SIZE_BYTES } from '../models/Report.js';

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    const error = new Error(
      `Unsupported file type "${file.mimetype}". Allowed types: PDF, JPEG, PNG.`
    );
    error.code = 'UNSUPPORTED_MEDIA_TYPE';
    return cb(error, false);
  }
  cb(null, true);
};

export const uploadReportMiddleware = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES, // 10MB
    files: 1,
  },
  fileFilter,
});

/**
 * Express middleware wrapper to safely catch Multer errors (file size, format, boundary)
 * and return standard JSON error responses instead of unhandled 500 HTML.
 */
export const handleReportUpload = (req, res, next) => {
  uploadReportMiddleware.single('file')(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({
            success: false,
            message: 'File size exceeds maximum limit of 10 MB.',
          });
        }
        return res.status(400).json({
          success: false,
          message: `Upload error: ${err.message}`,
        });
      }
      return res.status(400).json({
        success: false,
        message: err.message || 'File upload failed.',
      });
    }
    next();
  });
};

export default {
  uploadReportMiddleware,
  handleReportUpload,
};
