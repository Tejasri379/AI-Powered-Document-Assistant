import dotenv from 'dotenv';

dotenv.config();

const parsePositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const SUPPORTED_PROVIDERS = new Set(['gemini', 'grok', 'groq', 'openai']);
const rawProvider = (process.env.LLM_PROVIDER || 'gemini').trim().toLowerCase();
const llmProvider = SUPPORTED_PROVIDERS.has(rawProvider) ? rawProvider : 'gemini';

const PROVIDER_DEFAULTS = {
  gemini: {
    model: (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim(),
    apiKey: (process.env.GEMINI_API_KEY || '').trim(),
  },
  grok: {
    model: (process.env.GROK_MODEL || 'grok-3-mini').trim(),
    apiKey: (process.env.GROK_API_KEY || '').trim(),
    baseUrl: (process.env.GROK_BASE_URL || 'https://api.x.ai/v1').trim(),
  },
  groq: {
    model: (process.env.GROQ_MODEL || 'llama-3.3-70b-versatile').trim(),
    apiKey: (process.env.GROQ_API_KEY || '').trim(),
    baseUrl: (process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1').trim(),
  },
  openai: {
    model: (process.env.OPENAI_MODEL || 'gpt-4o-mini').trim(),
    apiKey: (process.env.OPENAI_API_KEY || '').trim(),
    baseUrl: (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').trim(),
  },
};

const activeDefaults = PROVIDER_DEFAULTS[llmProvider];

export const env = {
  port: parsePositiveInt(process.env.PORT, 5000),
  llmProvider,
  llmModel: (process.env.LLM_MODEL || activeDefaults.model).trim(),
  llmApiKey: (process.env.LLM_API_KEY || activeDefaults.apiKey).trim(),
  llmBaseUrl: (process.env.LLM_BASE_URL || activeDefaults.baseUrl || '').trim(),
  corsOrigin: (process.env.CORS_ORIGIN || '*').trim(),
  maxFileSizeBytes: parsePositiveInt(process.env.MAX_FILE_SIZE_MB, 10) * 1024 * 1024,
  maxDocChars: parsePositiveInt(process.env.MAX_DOC_CHARS, 120000),
  maxHistoryMessages: parsePositiveInt(process.env.MAX_HISTORY_MESSAGES, 16),
};
