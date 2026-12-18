import multer from 'multer';
import path from 'path';
import { env } from '../config/env.js';

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.txt']);
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'text/plain',
  'application/octet-stream', // Some clients send generic mime for .txt/.pdf
]);

const storage = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const mimeOk = ALLOWED_MIME_TYPES.has(file.mimetype);

  if (!ALLOWED_EXTENSIONS.has(ext) || !mimeOk) {
    const err = new Error('Only .pdf and .txt files are allowed.');
    err.statusCode = 400;
    return cb(err, false);
  }

  return cb(null, true);
};

export const uploadMiddleware = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: env.maxFileSizeBytes,
    files: 1,
  },
});
