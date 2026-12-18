
import { useState } from "react";

function ChatBox({ selectedFile, onAsk }) {

  const [question, setQuestion] = useState("");

  function handleSubmit(event) {
    event.preventDefault();

    if (!selectedFile) {
      alert("Please upload a document first.");
      return;
    }

    if (!question.trim()) {
      return;
    }

    onAsk(question);

    setQuestion("");
  }

  return (
    <section className="chat-section">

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

            <p>
              Upload a document first to start asking questions.
            </p>
          </div>

        ) : (

          <div className="empty-chat">
            <div className="chat-icon">✦</div>

            <h3>Your document is selected!</h3>

            <p>
              Enter your question below to get started.
            </p>
          </div>

        )}

      </div>

      <form
        className="question-form"
        onSubmit={handleSubmit}
      >

        <input
          type="text"
          placeholder="Ask something about your document..."
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          disabled={!selectedFile}
        />

        <button
          type="submit"
          disabled={!selectedFile || !question.trim()}
        >
          Send
        </button>

      </form>

      <p className="chat-note">
        Ask questions and get answers based on your document.
      </p>

    </section>
  );
}

export default ChatBox;
