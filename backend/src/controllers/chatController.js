import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';
import { askDocumentQuestion } from '../services/geminiService.js';
import { sessionStore } from '../services/sessionStore.js';

export async function chatWithDocument(req, res, next) {
  try {
    const {
      documentId,
      question,
      history,
      language,
      incognito = false,
      documentText,
      fileName,
    } = req.body || {};

    if (typeof question !== 'string' || !question.trim()) {
      throw new AppError('Question cannot be empty.', 400);
    }

    const session = sessionStore.getSession(documentId);
    const resolvedText =
      session?.text ||
      (typeof documentText === 'string' ? documentText.trim().slice(0, env.maxDocChars) : '');

    if (!resolvedText) {
      throw new AppError(
        'Document session not found or expired. Please upload the PDF or TXT file again.',
        404
      );
    }

    const isIncognito = Boolean(incognito || session?.incognito);

    // Prefer stored single-chat history; fall back to client-provided history if stateless fallback is used
    const effectiveHistory =
      !isIncognito && session
        ? session.history
        : Array.isArray(history)
          ? history
          : [];

    const result = await askDocumentQuestion({
      documentText: resolvedText,
      fileName: session?.fileName || fileName || 'Uploaded Document',
      question: question.trim(),
      history: effectiveHistory,
      language: typeof language === 'string' ? language.trim() : '',
    });

    if (session && !isIncognito) {
      sessionStore.appendTurn(session.documentId, question.trim(), result.answer);
    }

    return res.status(200).json({
      success: true,
      documentId: session?.documentId || documentId || null,
      fileName: session?.fileName || fileName || 'Uploaded Document',
      answer: result.answer,
      speechText: result.speechText,
      incognito: isIncognito,
      historyCount: session && !isIncognito ? session.history.length : 0,
    });
  } catch (error) {
    return next(error);
  }
}
