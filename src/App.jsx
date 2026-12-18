
import { useState } from "react";

import Header from "./Header";
import FileUpload from "./FileUpload";
import ChatBox from "./ChatBox";

import "./App.css";

function App() {

  const [selectedFile, setSelectedFile] = useState(null);
  const [status, setStatus] = useState("");

  function handleFileSelect(file) {
    setSelectedFile(file);
    setStatus("");
  }

  function handleAsk(question) {
    setStatus(
      `Question received: "${question}". Connect the backend to generate an AI answer.`
    );
  }

  return (

    <div className="app">

      <Header />

      <main className="main-container">

        <div className="welcome-section">

          <h1>Welcome to DocuMind</h1>

          <p>
            Upload your documents, ask questions,
            and understand your content easily.
          </p>

        </div>

        <div className="content-grid">

          <FileUpload
            selectedFile={selectedFile}
            onFileSelect={handleFileSelect}
          />

          <ChatBox
            selectedFile={selectedFile}
            onAsk={handleAsk}
          />

        </div>

        {status && (

          <div className="status-message">
            {status}
          </div>

        )}

      </main>

      <footer className="footer">
        DocuMind | AI-Powered Document Assistant
      </footer>

    </div>

  );
}

export default App;
