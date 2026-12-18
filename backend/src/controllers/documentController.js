import { AppError } from '../middleware/errorHandler.js';
import { extractDocumentText } from '../services/documentParser.js';
import { extractDocumentInsights } from '../services/geminiService.js';
import { sessionStore } from '../services/sessionStore.js';

export async function uploadDocument(req, res, next) {
  try {
    const incognito = req.body?.incognito === 'true' || req.body?.incognito === true;
    const parsed = await extractDocumentText(req.file);

    const session = sessionStore.createSession({
      ...parsed,
      incognito,
    });

    return res.status(201).json({
      success: true,
      document: {
        documentId: session.documentId,
        fileName: session.fileName,
        fileType: session.fileType,
        pageCount: session.pageCount,
        charCount: session.charCount,
        wordCount: session.wordCount,
        truncated: session.truncated,
        incognito: session.incognito,
        textPreview: parsed.textPreview,
        createdAt: session.createdAt,
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function getActiveDocument(_req, res) {
  const session = sessionStore.getSession();
  if (!session) {
    return res.status(200).json({
      success: true,
      active: false,
      document: null,
    });
  }

  return res.status(200).json({
    success: true,
    active: true,
    document: {
      documentId: session.documentId,
      fileName: session.fileName,
      fileType: session.fileType,
      pageCount: session.pageCount,
      charCount: session.charCount,
      wordCount: session.wordCount,
      truncated: session.truncated,
      incognito: session.incognito,
      historyLength: session.history.length,
      createdAt: session.createdAt,
    },
  });
}

export async function clearActiveDocument(req, res) {
  const documentId = req.params.documentId || req.body?.documentId;
  const cleared = sessionStore.clearSession(documentId);

  return res.status(200).json({
    success: true,
    cleared,
    message: cleared ? 'Active document session cleared.' : 'No matching active session found.',
  });
}

export async function getDocumentInsights(req, res, next) {
  try {
    const { documentId, documentText, fileName, language } = req.body || {};

    const session = sessionStore.getSession(documentId);
    const resolvedText = session?.text || (typeof documentText === 'string' ? documentText.trim() : '');
    const resolvedFileName = session?.fileName || fileName || 'Uploaded Document';

    if (!resolvedText) {
      throw new AppError(
        'No active document found. Please upload a PDF or TXT file first.',
        404
      );
    }

    const insights = await extractDocumentInsights({
      documentText: resolvedText,
      fileName: resolvedFileName,
      language: typeof language === 'string' ? language.trim() : '',
    });

    return res.status(200).json({
      success: true,
      documentId: session?.documentId || documentId || null,
      fileName: resolvedFileName,
      insights,
    });
  } catch (error) {
    return next(error);
  }
}
