import { GoogleGenAI, Type } from '@google/genai';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';

let client = null;

function getGeminiClient() {
  if (!env.geminiApiKey) {
    throw new AppError('GEMINI_API_KEY is not configured on the server.', 500);
  }
  if (!client) {
    client = new GoogleGenAI({ apiKey: env.geminiApiKey });
  }
  return client;
}

/**
 * Converts markdown-formatted AI text into clean plain text suitable for Web Speech API TTS.
 */
export function toSpeechText(markdown = '') {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ') // Remove code blocks
    .replace(/`([^`]+)`/g, '$1') // Inline code
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1') // Images
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1') // Links
    .replace(/^#{1,6}\s+/gm, '') // Headings
    .replace(/^\s*[-*+]\s+/gm, '') // Unordered list bullets
    .replace(/^\s*\d+\.\s+/gm, '') // Ordered list numbers
    .replace(/(\*\*|__|\*|_|~~)/g, '') // Emphasis markers
    .replace(/>\s?/g, '') // Blockquotes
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

function formatHistoryForGemini(history = []) {
  return history
    .filter((msg) => msg && typeof msg.content === 'string' && msg.content.trim())
    .slice(-env.maxHistoryMessages)
    .map((msg) => ({
      role: msg.role === 'assistant' || msg.role === 'model' ? 'model' : 'user',
      parts: [{ text: msg.content.trim() }],
    }));
}

/**
 * Answers a user question grounded in the active document and chat history.
 */
export async function askDocumentQuestion({ documentText, fileName, question, history = [], language }) {
  const ai = getGeminiClient();
  const systemInstruction = buildQaSystemInstruction({ documentText, fileName, language });

  const contents = [
    ...formatHistoryForGemini(history),
    { role: 'user', parts: [{ text: question.trim() }] },
  ];

  try {
    const response = await ai.models.generateContent({
      model: env.geminiModel,
      contents,
      config: {
        systemInstruction,
        temperature: 0.3,
      },
    });

    const answer = (response.text || '').trim();
    if (!answer) {
      throw new AppError('Gemini returned an empty response. Please try again.', 502);
    }

    return {
      answer,
      speechText: toSpeechText(answer),
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(`LLM request failed: ${error.message || 'Unknown Gemini error'}`, 502);
  }
}

/**
 * Extracts structured insights (summary, key points, roles, action items, deadlines).
 */
export async function extractDocumentInsights({ documentText, fileName, language }) {
  const ai = getGeminiClient();
  const languageDirective = language
    ? `Write all extracted values in ${language}.`
    : 'Write all extracted values in English (or the primary language of the document if requested).';

  const systemInstruction = [
    'You are DocuMind, an AI document analyzer.',
    'Analyze the document below and extract structured insights strictly from its content.',
    'If a category has no relevant entries in the document, return an empty array [].',
    languageDirective,
  ].join('\n');

  const prompt = `Document Name: ${fileName || 'Uploaded Document'}\n\n<DOCUMENT>\n${documentText}\n</DOCUMENT>`;

  try {
    const response = await ai.models.generateContent({
      model: env.geminiModel,
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: {
        systemInstruction,
        temperature: 0.2,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: {
              type: Type.STRING,
              description: 'A clear 2-4 sentence overview of the document.',
            },
            keyPoints: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Important takeaways or highlights from the document.',
            },
            rolesAndResponsibilities: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Mentioned roles, owners, or responsibilities.',
            },
            actionItems: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Tasks, next steps, or follow-ups identified in the document.',
            },
            deadlines: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Dates, timelines, or deadlines mentioned in the document.',
            },
          },
          required: ['summary', 'keyPoints', 'rolesAndResponsibilities', 'actionItems', 'deadlines'],
        },
      },
    });

    const rawJson = (response.text || '').trim();
    const insights = JSON.parse(rawJson);

    const speechParts = [
      insights.summary ? `Summary: ${insights.summary}` : '',
      insights.keyPoints?.length ? `Key points: ${insights.keyPoints.join('. ')}` : '',
      insights.actionItems?.length ? `Action items: ${insights.actionItems.join('. ')}` : '',
    ].filter(Boolean);

    return {
      ...insights,
      speechText: toSpeechText(speechParts.join('. ')),
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(`Failed to extract document insights: ${error.message || 'Unknown Gemini error'}`, 502);
  }
}
