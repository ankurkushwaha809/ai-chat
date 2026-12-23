# SmartChat

> **Quick Start:** Ready to run SmartChat locally? See **[SETUP.md](./SETUP.md)** for the complete step-by-step setup guide (Docker Compose or Node.js).

**SmartChat** is a production-ready, multi-agent AI workspace built with **React**, **Node.js microservices**, **LangGraph**, **MongoDB**, **Redis**, and **Qdrant**. It gives users a single interface to **chat, search the live web, write and preview code, analyze PDFs (Hybrid RAG + ATS scoring), and generate web-researched PowerPoint presentations**.

---

## Table of Contents

- [System Architecture & Request Flow](#system-architecture--request-flow)
- [Multi-Agent Workflow (LangGraph)](#multi-agent-workflow-langgraph)
- [How Every Integration Works](#how-every-integration-works)
- [Quick Start](#quick-start)
- [Environment Variables Reference](#environment-variables-reference)
- [API Reference](#api-reference)
- [Project Structure](#project-structure)
- [Security & Reliability](#security--reliability)

---

## System Architecture & Request Flow

```text
  ┌─────────────────────────────────────────────────────────────────────┐
  │                User Browser (React + Vite + Redux)                  │
  │                       http://localhost:5173                         │
  └──────────────────────────────────┬──────────────────────────────────┘
                                     │ HTTP / Multipart / SSE Streaming
                                     ▼
  ┌─────────────────────────────────────────────────────────────────────┐
  │           API Gateway (Express + Helmet + Rate Limit)               │
  │                       http://localhost:8000                         │
  │  • Validates `session` cookie against Redis (`session:<id>`)        │
  │  • Injects `x-user-id`, `x-user-email`, `x-user-avatar`, `x-request-id`
  └───────────────┬──────────────────┬──────────────────┬───────────────┘
                  │ /api/auth/*      │ /api/chat/*      │ /api/agent/*
                  ▼                  ▼                  ▼
       ┌──────────────────┐ ┌──────────────────┐ ┌──────────────────┐
       │   Auth Service   │ │   Chat Service   │ │  Agent Service   │
       │   Port :8001     │ │   Port :8002     │ │   Port :8003     │
       │ Firebase + Email │ │ Conversations &  │ │ LangGraph Router │
       │ OTP + Nodemailer │ │ Messages (CRUD)  │ │  + 6 AI Agents   │
       └────┬───────┬─────┘ └────────┬─────────┘ └────┬───────┬─────┘
            │       │                │                │       │
            ▼       ▼                ▼                ▼       ▼
      ┌──────────┐ ┌────────┐  ┌──────────┐    ┌──────────┐ ┌───────────┐
      │  Gmail   │ │ Redis  │  │ MongoDB  │    │  Qdrant  │ │ AI & Web  │
      │   SMTP   │ │Sessions│  │  Users,  │    │ Vector DB│ │Groq,Gemini│
      │(OTP Mail)│ │& Limits│  │OTPs,Chats│    │ (PDF RAG)│ │DeepSeek,  │
      └──────────┘ └────────┘  └──────────┘    └──────────┘ │Tavily API │
                                                            └───────────┘
```

### End-to-End Request Lifecycle

1. **Client (`frontend/`)**: Sends requests with `withCredentials: true` to the API Gateway (`VITE_SERVER_URL`).
2. **API Gateway (`backend/gateway/`)**:
   - Applies `helmet`, CORS (`http://localhost:5173`), Pino HTTP logging (`x-request-id`), and Redis-backed rate limiters.
   - For protected routes (`/api/me`, `/api/chat/*`, `/api/agent/*`), the `protect` middleware reads the `session` cookie and looks up `session:<sessionId>` in **Redis**.
   - Proxies requests using `parseReqBody: false` (so file uploads and SSE streams pass through unbuffered) and injects `x-user-id`, `x-user-email`, `x-user-avatar`, and `x-request-id`.
3. **Microservices (`backend/services/`)**:
   - **Auth (`8001`)**: Handles Firebase token verification, email/password auth, SHA-256 OTP generation/verification, and Redis session creation/invalidation.
   - **Chat (`8002`)**: Persists conversations and messages in MongoDB with per-user ownership checks.
   - **Agent (`8003`)**: Runs the LangGraph multi-agent workflow, streams tokens back via SSE (`/api/agent/chat/stream`), and persists final messages to the Chat service.

---

## Multi-Agent Workflow (LangGraph)

The **Agent Service** uses a LangGraph `StateGraph` (`backend/services/agent/graph/supervisor.graph.js`) with a **Router Node** that inspects the selected mode (`Auto`, `Chat`, `Coding`, `Search`, `PDF`, `PPT`), user intent, and any attached file:

```text
                                ┌───────────────┐
                                │     Start     │
                                └───────┬───────┘
                                        │
                                        ▼
                        ┌───────────────────────────────┐
                        │         Router Agent          │
                        │ (Intent + Mode + File Check)  │
                        └───────────────┬───────────────┘
          ┌──────────────┬──────────────┼──────────────┬──────────────┬──────────────┐
          │              │              │              │              │              │
          ▼              ▼              ▼              ▼              ▼              ▼
  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
  │  Chat Agent  │◄┤ Search Agent │ │ Coding Agent │ │  PDF Agent   │ │  PPT Agent   │ │ Vision Agent │
  │ Groq/DeepSeek│ │  Tavily Web  │ │ DeepSeek+Groq│ │ RAG + PDFKit │ │ Web+PptxGenJS│ │    Gemini    │
  └──────┬───────┘ └──────────────┘ └──────┬───────┘ └──────┬───────┘ └──────┬───────┘ └──────┬───────┘
         │                                 │                │                │                │
         └─────────────────────────────────┴────────────────┴────────────────┴────────────────┘
                                                            │
                                                            ▼
                                                    ┌───────────────┐
                                                    │      END      │
                                                    └───────────────┘
```

| Agent / Node | Model / Engine | Responsibility |
|---|---|---|
| **Router (`router.node.js`)** | Groq (`openai/gpt-oss-120b`) | Classifies intent or honors explicit UI mode pills (`Chat`, `Coding`, `Search`, `PDF`, `PPT`) and file attachments. |
| **Chat / Reasoning** | Groq (`openai/gpt-oss-120b`) / DeepSeek (`deepseek-reasoner`) | General Q&A, structured Markdown answers, and synthesis of Search Agent results. |
| **Search** | Tavily API → Chat Agent | Fetches live web results, then hands context to the Chat Agent to summarize with citations. |
| **Coding** | DeepSeek (`deepseek-chat`) → fallback to Groq on `401`/`402` | Generates runnable HTML/CSS/JS apps or debugs code, rendered in the frontend **Code + Live Preview** Artifact Panel. |
| **PDF** | Qdrant + BM25 + Groq + PDFKit | Answers questions over uploaded PDFs (hybrid RAG with BM25 fallback + ATS resume scoring) or generates downloadable PDFs. |
| **PPT** | Tavily + Groq + PptxGenJS | Researches a topic on the live web and builds a downloadable `.pptx` presentation. |
| **Vision** | Google Gemini (`gemini-3.5-flash-lite`) | Analyzes uploaded or pasted (`Ctrl+V`) images and screenshots. |

---

## How Every Integration Works

### 1. Databases & Vector Store
- **MongoDB (`mongo:7`)**: Three isolated databases (`cortex-auth`, `cortex-chat`, `cortex-agent`) connected via `MONGODB_URL`. Stores users, hashed OTPs (with TTL expiry), conversations, messages, and LLM usage logs.
- **Redis (`redis`)**: Shared via `backend/shared/redis/redis.js` using `REDIS_URL`. Used for:
  - User session storage (`session:<sessionId>`) checked by the API Gateway.
  - Distributed rate limiting (`rate-limit-redis`) on the Gateway and Agent routes.
- **Qdrant (`qdrant/qdrant`, optional)**: Connected via `QDRANT_URL` (and optional `QDRANT_API_KEY` for Qdrant Cloud). Stores dense vector embeddings (generated with Google Gemini) for PDF RAG, combined with local **BM25** keyword scoring for hybrid retrieval. If `QDRANT_URL` is not configured, PDF RAG automatically falls back to BM25 retrieval.

### 2. Authentication & Email (Firebase + Brevo/Resend/Nodemailer)
- **Google / GitHub Sign-In (Firebase)**:
  - **Frontend** (`frontend/firebase.js`) uses `VITE_FIREBASE_KEY` to sign in with Firebase Auth and sends the ID token to `POST /api/auth/login`.
  - **Backend** (`backend/services/auth/config/firebase.js`) verifies the token using `serviceAccount.json` (checked in `./serviceAccount.json`, `/etc/secrets/serviceAccount.json`, and `../../serviceAccount.json`). Links Google sign-ins to existing email accounts automatically. If `serviceAccount.json` is missing, `/login` returns `503` while email/password auth continues to work.
- **Email / Password & OTP (`Brevo` / `Resend` / `Nodemailer`)**:
  - Uses `BREVO_API_KEY` or `RESEND_API_KEY` (HTTPS port `443`, ideal for cloud hosts like Render Free tier that block outbound SMTP), or falls back to `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` (or custom `SMTP_HOST` / `SMTP_PORT`).
  - Sends 6-digit SHA-256–hashed OTPs (10-minute TTL) for signup verification and password resets, plus login alert and welcome emails.

### 3. AI & Web Search Providers
- **Groq (`GROQ_API_KEY`)**: Primary fast model (`openai/gpt-oss-120b`) for routing, chat, search synthesis, PDF RAG, and coding/reasoning fallback.
- **Google Gemini (`GOOGLE_API_KEY`)**: Powers image understanding (`vision` agent using `gemini-3.5-flash-lite`) and vector embeddings for Qdrant.
- **DeepSeek (`DEEPSEEK_API_KEY`)**: Powers `coding` (`deepseek-chat`) and `reasoning` (`deepseek-reasoner`). Automatically falls back to Groq if DeepSeek returns a `401` auth or `402` balance error.
- **Tavily (`TAVILY_API_KEY`)**: Powers live web search and web-researched `.pptx` generation.

---

## Quick Start

> For full environment templates, Firebase setup, and local Node.js instructions, see **[SETUP.md](./SETUP.md)**.

```bash
# 1. Clone and enter the workspace
git clone <your-repo-url>
cd "SmartChat AI"

# 2. Add .env files (see SETUP.md) and place Firebase serviceAccount.json in backend/services/auth/

# 3. Start backend + MongoDB + Redis + Qdrant
cd backend
docker compose up -d --build

# 4. Start frontend (in a new terminal)
cd ../frontend
npm install
npm run dev
```

Open **`http://localhost:5173`** in your browser.

---

## Environment Variables Reference

| Service | Variable | Required | Description |
|---|---|---|---|
| **Gateway** | `PORT` | Yes | Gateway port (`8000`) |
| **Gateway** | `AUTH_SERVICE`, `CHAT_SERVICE`, `AGENT_SERVICE` | Yes | Upstream service URLs (`http://auth:8001`, etc. in Docker; `http://localhost:...` in Node) |
| **Gateway** | `REDIS_URL` | Yes | Redis connection string |
| **Gateway** | `CLIENT_URL` | No | Comma-separated allowed CORS origins (default: `http://localhost:5173`) |
| **Auth** | `PORT`, `MONGODB_URL`, `REDIS_URL` | Yes | Service port (`8001`), MongoDB & Redis URLs |
| **Auth** | `BREVO_API_KEY` / `RESEND_API_KEY` | No (recommended in cloud) | HTTP email API key for OTP & alerts over HTTPS port `443` |
| **Auth** | `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Yes (if not using HTTP API) | Gmail address & 16-char App Password |
| **Auth** | `SMTP_HOST`, `SMTP_PORT` | No | Custom SMTP server (defaults to Gmail; `465` enables TLS) |
| **Chat** | `PORT`, `MONGODB_URL` | Yes | Service port (`8002`) & MongoDB URL |
| **Agent** | `PORT`, `MONGODB_URL`, `REDIS_URL`, `CHAT_SERVICE` | Yes | Service port (`8003`) & internal service URLs |
| **Agent** | `GROQ_API_KEY`, `GOOGLE_API_KEY`, `TAVILY_API_KEY`, `DEEPSEEK_API_KEY` | Yes | AI & search provider keys |
| **Agent** | `QDRANT_URL`, `QDRANT_API_KEY`, `LOG_LEVEL` | No | Qdrant URL/key (falls back to BM25 if omitted); Pino log level (default: `info`) |
| **Frontend** | `VITE_SERVER_URL` | Yes | API Gateway URL (`http://localhost:8000`) |
| **Frontend** | `VITE_FIREBASE_KEY` | Yes (for Google login) | Firebase Web API key |

---

## API Reference

All frontend requests go through the **API Gateway** (`http://localhost:8000`).

| Route | Method | Service | Description |
|---|---|---|---|
| `/api/auth/login` | `POST` | Auth | Google Firebase login |
| `/api/auth/email-login` | `POST` | Auth | Email & password login + alert email |
| `/api/auth/signup/request-otp` | `POST` | Auth | Send 6-digit signup OTP via Nodemailer |
| `/api/auth/signup/verify-otp` | `POST` | Auth | Verify OTP, create user & log in |
| `/api/auth/forgot-password` | `POST` | Auth | Send 6-digit password reset OTP |
| `/api/auth/reset-password` | `POST` | Auth | Verify OTP & set new password |
| `/api/auth/update-name` | `PATCH` | Auth | Update account display name |
| `/api/auth/change-password` | `PATCH` | Auth | Change password securely |
| `/api/auth/delete-account` | `DELETE` | Auth | Delete user account & session |
| `/api/auth/logout` | `GET` | Auth | Clear Redis session & cookie |
| `/api/me` | `GET` | Gateway | Get current authenticated user |
| `/api/chat/create-conversation` | `POST` | Chat | Start a new chat |
| `/api/chat/get-conversations` | `GET` | Chat | List user's conversations |
| `/api/chat/update-conversation` | `POST` | Chat | Rename a conversation |
| `/api/chat/delete-conversation/:id` | `DELETE` | Chat | Cascade delete chat & messages |
| `/api/chat/get-messages/:id` | `GET` | Chat | Load messages for a chat |
| `/api/chat/truncate-messages` | `POST` | Chat | Truncate messages for edit/regenerate |
| `/api/agent/chat` | `POST` | Agent | Standard (non-streaming) multi-agent endpoint |
| `/api/agent/chat/stream` | `POST` | Agent | SSE streaming multi-agent endpoint |

---

## Project Structure

```text
SmartChat AI/
├── SETUP.md                    # Complete Docker & Node.js setup guide
├── README.md                   # Architecture, integrations & API reference
├── frontend/                   # React + Vite + Tailwind + Redux Toolkit
│   ├── firebase.js             # Firebase client initialization
│   ├── public/smartchat-logo.jpg
│   └── src/
│       ├── components/         # Sidebar, Navbar, ChatArea, ChatInput, MessageList, MessageBubble, ArtifactPanel
│       ├── features/           # Axios & SSE API clients
│       ├── pages/Home.jsx      # Main app + Auth modal (Login/Signup/OTP/Reset)
│       └── redux/              # State slices (user, conversation, message)
└── backend/
    ├── docker-compose.yml      # Full stack orchestration (Mongo, Redis, Qdrant + 4 services)
    ├── gateway/                # Express proxy, Redis session guard & rate limiting
    ├── shared/                 # Shared Pino logger, Redis client & Zod validator
    └── services/
        ├── auth/               # Firebase Admin, bcryptjs, Nodemailer OTP & user management
        ├── chat/               # Conversation & message persistence (MongoDB)
        └── agent/              # LangGraph router, 6 agents, RAG, PDF & PPT builders
```

---

## Security & Reliability

- **Session & Ownership**: HTTP-only `session` cookie validated in Redis at the Gateway; per-user ownership checks on rename, delete, and truncate conversation operations.
- **Rate Limiting & Traceability**: Redis-backed rate limiters on Gateway, `/api/auth/login`, and `/api/agent/*`, plus structured Pino logging with `x-request-id` traced across services.
- **Automatic Fallbacks**: DeepSeek `402` → Groq fallback on coding & reasoning agents; graceful degradation if web search or cross-chat memory is unavailable.
- **Hashed Credentials**: `bcryptjs` for passwords, SHA-256 + MongoDB TTL expiry for OTPs.

---

## License

MIT License
