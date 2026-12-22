# SmartChat — Project Setup Guide

Follow this step-by-step guide to run **SmartChat** locally using Docker Compose (recommended) or Node.js.

---

## Prerequisites

- **Docker Desktop** (for backend microservices, MongoDB, Redis & Qdrant)
- **Node.js 20+** and **npm** (for the React frontend)
- API Keys (create free accounts):
  - **Groq API Key** (`GROQ_API_KEY`) — fast chat, search synthesis & PDF RAG
  - **Google Gemini API Key** (`GOOGLE_API_KEY`) — embeddings & vision
  - **Tavily API Key** (`TAVILY_API_KEY`) — live web search & PPT web research
  - **DeepSeek API Key** (`DEEPSEEK_API_KEY`) — coding & reasoning (automatically falls back to Groq on `402` balance error)
  - **Gmail App Password** (`SMTP_USER`, `SMTP_PASS`) — OTP & email notifications via Nodemailer

---

## 1. Environment Configuration

Create or verify the `.env` files inside each backend service:

### `backend/services/auth/.env`
```env
PORT=8001
MONGODB_URI=mongodb://mongo:27017/cortex-auth
REDIS_URL=redis://redis:6379
SMTP_USER=your-gmail@gmail.com
SMTP_PASS=your-16-char-gmail-app-password
SMTP_FROM='SmartChat <your-gmail@gmail.com>'
```

### `backend/services/chat/.env`
```env
PORT=8002
MONGODB_URI=mongodb://mongo:27017/cortex-chat
```

### `backend/services/agent/.env`
```env
PORT=8003
MONGODB_URI=mongodb://mongo:27017/cortex-agent
GROQ_API_KEY=your_groq_key
GOOGLE_API_KEY=your_google_gemini_key
DEEPSEEK_API_KEY=your_deepseek_key
TAVILY_API_KEY=your_tavily_key
CHAT_SERVICE=http://chat:8002
REDIS_URL=redis://redis:6379
QDRANT_URL=http://qdrant:6333
```

### `backend/gateway/.env`
```env
PORT=8000
AUTH_SERVICE=http://auth:8001
CHAT_SERVICE=http://chat:8002
AGENT_SERVICE=http://agent:8003
REDIS_URL=redis://redis:6379
```

### `frontend/.env`
```env
VITE_SERVER_URL=http://localhost:8000
```

> **Tip for Gmail SMTP:** Use a **16-character Gmail App Password** (not your normal Gmail password). Generate it at Google Account → Security → 2-Step Verification → App passwords.

---

## 2. Start Backend Services (Docker)

```bash
cd backend
docker compose up -d --build
```

Check that all containers are running:
```bash
docker ps
```

| Service | Port |
|---|---|
| API Gateway | `http://localhost:8000` |
| Auth Service | `http://localhost:8001` |
| Chat Service | `http://localhost:8002` |
| Agent Service | `http://localhost:8003` |
| MongoDB | `27017` |
| Redis | `6379` |
| Qdrant | `6333` |

---

## 3. Start Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Open **`http://localhost:5173`** in your browser.

---

## 4. Common Docker Commands

- **Rebuild a single service after code changes:**
  ```bash
  cd backend
  docker compose up -d --build agent   # or chat, auth, gateway
  ```
- **View live logs:**
  ```bash
  docker logs -f backend-agent-1
  ```
- **Stop everything:**
  ```bash
  cd backend
  docker compose down
  ```

---

## 5. Production Build Check

```bash
cd frontend
npm run build
```

The production-ready static bundle is generated in `frontend/dist/`.
