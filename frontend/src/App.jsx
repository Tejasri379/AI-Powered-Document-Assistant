
import { useEffect, useState } from "react";

import FileUpload from "./FileUpload";
import ChatBox from "./ChatBox";
import "./App.css";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

function App() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [documentId, setDocumentId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState("");

  const [isUploading, setIsUploading] = useState(false);
  const [isAsking, setIsAsking] = useState(false);

  // Bonus features
  const [language, setLanguage] = useState("English");
  const [incognito, setIncognito] = useState(false);
  const [insights, setInsights] = useState(null);
  const [isLoadingInsights, setIsLoadingInsights] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [chatHistory, setChatHistory] = useState([]);

  // Voice assistant
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [speechText, setSpeechText] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("documind-history");
      if (saved) setChatHistory(JSON.parse(saved));
    } catch (error) {
      console.error("History loading error:", error);
    }
  }, []);

  useEffect(() => {
    if (!incognito) {
      localStorage.setItem(
        "documind-history",
        JSON.stringify(chatHistory)
      );
    }
  }, [chatHistory, incognito]);

  // Upload document
  async function handleFileSelect(file) {
    if (!file) {
      try {
        if (documentId) {
          await fetch(`${API_BASE_URL}/api/documents/active`, {
            method: "DELETE",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ documentId }),
          });
        }
      } catch (error) {
        console.error("Document removal error:", error);
      }

      setSelectedFile(null);
      setDocumentId(null);
      setMessages([]);
      setInsights(null);
      setSpeechText("");
      setStatus("Document removed.");
      return;
    }

    setSelectedFile(file);
    setDocumentId(null);
    setMessages([]);
    setInsights(null);
    setSpeechText("");
    setIsUploading(true);
    setStatus("Uploading your document...");

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("incognito", String(incognito));

      const response = await fetch(
        `${API_BASE_URL}/api/documents/upload`,
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Upload failed.");
      }

      setDocumentId(data.document.documentId);

      setStatus(
        `Successfully uploaded ${data.document.fileName}.`
      );
    } catch (error) {
      console.error("Upload error:", error);
      setDocumentId(null);
      setStatus(`Upload failed: ${error.message}`);
    } finally {
      setIsUploading(false);
    }
  }

  // Ask document questions
  async function handleAsk(question) {
    if (!documentId) {
      setStatus("Please upload a document first.");
      return;
    }

    setMessages((previous) => [
      ...previous,
      { role: "user", content: question },
    ]);

    setIsAsking(true);
    setStatus("DocuMind AI is analyzing your document...");

    try {
      const response = await fetch(`${API_BASE_URL}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          documentId,
          question,
          language,
          incognito,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not generate answer.");
      }

      const answer = data.answer;

      setMessages((previous) => [
        ...previous,
        { role: "assistant", content: answer },
      ]);

      setSpeechText(data.speechText || answer);
      setStatus("Answer generated successfully!");

      if (!incognito) {
        setChatHistory((previous) => [
          ...previous,
          {
            id: Date.now(),
            fileName: selectedFile?.name || "Document",
            question,
            answer,
            date: new Date().toLocaleString(),
          },
        ]);
      }
    } catch (error) {
      console.error("Chat error:", error);

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: `Sorry, something went wrong: ${error.message}`,
        },
      ]);

      setStatus("Unable to get an answer. Please try again.");
    } finally {
      setIsAsking(false);
    }
  }

  // Generate document insights
  async function handleInsights() {
    if (!documentId) {
      setStatus("Upload a document first.");
      return;
    }

    setIsLoadingInsights(true);
    setStatus("Generating document insights...");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/documents/insights`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            documentId,
            language,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Insights generation failed.");
      }

      setInsights(data.insights);
      setStatus("Document insights generated successfully!");
    } catch (error) {
      console.error("Insights error:", error);
      setStatus(`Insights failed: ${error.message}`);
    } finally {
      setIsLoadingInsights(false);
    }
  }

  // Voice assistant
  function speakAnswer() {
    if (!speechText || !("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(speechText);

    utterance.lang =
      language === "Hindi"
        ? "hi-IN"
        : language === "Telugu"
        ? "te-IN"
        : "en-US";

    utterance.onstart = () => {
      setIsSpeaking(true);
      setIsPaused(false);
    };

    utterance.onend = () => {
      setIsSpeaking(false);
      setIsPaused(false);
    };

    utterance.onerror = () => {
      setIsSpeaking(false);
      setIsPaused(false);
    };

    window.speechSynthesis.speak(utterance);
  }

  function pauseSpeech() {
    window.speechSynthesis.pause();
    setIsPaused(true);
  }

  function resumeSpeech() {
    window.speechSynthesis.resume();
    setIsPaused(false);
  }

  function stopSpeech() {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setIsPaused(false);
  }

  // Incognito
  function toggleIncognito() {
    stopSpeech();
    setIncognito((previous) => !previous);
    setMessages([]);

    setStatus(
      !incognito
        ? "Incognito mode enabled. New conversations won't be saved."
        : "Incognito mode disabled."
    );
  }

  // Restore chat
  function restoreHistory(item) {
    setMessages([
      { role: "user", content: item.question },
      { role: "assistant", content: item.answer },
    ]);

    setSpeechText(item.answer);
    setShowHistory(false);
    setStatus(`Previous conversation loaded: ${item.fileName}`);
  }

  function clearHistory() {
    setChatHistory([]);
    localStorage.removeItem("documind-history");
    setStatus("Chat history cleared.");
  }

  function startNewChat() {
    setMessages([]);
    setSpeechText("");
    setShowHistory(false);
    setStatus("New conversation started.");
  }

  return (
    <div className="dashboard-layout">

      {/* LEFT SIDEBAR */}
      <aside className="sidebar">

        <div className="sidebar-brand">
          <div className="sidebar-logo">D</div>

          <div>
            <h2>DocuMind</h2>
            <p>AI Document Assistant</p>
          </div>
        </div>

        <button
          className="new-chat-button"
          onClick={startNewChat}
        >
          <span>＋</span> New chat
        </button>

        <div className="sidebar-group">
          <p className="sidebar-label">WORKSPACE</p>

          <a href="#upload">⌕ Search documents</a>
          <a href="#upload">▤ Document library</a>
          <a href="#insights">✧ AI insights</a>

          <button
            className="sidebar-link"
            onClick={() => setShowHistory(!showHistory)}
          >
            ▤ Chat history
          </button>

          <button
            className="sidebar-link"
            onClick={startNewChat}
          >
            ＋ New chat
          </button>
        </div>

        <div className="sidebar-group">
          <p className="sidebar-label">AI TOOLS</p>

          <button
            className="sidebar-link"
            onClick={handleInsights}
            disabled={!documentId || isLoadingInsights}
          >
            ✧ Summarize document
          </button>

          <a href="#chat">◇ Ask AI</a>
          <a href="#chat">⌁ Generate answers</a>
          <a href="#voice">♫ Voice assistant</a>
        </div>

        <div className="sidebar-profile">
          <div className="profile-avatar">D</div>
          <div>
            <strong>DocuMind User</strong>
            <p>AI Workspace</p>
          </div>
        </div>

      </aside>

      {/* MAIN WORKSPACE */}
      <div className="workspace">

        <header className="workspace-topbar">
          <div>
            <span className="header-status-dot"></span>
            Intelligent Document Assistant
          </div>

          <span className="topbar-caption">
            DocuMind | AI-Powered Document Assistant
          </span>
        </header>

        <main className="workspace-content">

          {/* WELCOME */}
          <section className="welcome-section">
            <span className="welcome-tag">
              ✦ YOUR AI DOCUMENT WORKSPACE
            </span>

            <h1>Your documents, understood.</h1>

            <p>
              Upload, explore, summarize and ask anything
              about your documents with AI.
            </p>
          </section>

          {/* DASHBOARD CONTROLS */}
          <div className="dashboard-controls">

            <div className="language-control">
              <label htmlFor="language">Language</label>

              <select
                id="language"
                value={language}
                onChange={(event) =>
                  setLanguage(event.target.value)
                }
              >
                <option value="English">English</option>
                <option value="Hindi">Hindi</option>
                <option value="Telugu">Telugu</option>
              </select>
            </div>

            <button
              className={`incognito-button ${
                incognito ? "incognito-active" : ""
              }`}
              onClick={toggleIncognito}
            >
              {incognito ? "Incognito ON" : "Incognito OFF"}
            </button>

            <button
              className="history-button"
              onClick={() => setShowHistory(!showHistory)}
            >
              Chat History ({chatHistory.length})
            </button>

          </div>

          {/* HISTORY */}
          {showHistory && (
            <section className="history-panel">
              <div className="history-heading">
                <h2>Previous Conversations</h2>

                <button onClick={clearHistory}>
                  Clear History
                </button>
              </div>

              {chatHistory.length === 0 ? (
                <p>No previous conversations available.</p>
              ) : (
                chatHistory.map((item) => (
                  <button
                    className="history-item"
                    key={item.id}
                    onClick={() => restoreHistory(item)}
                  >
                    <strong>{item.fileName}</strong>
                    <span>{item.question}</span>
                    <small>{item.date}</small>
                  </button>
                ))
              )}
            </section>
          )}

          {/* UPLOAD AND CHAT */}
          <section className="content-grid">

            <div id="upload">
              <FileUpload
                selectedFile={selectedFile}
                onFileSelect={handleFileSelect}
                isUploading={isUploading}
              />
            </div>

            <div id="chat">
              <ChatBox
                selectedFile={selectedFile}
                documentReady={Boolean(documentId)}
                onAsk={handleAsk}
                messages={messages}
                isAsking={isAsking}
                isUploading={isUploading}
              />
            </div>

          </section>

          {/* DOCUMENT INTELLIGENCE */}
          <section className="insights-section" id="insights">

            <div className="insights-heading">
              <div>
                <h2>✧ Document Intelligence</h2>
                <p>
                  Discover important information from your document.
                </p>
              </div>

              <button
                onClick={handleInsights}
                disabled={!documentId || isLoadingInsights}
              >
                {isLoadingInsights
                  ? "Analyzing..."
                  : "Generate Insights"}
              </button>
            </div>

            {insights && (
              <div className="insights-content">
                {typeof insights === "object" && insights !== null ? (
                  Object.entries(insights).map(([key, value]) => (
                    <div className="insight-card" key={key}>
                      <h3>
                        {key.replace(/([A-Z])/g, " $1")}
                      </h3>

                      <p>
                        {typeof value === "string"
                          ? value
                          : JSON.stringify(value, null, 2)}
                      </p>
                    </div>
                  ))
                ) : (
                  <p>{String(insights)}</p>
                )}
              </div>
            )}

          </section>

          {/* VOICE ASSISTANT */}
          <section className="voice-section" id="voice">

            <div>
              <h3>♫ Voice Assistant</h3>
              <p>
                Listen to your latest AI-generated answer.
              </p>
            </div>

            <div className="voice-buttons">

              <button
                onClick={speakAnswer}
                disabled={!speechText}
              >
                ▶ Play
              </button>

              <button
                onClick={pauseSpeech}
                disabled={!isSpeaking || isPaused}
              >
                Pause
              </button>

              <button
                onClick={resumeSpeech}
                disabled={!isPaused}
              >
                Resume
              </button>

              <button
                onClick={stopSpeech}
                disabled={!isSpeaking && !isPaused}
              >
                Stop
              </button>

            </div>
          </section>

          {/* STATUS */}
          {status && (
            <div className="status-message" role="status">
              {status}
            </div>
          )}

          <footer className="workspace-footer">
            DocuMind © 2026 | AI-Powered Document Assistant
          </footer>

        </main>
      </div>
    </div>
  );
}

export default App;
