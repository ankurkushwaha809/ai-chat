# SmartChat

> **Quick Start:** Looking to run this project locally? See **[SETUP.md](./SETUP.md)** for complete step-by-step instructions.

**SmartChat** is a production-ready, multi-agent AI workspace built with React, Node.js microservices, LangGraph, MongoDB, Redis, and Qdrant. It gives users one clean, light-themed interface to **chat, search the live web, write and preview code, analyze PDFs (RAG + ATS scoring), and generate web-researched PowerPoint presentations**.

---

## How SmartChat Works 

Think of SmartChat like a smart office receptionist (**Router Agent**) sitting in front of a team of specialists:

1. You type a message, speak into the mic, or upload a PDF/image.
2. The **API Gateway** verifies your login session and forwards your request to the right backend service.
3. The **Router Agent** looks at your selected mode (`Auto`, `Chat`, `Coding`, `Search`, `PDF`, `PPT`) or file attachment and sends your request to the best specialist agent:
   - **Chat Agent** answers everyday questions and formats clean Markdown replies.
   - **Search Agent** fetches live information from the web (weather, news, prices, scores) using Tavily, then passes the results to the Chat Agent to summarize clearly.
   - **Coding Agent** writes complete HTML/CSS/JS apps or debugs code, opening a live **Code + Preview** side panel.
   - **PDF Agent** either reads your uploaded PDF (hybrid Qdrant + BM25 search) for summaries/ATS scores, **or** generates a brand-new downloadable **PDF** document.
   - **PPT Agent** researches your topic live on the web and builds a modern, Gamma-style downloadable **PowerPoint (`.pptx`)** deck.
   - **Vision Agent** understands uploaded images and screenshots.
4. Every answer streams back to your screen word by word (SSE), saves permanently in **MongoDB**, and lets you **Copy, Edit in place, Regenerate (up to 5x per chat), Share, or Read Aloud (English & Hindi)**.

---

## Agent Routing Workflow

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

---

## Full System Architecture & API Flow

```text
  ┌─────────────────────────────────────────────────────────────────────┐
  │                User Browser (React + Vite + Redux)                  │
  │                       http://localhost:5173                         │
  └──────────────────────────────────┬──────────────────────────────────┘
                                     │ HTTP / SSE Streaming
                                     ▼
  ┌─────────────────────────────────────────────────────────────────────┐
  │           API Gateway (Express + Auth Guard + Rate Limit)           │
  │                       http://localhost:8000                         │
  └───────────────┬──────────────────┬──────────────────┬───────────────┘
                  │ /api/auth/*      │ /api/chat/*      │ /api/agent/*
                  ▼                  ▼                  ▼
       ┌──────────────────┐ ┌──────────────────┐ ┌──────────────────┐
       │   Auth Service   │ │   Chat Service   │ │  Agent Service   │
       │   Port :8001     │ │   Port :8002     │ │   Port :8003     │
       │ Google + Email   │ │ Conversations &  │ │ LangGraph Router │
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

---

## Key Features

- **Multi-Agent Routing (LangGraph)**: Automatic intent detection in `Auto` mode plus explicit pills for `Chat`, `Coding`, `Search`, `PDF`, and `PPT`.
- **Live Web Search + Fast Synthesis**: Tavily fetches real-time data in ~0.6s; Groq (`openai/gpt-oss-120b`) summarizes responses in ~1s.
- **Web-Researched PowerPoint Decks**: Researches live sources with Tavily and builds modern dark-theme `.pptx` slides with alternating Card Grid, Split Hero, and Timeline layouts — downloadable inline or from the Artifact Panel.
- **PDF RAG & Document Generation**: Hybrid retrieval (dense Qdrant vectors + BM25) for grounded Q&A and structured **ATS resume scoring**, plus PDFKit generation with live PDF preview.
- **Interactive Coding Artifacts**: Generates runnable HTML/CSS/JS projects with a side-by-side **Code** (Monaco Editor) and live **Preview** iframe.
- **Secure Authentication & Nodemailer Emails**:
  - Google Sign-In (Firebase)
  - Email/Password Sign-Up with **6-digit SHA-256–hashed OTP** (10-min TTL)
  - Forgot Password & Reset with OTP
  - Login security alert & welcome emails (branded HTML templates)
  - Settings modal: Change Name, Change Password, Logout confirmation, Delete Account
- **Rich Chat UX**:
  - Clean professional **Light Theme** with custom logo & animated welcome screen
  - Voice input with **append-safe transcript** + **live recording timer** + auto-stop on send
  - Text-to-speech Read Aloud supporting **English & Hindi (`hi-IN`)**
  - Rename & cascade-delete chats in the sidebar
  - In-place **Edit Prompt** and **Regenerate** (5x limit per chat, persisted)
  - Inline **Copy**, **Share**, and clean code block rendering

---

## API Overview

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
| `/api/agent/chat/stream` | `POST` | Agent | SSE streaming multi-agent endpoint |

---

## Project Structure

```text
SmartChat/
├── SETUP.md                    # Step-by-step setup guide
├── README.md                   # Project overview & diagrams
├── frontend/                   # React + Vite + Tailwind + Redux Toolkit
│   ├── public/smartchat-logo.jpg
│   └── src/
│       ├── components/         # Sidebar, Navbar, ChatArea, ChatInput, MessageList, MessageBubble, ArtifactPanel
│       ├── features/           # Axios & SSE API clients
│       ├── pages/Home.jsx      # Main app + Auth modal (Login/Signup/OTP/Reset)
│       └── redux/              # State slices (user, conversation, message)
└── backend/
    ├── docker-compose.yml      # Full stack orchestration
    ├── gateway/                # Express proxy, auth guard & Redis rate limiting
    ├── shared/                 # Shared logger, Redis client & Zod validator
    └── services/
        ├── auth/               # Auth, bcryptjs, Nodemailer OTP & user management
        ├── chat/               # Conversation & message persistence (MongoDB)
        └── agent/              # LangGraph router, 6 agents, RAG, PDF & PPT builders
```

---

## Security & Reliability Highlights

- **Per-user ownership checks** on rename, delete, and truncate conversation operations.
- **Automatic fallbacks**: DeepSeek `402` → Groq fallback on both coding & reasoning agents; graceful degradation if web search or cross-chat memory is unavailable.
- **Hashed OTPs & passwords**: `bcryptjs` for passwords, SHA-256 + MongoDB TTL expiry for OTPs.
- **Node 22 LTS pinned Docker image** for the agent service to ensure Qdrant client stability.
- **Structured Pino logging** with request IDs (`x-request-id`) traced across microservices.

---

## License

MIT License
