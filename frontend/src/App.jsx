import { useState } from "react";

import Header from "./Header";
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

  // Upload document to backend
  async function handleFileSelect(file) {
    if (!file) {
      if (documentId) {
        try {
          await fetch(`${API_BASE_URL}/api/documents/active`, {
            method: "DELETE",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ documentId }),
          });
        } catch (error) {
          console.error("Could not clear document session:", error);
        }
      }

      setSelectedFile(null);
      setDocumentId(null);
      setMessages([]);
      setStatus("Document removed.");
      return;
    }

    setSelectedFile(file);
    setDocumentId(null);
    setMessages([]);
    setIsUploading(true);
    setStatus("Uploading your document...");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(
        `${API_BASE_URL}/api/documents/upload`,
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Document upload failed.");
      }

      setDocumentId(data.document.documentId);

      setStatus(
        `Successfully uploaded ${data.document.fileName}. You can now ask questions!`
      );
    } catch (error) {
      console.error("Upload error:", error);
      setDocumentId(null);
      setStatus(`Upload failed: ${error.message}`);
    } finally {
      setIsUploading(false);
    }
  }

  // Send question to Gemini backend
  async function handleAsk(question) {
    if (!documentId) {
      setStatus("Please upload your document successfully first.");
      return;
    }

    setMessages((previous) => [
      ...previous,
      { role: "user", content: question },
    ]);

    setIsAsking(true);
    setStatus("Gemini is analyzing your document...");

    try {
      const response = await fetch(`${API_BASE_URL}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          documentId,
          question,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not generate an answer.");
      }

      setMessages((previous) => [
        ...previous,
        { role: "assistant", content: data.answer },
      ]);

      setStatus("Answer generated successfully!");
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
            isUploading={isUploading}
          />

          <ChatBox
            selectedFile={selectedFile}
            documentReady={Boolean(documentId)}
            onAsk={handleAsk}
            messages={messages}
            isAsking={isAsking}
            isUploading={isUploading}
          />
        </div>

        {status && (
          <div className="status-message" role="status">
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