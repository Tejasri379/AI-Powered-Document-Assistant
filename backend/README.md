# DocuMind Backend

Node.js + Express backend for **DocuMind (AI-Powered Document Assistant)** using **Gemini** (`@google/genai`), **Multer**, and **pdf-parse**.

## Setup & Run

```bash
npm install
npm run dev   # starts with node --watch on http://localhost:5000
# or
npm start
```

Configure environment variables in `.env` (see `.env.example`):
- `PORT=5000`
- `GEMINI_API_KEY=...`
- `GEMINI_MODEL=gemini-3.5-flash-lite`
- `CORS_ORIGIN=*`
- `MAX_FILE_SIZE_MB=10`
- `MAX_DOC_CHARS=120000`
- `MAX_HISTORY_MESSAGES=16`

## Single-Chat Session Behavior
- Uploading a document creates one active in-memory session (`documentId`, extracted text, and sliding-window `history`).
- Subsequent questions using that `documentId` retain full document context and recent conversation turns.
- Uploading a new document (or calling `DELETE /api/documents/active`) clears the previous chat session.
- Passing `incognito: true` prevents conversation turns from being stored in session history.

## API Endpoints

### 1. `GET /api/health`
Returns server status and Gemini configuration status.

### 2. `POST /api/documents/upload` (`multipart/form-data`)
- **Fields:** `file` (`.pdf` or `.txt`), optional `incognito` (`true`/`false`)
- **Response (`201`):**
  ```json
  {
    "success": true,
    "document": {
      "documentId": "uuid",
      "fileName": "notes.txt",
      "fileType": "txt",
      "pageCount": null,
      "charCount": 473,
      "wordCount": 78,
      "truncated": false,
      "incognito": false,
      "textPreview": "...",
      "createdAt": "2026-12-18T06:30:45.848Z"
    }
  }
  ```

### 3. `POST /api/chat` (`application/json`)
- **Body:**
  ```json
  {
    "documentId": "uuid",
    "question": "What are my action items?",
    "language": "English",
    "incognito": false
  }
  ```
  *(Optional fallback fields: `documentText`, `fileName`, `history`)*
- **Response (`200`):**
  ```json
  {
    "success": true,
    "documentId": "uuid",
    "fileName": "notes.txt",
    "answer": "Markdown response for UI",
    "speechText": "Clean plain text for Web Speech API",
    "incognito": false,
    "historyCount": 2
  }
  ```

### 4. `POST /api/documents/insights` (`application/json`)
- **Body:** `{ "documentId": "uuid", "language": "English" }`
- **Response (`200`):** Returns structured `summary`, `keyPoints`, `rolesAndResponsibilities`, `actionItems`, `deadlines`, and `speechText`.

### 5. `GET /api/documents/active` & `DELETE /api/documents/active`
Inspect or clear the current active single-chat document session.
