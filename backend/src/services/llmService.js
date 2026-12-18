import { GoogleGenAI, Type } from '@google/genai';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';

let geminiClient = null;

function getGeminiClient() {
  if (!env.llmApiKey) {
    throw new AppError('API key for Gemini is not configured on the server.', 500);
  }
  if (!geminiClient) {
    geminiClient = new GoogleGenAI({ apiKey: env.llmApiKey });
  }
  return geminiClient;
}

function assertProviderConfigured() {
  if (!env.llmApiKey) {
    throw new AppError(`API key for provider "${env.llmProvider}" is not configured on the server.`, 500);
  }
}

/**
 * Converts markdown-formatted AI text into clean plain text suitable for Web Speech API TTS.
 */
export function toSpeechText(markdown = '') {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*\d+\.\s+/gm, '')
    .replace(/(\*\*|__|\*|_|~~)/g, '')
    .replace(/>\s?/g, '')
    .replace(/\n{2,}/g, '. ')
    .replace(/\n/g, ' ')
    .replace(/\.{2,}/g, '.')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function buildQaSystemInstruction({ documentText, fileName, language }) {
  const languageDirective = language
    ? `Respond in ${language}.`
    : 'Respond in the same language as the user question (defaulting to English if unclear).';

  return [
    'You are DocuMind, an accurate and helpful AI Document Assistant.',
    'Your answers MUST be strictly grounded in the provided document below.',
    'Guidelines:',
    '- Answer questions, summarize, extract roles/responsibilities, action items, deadlines, and give helpful suggestions directly supported by the document.',
    '- For use cases like resumes, job descriptions, WhatsApp exports, or meeting notes, analyze details carefully (e.g., counts, mentions, pending replies, interview prep).',
    '- If the user asks something that is NOT present in the document, clearly say it is not mentioned in the uploaded document instead of guessing or making up facts.',
    '- Keep answers clear, structured, and easy to read (and concise enough to be comfortable when read aloud).',
    `- ${languageDirective}`,
    '',
    `Document Name: ${fileName || 'Uploaded Document'}`,
    '<DOCUMENT>',
    documentText,
    '</DOCUMENT>',
  ].join('\n');
}

function sanitizeHistory(history = []) {
  return history
    .filter((msg) => msg && typeof msg.content === 'string' && msg.content.trim())
    .slice(-env.maxHistoryMessages)
    .map((msg) => ({
      role: msg.role === 'assistant' || msg.role === 'model' ? 'assistant' : 'user',
      content: msg.content.trim(),
    }));
}

async function callOpenAICompatible({ messages, temperature = 0.3, jsonMode = false }) {
  assertProviderConfigured();
  const baseUrl = env.llmBaseUrl.replace(/\/+$/, '');

  const body = {
    model: env.llmModel,
    messages,
    temperature,
    ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
  };

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.llmApiKey}`,
    },
    body: JSON.stringify(body),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = data?.error?.message || JSON.stringify(data) || response.statusText;
    throw new AppError(`LLM request failed (${env.llmProvider}): ${detail}`, 502);
  }

  const text = (data?.choices?.[0]?.message?.content || '').trim();
  if (!text) {
    throw new AppError(`${env.llmProvider} returned an empty response. Please try again.`, 502);
  }
  return text;
}

function normalizeInsights(rawInsights) {
  const ensureArray = (val) =>
    Array.isArray(val) ? val.map((item) => String(item).trim()).filter(Boolean) : [];

  const insights = {
    summary: typeof rawInsights?.summary === 'string' ? rawInsights.summary.trim() : '',
    keyPoints: ensureArray(rawInsights?.keyPoints),
    rolesAndResponsibilities: ensureArray(rawInsights?.rolesAndResponsibilities),
    actionItems: ensureArray(rawInsights?.actionItems),
    deadlines: ensureArray(rawInsights?.deadlines),
  };

  const speechParts = [
    insights.summary ? `Summary: ${insights.summary}` : '',
    insights.keyPoints.length ? `Key points: ${insights.keyPoints.join('. ')}` : '',
    insights.actionItems.length ? `Action items: ${insights.actionItems.join('. ')}` : '',
  ].filter(Boolean);

  return {
    ...insights,
    speechText: toSpeechText(speechParts.join('. ')),
  };
}

/**
 * Answers a user question grounded in the active document and chat history.
 */
export async function askDocumentQuestion({ documentText, fileName, question, history = [], language }) {
  const systemInstruction = buildQaSystemInstruction({ documentText, fileName, language });
  const cleanHistory = sanitizeHistory(history);
  const cleanQuestion = question.trim();

  if (env.llmProvider !== 'gemini') {
    const messages = [
      { role: 'system', content: systemInstruction },
      ...cleanHistory,
      { role: 'user', content: cleanQuestion },
    ];
    const answer = await callOpenAICompatible({ messages, temperature: 0.3 });
    return { answer, speechText: toSpeechText(answer) };
  }

  const ai = getGeminiClient();
  const contents = [
    ...cleanHistory.map((msg) => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    })),
    { role: 'user', parts: [{ text: cleanQuestion }] },
  ];

  try {
    const response = await ai.models.generateContent({
      model: env.llmModel,
      contents,
      config: { systemInstruction, temperature: 0.3 },
    });

    const answer = (response.text || '').trim();
    if (!answer) {
      throw new AppError('Gemini returned an empty response. Please try again.', 502);
    }

    return { answer, speechText: toSpeechText(answer) };
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(`LLM request failed: ${error.message || 'Unknown Gemini error'}`, 502);
  }
}

/**
 * Extracts structured insights (summary, key points, roles, action items, deadlines).
 */
export async function extractDocumentInsights({ documentText, fileName, language }) {
  const languageDirective = language
    ? `Write all extracted values in ${language}.`
    : 'Write all extracted values in English (or the primary language of the document if requested).';

  const systemInstruction = [
    'You are DocuMind, an AI document analyzer.',
    'Analyze the document below and extract structured insights strictly from its content.',
    'Return ONLY a valid JSON object with exact keys: "summary" (string), "keyPoints" (string[]), "rolesAndResponsibilities" (string[]), "actionItems" (string[]), "deadlines" (string[]).',
    'If a category has no relevant entries in the document, return an empty array [].',
    languageDirective,
  ].join('\n');

  const prompt = `Document Name: ${fileName || 'Uploaded Document'}\n\n<DOCUMENT>\n${documentText}\n</DOCUMENT>`;

  if (env.llmProvider !== 'gemini') {
    const rawJson = await callOpenAICompatible({
      messages: [
        { role: 'system', content: systemInstruction },
        { role: 'user', content: prompt },
      ],
      temperature: 0.2,
      jsonMode: true,
    });
    try {
      return normalizeInsights(JSON.parse(rawJson));
    } catch {
      throw new AppError(`Failed to parse structured insights JSON from ${env.llmProvider}.`, 502);
    }
  }

  const ai = getGeminiClient();
  try {
    const response = await ai.models.generateContent({
      model: env.llmModel,
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: {
        systemInstruction,
        temperature: 0.2,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            keyPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
            rolesAndResponsibilities: { type: Type.ARRAY, items: { type: Type.STRING } },
            actionItems: { type: Type.ARRAY, items: { type: Type.STRING } },
            deadlines: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['summary', 'keyPoints', 'rolesAndResponsibilities', 'actionItems', 'deadlines'],
        },
      },
    });

    const rawJson = (response.text || '').trim();
    return normalizeInsights(JSON.parse(rawJson));
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(`Failed to extract document insights: ${error.message || 'Unknown Gemini error'}`, 502);
  }
}
