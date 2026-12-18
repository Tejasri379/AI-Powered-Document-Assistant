# DocuMind Frontend

React + Vite frontend compatible with the **DocuMind Backend** (`../backend`) for local testing.

## Run Locally

1. Start the backend first (from `../backend`):
   ```bash
   npm run dev
   ```
   Backend runs at `http://localhost:5000`.

2. Start the frontend (from `frontend/`):
   ```bash
   npm install
   npm run dev
   ```
   Frontend runs at `http://localhost:5173` and connects to `VITE_API_BASE_URL` (default `http://localhost:5000`).

## Features Supported
- **Health & Provider Check** (`GET /api/health`) with editable backend URL
- **PDF / TXT Upload & Active Session Sync** (`POST /api/documents/upload`, `GET /api/documents/active`, `DELETE /api/documents/active`)
- **Single-Chat Q&A + Context Memory** (`POST /api/chat`) with language selector, incognito mode, voice input, and Web Speech API text-to-speech (`speechText`)
- **Structured Insights** (`POST /api/documents/insights`)
- **Live API Inspector** tab showing HTTP status, latency, and raw JSON responses
