import crypto from 'crypto';
import { env } from '../config/env.js';

/**
 * Single-conversation in-memory store.
 * Keeps the currently active document and its sliding-window conversation history.
 * Starting a new upload replaces the previous chat context as requested.
 */
class SingleChatSessionStore {
  constructor() {
    this.activeSession = null;
  }

  createSession({ fileName, fileType, pageCount, charCount, wordCount, truncated, text, incognito = false }) {
    const documentId = crypto.randomUUID();
    this.activeSession = {
      documentId,
      fileName,
      fileType,
      pageCount,
      charCount,
      wordCount,
      truncated,
      text,
      incognito: Boolean(incognito),
      history: [],
      createdAt: new Date().toISOString(),
    };
    return this.activeSession;
  }

  getSession(documentId) {
    if (!this.activeSession) return null;
    if (documentId && this.activeSession.documentId !== documentId) {
      return null;
    }
    return this.activeSession;
  }

  appendTurn(documentId, userMessage, assistantMessage) {
    const session = this.getSession(documentId);
    if (!session || session.incognito) return;

    session.history.push(
      { role: 'user', content: userMessage },
      { role: 'assistant', content: assistantMessage }
    );

    if (session.history.length > env.maxHistoryMessages) {
      session.history = session.history.slice(-env.maxHistoryMessages);
    }
  }

  clearSession(documentId) {
    if (!this.activeSession) return false;
    if (documentId && this.activeSession.documentId !== documentId) {
      return false;
    }
    this.activeSession = null;
    return true;
  }
}

export const sessionStore = new SingleChatSessionStore();
