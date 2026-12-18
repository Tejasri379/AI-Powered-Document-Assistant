import { useState } from "react";

function ChatBox({
  selectedFile,
  documentReady,
  onAsk,
  messages,
  isAsking,
  isUploading,
}) {
  const [question, setQuestion] = useState("");

  function handleSubmit(event) {
    event.preventDefault();

    if (!documentReady || !question.trim() || isAsking) {
      return;
    }

    onAsk(question.trim());
    setQuestion("");
  }

  return (
    <section className="chat-section" id="chat">
      <div className="section-heading">
        <div>
          <h2>Ask Your Document</h2>
          <p>Ask questions about your uploaded document.</p>
        </div>

        <span className="step-number">02</span>
      </div>

      <div className="chat-window">
        {!selectedFile ? (
          <div className="empty-chat">
            <div className="chat-icon">✦</div>
            <h3>Start a conversation</h3>
            <p>Upload a document first to start asking questions.</p>
          </div>
        ) : isUploading ? (
          <div className="empty-chat">
            <div className="chat-icon">⏳</div>
            <h3>Uploading your document...</h3>
            <p>Please wait while DocuMind processes your file.</p>
          </div>
        ) : !documentReady ? (
          <div className="empty-chat">
            <div className="chat-icon">📄</div>
            <h3>Document upload unsuccessful</h3>
            <p>Please try uploading your document again.</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="empty-chat">
            <div className="chat-icon">✦</div>
            <h3>Your document is ready!</h3>
            <p>Ask a question to get an AI-generated answer.</p>
          </div>
        ) : (
          <div className="chat-messages">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`chat-message ${
                  message.role === "user"
                    ? "user-message"
                    : "assistant-message"
                }`}
              >
                <span className="message-label">
                  {message.role === "user" ? "You" : "DocuMind AI"}
                </span>

                <p>{message.content}</p>
              </div>
            ))}

            {isAsking && (
              <div className="chat-message assistant-message">
                <span className="message-label">DocuMind AI</span>
                <p>Thinking... Please wait.</p>
              </div>
            )}
          </div>
        )}
      </div>

      <form className="question-form" onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Ask something about your document..."
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          disabled={!documentReady || isAsking}
        />

        <button
          type="submit"
          disabled={!documentReady || !question.trim() || isAsking}
        >
          {isAsking ? "Thinking..." : "Send"}
        </button>
      </form>

      <p className="chat-note">
        {documentReady
          ? "Ask questions and get answers powered by Gemini AI."
          : "Upload a document successfully to start chatting."}
      </p>
    </section>
  );
}

export default ChatBox;