import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  MessageSquare,
  PanelLeftOpen,
  PanelRightOpen,
  PlugZap,
  RefreshCw,
  Shield,
  Sparkles,
  X,
} from 'lucide-react';
import { documindApi, getStoredBaseUrl, setStoredBaseUrl } from './api/documindApi';
import { ApiInspector } from './components/ApiInspector';
import { ChatHistorySidebar } from './components/ChatHistorySidebar';
import { ChatPanel } from './components/ChatPanel';
import { DocumentRightPanel } from './components/DocumentRightPanel';
import { InsightsPanel } from './components/InsightsPanel';
import { useSpeechHighlighter } from './hooks/useSpeechHighlighter';
import { deleteFileBlob, loadFileBlob, saveFileBlob } from './utils/fileCache';

const CHATS_STORAGE_KEY = 'documind_chats_v1';
const DOCS_STORAGE_KEY = 'documind_saved_docs_v1';
const ACTIVE_CHAT_KEY = 'documind_active_chat_v1';

const LANGUAGES = [
  { label: 'Auto', value: '' },
  { label: 'English', value: 'English' },
  { label: 'Hinglish', value: 'Hinglish' },
  { label: 'Hindi', value: 'Hindi' },
  { label: 'Spanish', value: 'Spanish' },
];

function createEmptyChat(incognito = false) {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID ? crypto.randomUUID() : `chat-${Date.now()}`,
    title: incognito ? 'Incognito Chat' : 'New Chat',
    incognito: Boolean(incognito),
    pinned: false,
    document: null,
    messages: [],
    insights: null,
    createdAt: now,
    updatedAt: now,
  };
}

function loadStoredChats() {
  try {
    const raw = localStorage.getItem(CHATS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // Ignore parse errors
  }
  return [createEmptyChat(false)];
}

function loadStoredDocs() {
  try {
    const raw = localStorage.getItem(DOCS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [baseUrl, setBaseUrl] = useState(() => getStoredBaseUrl());
  const [urlInput, setUrlInput] = useState(() => getStoredBaseUrl());
  const [showUrlEditor, setShowUrlEditor] = useState(false);

  const [health, setHealth] = useState(null);
  const [healthError, setHealthError] = useState('');
  const [isCheckingHealth, setIsCheckingHealth] = useState(false);

  const [chats, setChats] = useState(() => loadStoredChats());
  const [activeChatId, setActiveChatId] = useState(() => {
    try {
      const savedId = localStorage.getItem(ACTIVE_CHAT_KEY);
      const initialChats = loadStoredChats();
      if (savedId && initialChats.some((c) => c.id === savedId)) {
        return savedId;
      }
      return initialChats[0].id;
    } catch {
      return loadStoredChats()[0].id;
    }
  });
  const [savedDocs, setSavedDocs] = useState(() => loadStoredDocs());
  const [backendDocId, setBackendDocId] = useState(null);

  const [leftOpen, setLeftOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth > 960 : true
  );
  const [rightOpen, setRightOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth > 1100 : true
  );

  const [uploadIncognito, setUploadIncognito] = useState(false);
  const [incognitoTurn, setIncognitoTurn] = useState(false);
  const [language, setLanguage] = useState('');
  const [activeTab, setActiveTab] = useState('chat');
  const [logs, setLogs] = useState([]);

  const [isUploading, setIsUploading] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [isSyncingDoc, setIsSyncingDoc] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isGeneratingInsights, setIsGeneratingInsights] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');

  const speech = useSpeechHighlighter();

  const activeChat = useMemo(
    () => chats.find((c) => c.id === activeChatId) || chats[0] || null,
    [chats, activeChatId]
  );

  // Persist non-incognito chats
  useEffect(() => {
    try {
      const persistable = chats.filter((c) => !c.incognito);
      localStorage.setItem(
        CHATS_STORAGE_KEY,
        JSON.stringify(persistable.length ? persistable : [createEmptyChat(false)])
      );
      if (activeChat && !activeChat.incognito) {
        localStorage.setItem(ACTIVE_CHAT_KEY, activeChat.id);
      }
    } catch {
      // Ignore quota errors
    }
  }, [chats, activeChat]);

  useEffect(() => {
    try {
      localStorage.setItem(DOCS_STORAGE_KEY, JSON.stringify(savedDocs));
    } catch {
      // Ignore
    }
  }, [savedDocs]);

  useEffect(() => {
    if (activeChat) {
      setIncognitoTurn(Boolean(activeChat.incognito || activeChat.document?.incognito));
    }
  }, [activeChat]);

  const addLog = useCallback((entry) => {
    setLogs((prev) => [entry, ...prev].slice(0, 50));
  }, []);

  const updateChatById = useCallback((chatId, updater) => {
    setChats((prev) =>
      prev.map((chat) => {
        if (chat.id !== chatId) return chat;
        const next = typeof updater === 'function' ? updater(chat) : { ...chat, ...updater };
        return { ...next, updatedAt: new Date().toISOString() };
      })
    );
  }, []);

  const syncActiveDocumentFromBackend = useCallback(
    async (targetUrl) => {
      try {
        const res = await documindApi.getActiveDocument(targetUrl, addLog);
        if (res.active && res.document) {
          setBackendDocId(res.document.documentId);
          setChats((prev) => {
            const alreadyOwned = prev.some(
              (c) => c.document?.documentId === res.document.documentId
            );
            if (alreadyOwned) return prev;

            const current = prev.find((c) => c.id === activeChatId) || prev[0];
            if (current && !current.document && current.messages.length === 0) {
              return prev.map((c) =>
                c.id === current.id
                  ? {
                      ...c,
                      title: c.title === 'New Chat' ? res.document.fileName : c.title,
                      document: { ...res.document },
                      updatedAt: new Date().toISOString(),
                    }
                  : c
              );
            }
            return prev;
          });
        } else {
          setBackendDocId(null);
        }
      } catch {
        // Health check handles offline errors
      }
    },
    [activeChatId, addLog]
  );

  const checkBackend = useCallback(
    async (targetUrl = baseUrl) => {
      setIsCheckingHealth(true);
      setHealthError('');
      try {
        const res = await documindApi.checkHealth(targetUrl, addLog);
        setHealth(res);
        await syncActiveDocumentFromBackend(targetUrl);
      } catch (err) {
        setHealth(null);
        setHealthError(err.message);
      } finally {
        setIsCheckingHealth(false);
      }
    },
    [addLog, baseUrl, syncActiveDocumentFromBackend]
  );

  useEffect(() => {
    checkBackend(baseUrl);
  }, [baseUrl, checkBackend]);

  const handleApplyUrl = (e) => {
    e.preventDefault();
    const cleaned = setStoredBaseUrl(urlInput);
    setUrlInput(cleaned);
    setShowUrlEditor(false);
    if (cleaned === baseUrl) {
      checkBackend(cleaned);
    } else {
      setBaseUrl(cleaned);
    }
  };

  /**
   * Ensures the chat's selected document is currently active in backend memory.
   * If the user switched chats or restarted the backend, re-uploads the cached File from IndexedDB.
   */
  const ensureBackendDocActive = useCallback(
    async (doc, targetChatId) => {
      if (!doc) return null;
      if (backendDocId && doc.documentId === backendDocId) {
        return doc.documentId;
      }

      if (!doc.cacheKey) {
        throw new Error(
          'This document session expired on the backend and has no local cached copy. Please re-upload it.'
        );
      }

      const cachedFile = await loadFileBlob(doc.cacheKey);
      if (!cachedFile) {
        throw new Error(
          `Local cached file for "${doc.fileName}" was not found. Please upload it again.`
        );
      }

      setIsSyncingDoc(true);
      try {
        const res = await documindApi.uploadDocument(
          baseUrl,
          { file: cachedFile, incognito: Boolean(doc.incognito) },
          addLog
        );
        const refreshedDoc = { ...res.document, cacheKey: doc.cacheKey };
        setBackendDocId(refreshedDoc.documentId);

        setSavedDocs((prev) =>
          prev.map((d) => (d.cacheKey === doc.cacheKey ? refreshedDoc : d))
        );
        if (targetChatId) {
          updateChatById(targetChatId, (c) => ({
            ...c,
            document: refreshedDoc,
          }));
        }
        return refreshedDoc.documentId;
      } finally {
        setIsSyncingDoc(false);
      }
    },
    [addLog, backendDocId, baseUrl, updateChatById]
  );

  const handleUploadFile = async (file) => {
    if (!activeChat) return;
    setErrorBanner('');
    setIsUploading(true);
    speech.stop();

    try {
      const effectiveIncognito = Boolean(uploadIncognito || activeChat.incognito);
      const res = await documindApi.uploadDocument(
        baseUrl,
        { file, incognito: effectiveIncognito },
        addLog
      );

      const cacheKey = `${file.name}-${file.size}-${file.lastModified}`;
      if (!effectiveIncognito) {
        await saveFileBlob(cacheKey, file);
      }

      const enrichedDoc = { ...res.document, cacheKey: effectiveIncognito ? null : cacheKey };
      setBackendDocId(enrichedDoc.documentId);

      if (!effectiveIncognito) {
        setSavedDocs((prev) => {
          const filtered = prev.filter((d) => d.cacheKey !== cacheKey);
          return [enrichedDoc, ...filtered].slice(0, 20);
        });
      }

      updateChatById(activeChat.id, (chat) => ({
        ...chat,
        title:
          chat.title === 'New Chat' || chat.title === 'Incognito Chat'
            ? enrichedDoc.fileName
            : chat.title,
        document: enrichedDoc,
        insights: null,
      }));
      setIncognitoTurn(Boolean(enrichedDoc.incognito));
    } catch (err) {
      setErrorBanner(err.message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleSelectSavedDoc = async (doc) => {
    if (!activeChat) return;
    setErrorBanner('');
    speech.stop();

    try {
      await ensureBackendDocActive(doc, activeChat.id);
      updateChatById(activeChat.id, (chat) => ({
        ...chat,
        title:
          chat.title === 'New Chat' || chat.title === 'Incognito Chat'
            ? doc.fileName
            : chat.title,
        insights: null,
      }));
    } catch (err) {
      setErrorBanner(err.message);
    }
  };

  const handleRemoveSavedDoc = async (cacheKey) => {
    await deleteFileBlob(cacheKey);
    setSavedDocs((prev) => prev.filter((d) => d.cacheKey !== cacheKey));
  };

  const handleClearActiveDoc = async () => {
    if (!activeChat) return;
    setErrorBanner('');
    setIsClearing(true);
    speech.stop();
    try {
      if (activeChat.document?.documentId === backendDocId) {
        await documindApi.clearActiveDocument(baseUrl, addLog);
        setBackendDocId(null);
      }
      updateChatById(activeChat.id, {
        document: null,
        insights: null,
      });
    } catch (err) {
      setErrorBanner(err.message);
    } finally {
      setIsClearing(false);
    }
  };

  const handleNewChat = (incognito = false) => {
    speech.stop();
    setErrorBanner('');
    const nextChat = createEmptyChat(incognito);
    setChats((prev) => [nextChat, ...prev]);
    setActiveChatId(nextChat.id);
    setActiveTab('chat');
    setIncognitoTurn(Boolean(incognito));
    if (typeof window !== 'undefined' && window.innerWidth <= 960) {
      setLeftOpen(false);
    }
  };

  const handleSelectChat = async (chatId) => {
    if (chatId === activeChatId) return;
    speech.stop();
    setErrorBanner('');
    setActiveChatId(chatId);
    setActiveTab('chat');

    if (typeof window !== 'undefined' && window.innerWidth <= 960) {
      setLeftOpen(false);
    }

    const target = chats.find((c) => c.id === chatId);
    if (target?.document && target.document.documentId !== backendDocId && target.document.cacheKey) {
      try {
        await ensureBackendDocActive(target.document, chatId);
      } catch {
        // User can still view past messages and click "Activate on Backend" if file missing
      }
    }
  };

  const handleDeleteChat = (chatId) => {
    speech.stop();
    setChats((prev) => {
      const remaining = prev.filter((c) => c.id !== chatId);
      if (remaining.length === 0) {
        const fresh = createEmptyChat(false);
        setActiveChatId(fresh.id);
        return [fresh];
      }
      if (chatId === activeChatId) {
        setActiveChatId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleRenameChat = (chatId, title) => {
    updateChatById(chatId, { title });
  };

  const handleTogglePinChat = (chatId) => {
    updateChatById(chatId, (chat) => ({ pinned: !chat.pinned }));
  };

  const handleSendMessage = async (question) => {
    if (!activeChat?.document) return;
    setErrorBanner('');
    speech.stop();

    const targetChatId = activeChat.id;
    const isIncognitoMsg = Boolean(
      incognitoTurn || activeChat.incognito || activeChat.document.incognito
    );

    const userMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: question,
      incognito: isIncognitoMsg,
    };

    updateChatById(targetChatId, (chat) => ({
      ...chat,
      title:
        chat.messages.length === 0 &&
        (chat.title === 'New Chat' ||
          chat.title === 'Incognito Chat' ||
          chat.title === chat.document?.fileName)
          ? question.slice(0, 42) + (question.length > 42 ? '...' : '')
          : chat.title,
      messages: [...chat.messages, userMsg],
    }));

    setIsSending(true);
    try {
      const resolvedDocId = await ensureBackendDocActive(activeChat.document, targetChatId);
      const res = await documindApi.sendChat(
        baseUrl,
        {
          documentId: resolvedDocId,
          question,
          language,
          incognito: isIncognitoMsg,
        },
        addLog
      );

      const assistantMsg = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: res.answer,
        speechText: res.speechText,
        incognito: res.incognito,
        historyCount: res.historyCount,
      };

      updateChatById(targetChatId, (chat) => ({
        ...chat,
        document: chat.document
          ? { ...chat.document, historyLength: res.historyCount }
          : chat.document,
        messages: [...chat.messages, assistantMsg],
      }));
    } catch (err) {
      setErrorBanner(err.message);
    } finally {
      setIsSending(false);
    }
  };

  const handleGenerateInsights = async () => {
    if (!activeChat?.document) return;
    setErrorBanner('');
    setIsGeneratingInsights(true);
    speech.stop();

    const targetChatId = activeChat.id;
    try {
      const resolvedDocId = await ensureBackendDocActive(activeChat.document, targetChatId);
      const res = await documindApi.generateInsights(
        baseUrl,
        {
          documentId: resolvedDocId,
          language,
        },
        addLog
      );

      updateChatById(targetChatId, {
        insights: res.insights,
      });
    } catch (err) {
      setErrorBanner(err.message);
    } finally {
      setIsGeneratingInsights(false);
    }
  };

  const healthClass = health ? (health.llmConfigured ? 'online' : 'warn') : 'offline';

  return (
    <div className="workspace-shell">
      <ChatHistorySidebar
        chats={chats}
        activeChatId={activeChat?.id}
        onSelectChat={handleSelectChat}
        onNewChat={handleNewChat}
        onDeleteChat={handleDeleteChat}
        onRenameChat={handleRenameChat}
        onTogglePinChat={handleTogglePinChat}
        onOpenDocuments={() => setRightOpen(true)}
        onOpenInspector={() => setActiveTab('inspector')}
        logsCount={logs.length}
        health={health}
        isOpen={leftOpen}
        onClose={() => setLeftOpen(false)}
      />

      <div className="center-stage">
        <header className="center-topbar">
          <div className="topbar-left">
            {!leftOpen && (
              <button
                type="button"
                className="icon-btn"
                onClick={() => setLeftOpen(true)}
                title="Open chat history"
              >
                <PanelLeftOpen size={17} />
              </button>
            )}

            <div className="active-chat-heading">
              <span className="chat-title-pill">
                {activeChat?.incognito && <Shield size={13} color="#a78bfa" />}
                <span>{activeChat?.title || 'DocuMind'}</span>
              </span>
            </div>

            <div className="segmented-tabs">
              <button
                type="button"
                className={`seg-btn ${activeTab === 'chat' ? 'active' : ''}`}
                onClick={() => setActiveTab('chat')}
              >
                <MessageSquare size={14} />
                Chat
              </button>
              <button
                type="button"
                className={`seg-btn ${activeTab === 'insights' ? 'active' : ''}`}
                onClick={() => setActiveTab('insights')}
              >
                <Sparkles size={14} />
                Insights
              </button>
              <button
                type="button"
                className={`seg-btn ${activeTab === 'inspector' ? 'active' : ''}`}
                onClick={() => setActiveTab('inspector')}
              >
                <Activity size={14} />
                Logs ({logs.length})
              </button>
            </div>
          </div>

          <div className="topbar-right">
            <select
              className="select-pill"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              title="Response language"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.label} value={lang.value}>
                  Lang: {lang.label}
                </option>
              ))}
            </select>

            <div className="url-popover-wrap">
              <button
                type="button"
                className={`status-pill ${healthClass}`}
                onClick={() => setShowUrlEditor((v) => !v)}
                title={healthError || `Connected to ${baseUrl}`}
              >
                <span className="dot" />
                <span>
                  {isCheckingHealth
                    ? 'Connecting...'
                    : health
                      ? `${health.provider}`
                      : 'Offline'}
                </span>
              </button>

              {showUrlEditor && (
                <form className="url-popover" onSubmit={handleApplyUrl}>
                  <div className="url-popover-title">Localhost Backend URL</div>
                  <div className="url-popover-row">
                    <PlugZap size={14} color="#818cf8" />
                    <input
                      type="text"
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      placeholder="http://localhost:5000"
                    />
                    <button type="submit" className="btn btn-primary btn-sm">
                      <RefreshCw size={12} />
                      Save
                    </button>
                  </div>
                </form>
              )}
            </div>

            {!rightOpen && (
              <button
                type="button"
                className="icon-btn"
                onClick={() => setRightOpen(true)}
                title="Open Document Context panel"
              >
                <PanelRightOpen size={17} />
              </button>
            )}
          </div>
        </header>

        {(errorBanner || healthError) && (
          <div className="banner-wrap">
            <div className="error-banner">
              <span>{errorBanner || healthError}</span>
              <button
                type="button"
                className="mini-action"
                onClick={() => {
                  setErrorBanner('');
                  setHealthError('');
                }}
              >
                <X size={14} />
              </button>
            </div>
          </div>
        )}

        {activeTab === 'chat' && (
          <ChatPanel
            activeChat={activeChat}
            messages={activeChat?.messages || []}
            isSending={isSending}
            isSyncingDoc={isSyncingDoc}
            incognitoTurn={incognitoTurn}
            onToggleIncognitoTurn={setIncognitoTurn}
            onSendMessage={handleSendMessage}
            onUploadFile={handleUploadFile}
            onOpenRightPanel={() => setRightOpen(true)}
            speech={speech}
          />
        )}

        {activeTab === 'insights' && (
          <InsightsPanel
            activeDoc={activeChat?.document || null}
            insights={activeChat?.insights || null}
            isLoading={isGeneratingInsights || isSyncingDoc}
            onGenerate={handleGenerateInsights}
            speech={speech}
          />
        )}

        {activeTab === 'inspector' && (
          <ApiInspector logs={logs} onClearLogs={() => setLogs([])} />
        )}
      </div>

      <DocumentRightPanel
        activeChat={activeChat}
        backendDocId={backendDocId}
        savedDocs={savedDocs}
        uploadIncognito={uploadIncognito}
        onToggleUploadIncognito={setUploadIncognito}
        onUploadFile={handleUploadFile}
        onSelectSavedDoc={handleSelectSavedDoc}
        onRemoveSavedDoc={handleRemoveSavedDoc}
        onSyncBackendDoc={(doc) => ensureBackendDocActive(doc, activeChat?.id)}
        onClearActiveDoc={handleClearActiveDoc}
        isUploading={isUploading}
        isClearing={isClearing}
        isSyncingDoc={isSyncingDoc}
        isOpen={rightOpen}
        onClose={() => setRightOpen(false)}
      />
    </div>
  );
}
