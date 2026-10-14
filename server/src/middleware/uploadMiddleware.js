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
