import dotenv from 'dotenv';

dotenv.config();

const parsePositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

export const env = {
  port: parsePositiveInt(process.env.PORT, 5000),
  geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
  geminiModel: (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim(),
  corsOrigin: (process.env.CORS_ORIGIN || '*').trim(),
  maxFileSizeBytes: parsePositiveInt(process.env.MAX_FILE_SIZE_MB, 10) * 1024 * 1024,
  maxDocChars: parsePositiveInt(process.env.MAX_DOC_CHARS, 120000),
  maxHistoryMessages: parsePositiveInt(process.env.MAX_HISTORY_MESSAGES, 16),
};
