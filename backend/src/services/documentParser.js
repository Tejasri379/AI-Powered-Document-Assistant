import { createRequire } from 'module';
import path from 'path';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';

const require = createRequire(import.meta.url);
// Import internal parser directly to avoid pdf-parse's index.js test-file side effect in ESM
const pdfParse = require('pdf-parse/lib/pdf-parse.js');

/**
 * Normalizes whitespace and trims extracted document text.
 */
function normalizeText(rawText) {
  return (rawText || '')
    .replace(/\r\n/g, '\n')
    .replace(/\u0000/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Extracts readable text from an uploaded PDF or TXT multer file object.
 */
export async function extractDocumentText(file) {
  if (!file || !file.buffer) {
    throw new AppError('No file provided. Please upload a PDF or TXT file.', 400);
  }

  const ext = path.extname(file.originalname || '').toLowerCase();
  let rawText = '';
  let pageCount = null;

  if (ext === '.pdf') {
    try {
      const parsed = await pdfParse(file.buffer);
      rawText = parsed.text || '';
      pageCount = parsed.numpages || null;
    } catch (error) {
      throw new AppError('Failed to extract text from PDF. The file may be corrupted or scanned without OCR.', 422);
    }
  } else if (ext === '.txt') {
    rawText = file.buffer.toString('utf8');
  } else {
    throw new AppError('Unsupported file format. Only .pdf and .txt files are allowed.', 400);
  }

  const cleaned = normalizeText(rawText);
  if (!cleaned) {
    throw new AppError('The uploaded file contains no readable text.', 400);
  }

  const truncated = cleaned.length > env.maxDocChars;
  const text = truncated ? cleaned.slice(0, env.maxDocChars) : cleaned;
  const wordCount = text.split(/\s+/).filter(Boolean).length;

  return {
    fileName: file.originalname,
    fileType: ext.replace('.', ''),
    pageCount,
    charCount: text.length,
    originalCharCount: cleaned.length,
    wordCount,
    truncated,
    text,
    textPreview: text.slice(0, 300) + (text.length > 300 ? '...' : ''),
  };
}
