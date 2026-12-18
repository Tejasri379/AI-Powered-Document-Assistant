# DocuMind — AI-Powered Document Assistant

DocuMind is an AI-powered document assistant that lets users upload **PDF** or **TXT** files and ask questions about their contents using **text or voice**. Answers are grounded in the uploaded document, returned as text, and spoken aloud—with all LLM calls routed securely through the backend.

## Architecture

```text
Frontend (React + Vite)
  ├── Upload PDF / TXT
  ├── Capture text or voice questions (Web Speech API)
  └── Display answer & read aloud (Text-to-Speech)
        ↓
Backend (Node.js + Express)
  ├── Validate file & extract readable text
  ├── Keep API keys hidden on the server
  └── Call LLM Provider (Gemini / Grok / Groq / OpenAI)
        ↓
Response returned to Frontend
```

## Core Features

- **Document Upload & Text Extraction:** Upload PDF or TXT files and extract readable text on the backend.
- **Ask via Text or Voice:** Submit questions by typing or speaking.
- **Grounded AI Answers:** Sends document context + user prompt to the configured LLM provider so answers stay anchored to the uploaded file.
- **Text + Speech Output:** Displays responses in the UI and reads them aloud.
- **Multi-Provider LLM Support:** Backend supports Gemini, Grok, Groq, and OpenAI.
- **Backend Security:** All LLM API requests go exclusively through the Node.js + Express backend; API keys are not exposed in frontend code.

## Example Use Cases

| Document Type | What You Can Ask |
| --- | --- |
| **Resume (PDF/TXT)** | Likely interview questions based on skills, projects, and experience |
| **Job Description (TXT)** | Expected interview questions, key skills, and preparation topics |
| **WhatsApp Group Chat Export** | Name mentions, messages needing replies, assigned tasks, and suggested replies |
| **Google Meet Notes / Summary** | Meeting overview, decisions made, action items, and deadlines |

## Tech Stack

- **Frontend:** React, Vite, Web Speech API (Speech-to-Text & Text-to-Speech)
- **Backend:** Node.js, Express, Multer, PDF parsing & TXT file reading
- **AI / LLMs:** Gemini, Grok, Groq, OpenAI (server-side only)

## Project Structure

```text
AI-Powered-Document-Assistant/
├── backend/    # Express API, file parsing, and multi-provider LLM integration
├── frontend/   # React + Vite client UI
└── README.md   # Project overview & quick links
```

## Setup & Documentation

Each folder has its own detailed setup, environment variables (`.env`), and run instructions:

1. **Clone the repository**
   ```bash
   git clone [https://github.com/Tejasri379/AI-Powered-Document-Assistant.git](https://github.com/Tejasri379/AI-Powered-Document-Assistant.git)
   cd AI-Powered-Document-Assistant
   ```
2. **Backend setup:** Follow [`backend/README.md`](./backend/README.md) to install dependencies, configure your LLM API keys, and start the server.
3. **Frontend setup:** Follow [`frontend/README.md`](./frontend/README.md) to install dependencies and start the Vite dev server.

> **Security Note:** Never commit `.env` files or API keys to GitHub. Keep all LLM credentials strictly inside the backend environment.
