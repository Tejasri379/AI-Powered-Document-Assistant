import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  ArrowUp,
  Check,
  Copy,
  FileText,
  Mic,
  MicOff,
  Pause,
  Play,
  Plus,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { HighlightedSpeechView } from './HighlightedSpeechView';

const STARTER_PROMPTS = [
  'Summarize this document',
  'Extract action items & deadlines',
  'Explain in simple Hinglish',
  'List key roles & responsibilities',
];

const PLAYBACK_RATES = [0.9, 1, 1.25, 1.5];

export function ChatPanel({
  activeChat,
  messages,
  isSending,
  isSyncingDoc,
  incognitoTurn,
  onToggleIncognitoTurn,
  onSendMessage,
  onUploadFile,
  onOpenRightPanel,
  speech,
}) {
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const recognitionRef = useRef(null);
  const fileInputRef = useRef(null);
  const bottomRef = useRef(null);

  const activeDoc = activeChat?.document || null;
  const isEmpty = messages.length === 0;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isSending]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const toggleVoiceInput = () => {
    if (!speechSupported) return;
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  const handleCopy = async (id, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Ignore
    }
  };

  const handleSubmit = (e) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || !activeDoc || isSending || isSyncingDoc) return;
    setInput('');
    onSendMessage(trimmed);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const renderComposer = () => (
    <div className="composer-shell">
      <form className="composer-pill" onSubmit={handleSubmit}>
        <button
          type="button"
          className="composer-plus-btn"
          onClick={() => fileInputRef.current?.click()}
          title="Upload PDF or TXT document"
        >
          <Plus size={18} />
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.txt,application/pdf,text/plain"
          style={{ display: 'none' }}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onUploadFile(file);
            e.target.value = '';
          }}
        />

        <textarea
          rows={1}
          placeholder={
            activeDoc
              ? `Ask about ${activeDoc.fileName}...`
              : 'Upload a PDF or TXT via + to start...'
          }
          value={input}
          disabled={!activeDoc || isSending || isSyncingDoc}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
        />

        <div className="composer-right-controls">
          <button
            type="button"
            className={`pill-ghost-btn ${incognitoTurn ? 'on' : ''}`}
            disabled={Boolean(activeDoc?.incognito || activeChat?.incognito)}
            onClick={() => onToggleIncognitoTurn(!incognitoTurn)}
            title="Toggle incognito turn (skip server history)"
          >
            <Shield size={13} />
            <span>Incognito</span>
          </button>

          {speechSupported && (
            <button
              type="button"
              className={`icon-circle-btn ${isListening ? 'listening' : ''}`}
              disabled={!activeDoc || isSending || isSyncingDoc}
              onClick={toggleVoiceInput}
              title="Voice input"
            >
              {isListening ? <MicOff size={16} /> : <Mic size={16} />}
            </button>
          )}

          <button
            type="submit"
            className="send-circle-btn"
            disabled={!activeDoc || isSending || isSyncingDoc || !input.trim()}
            title="Send"
          >
            <ArrowUp size={16} />
          </button>
        </div>
      </form>

      <div className="composer-substrip">
        <button type="button" className="context-doc-link" onClick={onOpenRightPanel}>
          <FileText size={12} />
          <span>
            {activeDoc
              ? `Active doc: ${activeDoc.fileName}`
              : 'No document attached · Click to select'}
          </span>
        </button>
        <span>
          {activeChat?.incognito ? 'Incognito session' : 'Single-chat document memory'}
        </span>
      </div>
    </div>
  );

  return (
    <div className="chat-container">
      <div className={`messages-scroll ${isEmpty ? 'is-empty' : ''}`}>
        <div className="messages-inner">
          {isEmpty ? (
            <div className="hero-empty">
              <h2>
                {activeDoc ? `What's on the agenda today?` : `Upload a document to begin`}
              </h2>
              <p>
                {activeDoc
                  ? `Chatting with ${activeDoc.fileName}. Ask a question or try a prompt below.`
                  : `Click + inside the bar below or select a saved file from the right panel.`}
              </p>

              {renderComposer()}

              {activeDoc && (
                <div className="prompt-chips-row" style={{ marginTop: 18 }}>
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      className="prompt-chip"
                      disabled={isSending || isSyncingDoc}
                      onClick={() => onSendMessage(prompt)}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <>
              {messages.map((msg) => {
                const isSpeaking = speech.speakingId === msg.id;
                const spokenText = msg.speechText || msg.content;

                return (
                  <div key={msg.id} className={`msg-row ${msg.role}`}>
                    {msg.role === 'assistant' && (
                      <div className="avatar-bot">
                        <Sparkles size={13} />
                      </div>
                    )}

                    <div className={`msg-content ${msg.role}`}>
                      <div className={`bubble ${isSpeaking ? 'speaking-active' : ''}`}>
                        {msg.role === 'assistant' ? (
                          isSpeaking ? (
                            <HighlightedSpeechView
                              text={spokenText}
                              activeCharIndex={speech.activeCharIndex}
                            />
                          ) : (
                            <ReactMarkdown>{msg.content}</ReactMarkdown>
                          )
                        ) : (
                          msg.content
                        )}
                      </div>

                      <div className="msg-toolbar">
                        {msg.incognito && (
                          <span className="badge info">
                            <Shield size={10} /> Incognito
                          </span>
                        )}
                        {typeof msg.historyCount === 'number' && (
                          <span className="meta-chip">Turns: {msg.historyCount}</span>
                        )}

                        {msg.role === 'assistant' && (
                          <div className="toolbar-actions">
                            {ttsSupported && spokenText && (
                              <>
                                <button
                                  type="button"
                                  className={`tool-pill ${isSpeaking ? 'active' : ''}`}
                                  onClick={() =>
                                    isSpeaking
                                      ? speech.stop()
                                      : speech.speak(msg.id, spokenText)
                                  }
                                >
                                  {isSpeaking ? <VolumeX size={13} /> : <Volume2 size={13} />}
                                  {isSpeaking ? 'Stop' : 'Speak'}
                                </button>

                                {isSpeaking && (
                                  <>
                                    <button
                                      type="button"
                                      className="tool-pill"
                                      onClick={speech.togglePause}
                                    >
                                      {speech.isPaused ? <Play size={12} /> : <Pause size={12} />}
                                      {speech.isPaused ? 'Resume' : 'Pause'}
                                    </button>

                                    <div className="rate-pills">
                                      {PLAYBACK_RATES.map((r) => (
                                        <button
                                          key={r}
                                          type="button"
                                          className={`rate-pill ${speech.rate === r ? 'active' : ''}`}
                                          onClick={() => speech.changeRate(r)}
                                        >
                                          {r}x
                                        </button>
                                      ))}
                                    </div>
                                  </>
                                )}
                              </>
                            )}

                            <button
                              type="button"
                              className="tool-pill"
                              onClick={() => handleCopy(msg.id, msg.content)}
                            >
                              {copiedId === msg.id ? <Check size={13} /> : <Copy size={13} />}
                              {copiedId === msg.id ? 'Copied' : 'Copy'}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {(isSending || isSyncingDoc) && (
                <div className="msg-row assistant">
                  <div className="avatar-bot pulse">
                    <Sparkles size={13} />
                  </div>
                  <div className="msg-content assistant">
                    <div className="bubble thinking-bubble">
                      {isSyncingDoc ? 'Activating document on backend...' : 'Thinking...'}
                    </div>
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </>
          )}
        </div>
      </div>

      {!isEmpty && <div className="composer-dock">{renderComposer()}</div>}
    </div>
  );
}
