# SmartChat — Project Setup Guide

Follow this step-by-step guide to run **SmartChat** locally using **Docker Compose** (recommended) or **Node.js**.

---

## Prerequisites

- **Git** (to clone the repository)
- **Docker Desktop** (for backend microservices, MongoDB, Redis & Qdrant)
- **Node.js 20+** (or **Node.js 22 LTS** if running the backend directly without Docker) and **npm**
- **Accounts & API Keys**:
  - **Groq API Key** (`GROQ_API_KEY`) — fast chat, search synthesis & PDF RAG
  - **Google Gemini API Key** (`GOOGLE_API_KEY`) — embeddings & vision
  - **Tavily API Key** (`TAVILY_API_KEY`) — live web search & PPT web research
  - **DeepSeek API Key** (`DEEPSEEK_API_KEY`) — coding & reasoning (automatically falls back to Groq on `402` balance error)
  - **Gmail App Password** (`SMTP_USER`, `SMTP_PASS`) — OTP & email notifications via Nodemailer
  - **Firebase Project** (optional, required for Google/GitHub Sign-In) — Web API Key (`VITE_FIREBASE_KEY`) + Admin `serviceAccount.json`

---

## 1. Clone the Repository

```bash
git clone <your-repo-url>
cd "SmartChat AI"
```

---

## 2. Firebase Setup (For Google / GitHub Login)

1. In the [Firebase Console](https://console.firebase.google.com/), create or open your project and enable **Google** (and/or **GitHub**) under **Authentication → Sign-in method**.
2. Copy your **Web API Key** for `frontend/.env` (`VITE_FIREBASE_KEY`).
   - If you are using your own Firebase project instead of the existing config, also update the project fields in `frontend/firebase.js`.
3. Under **Project Settings → Service Accounts → Generate new private key**, download the JSON file and save it as:
   ```text
   backend/services/auth/serviceAccount.json
   ```
   > **Important:** `backend/docker-compose.yml` mounts this file into the `auth` container. Make sure the file exists before running `docker compose up` (otherwise Docker will create an empty directory in its place, and `/login` will return `503`). In cloud deployments (e.g., Render Secret Files), `auth` also automatically checks `/etc/secrets/serviceAccount.json`.

---

## 3. Environment Configuration

Create the `.env` files for each backend service and the frontend.

> **Docker vs. Local Node.js:** The values below use Docker service hostnames (`mongo`, `redis`, `qdrant`, `auth`, `chat`, `agent`). If you run the backend directly with Node.js (Section 4, Option B), replace those hostnames with `localhost`.

### `backend/services/auth/.env`
```env
PORT=8001
MONGODB_URL=mongodb://mongo:27017/cortex-auth
REDIS_URL=redis://redis:6379
SMTP_USER=your-gmail@gmail.com
SMTP_PASS=your-16-char-gmail-app-password
SMTP_FROM='SmartChat <your-gmail@gmail.com>'
```
- *Optional (cloud HTTP email APIs — recommended on Render Free tier where outbound SMTP ports are blocked):* `BREVO_API_KEY` or `RESEND_API_KEY` (uses HTTPS port `443`).
- *Optional (custom SMTP instead of Gmail):* `SMTP_HOST`, `SMTP_PORT` (defaults to `587`; `465` enables `secure: true`).
- *Tip for Gmail SMTP:* Use a **16-character Gmail App Password** (not your normal Gmail password). Generate it at Google Account → Security → 2-Step Verification → App passwords.

### `backend/services/chat/.env`
```env
PORT=8002
MONGODB_URL=mongodb://mongo:27017/cortex-chat
```

### `backend/services/agent/.env`
```env
PORT=8003
MONGODB_URL=mongodb://mongo:27017/cortex-agent
GROQ_API_KEY=your_groq_key
GOOGLE_API_KEY=your_google_gemini_key
DEEPSEEK_API_KEY=your_deepseek_key
TAVILY_API_KEY=your_tavily_key
CHAT_SERVICE=http://chat:8002
REDIS_URL=redis://redis:6379
QDRANT_URL=http://qdrant:6333
```
- *Optional:* `QDRANT_URL` / `QDRANT_API_KEY` (if omitted, PDF RAG automatically falls back to BM25 keyword retrieval), `LOG_LEVEL` (defaults to `info`).

### `backend/gateway/.env`
```env
PORT=8000
AUTH_SERVICE=http://auth:8001
CHAT_SERVICE=http://chat:8002
AGENT_SERVICE=http://agent:8003
REDIS_URL=redis://redis:6379
CLIENT_URL=http://localhost:5173
```
- *Note:* `CLIENT_URL` accepts comma-separated allowed CORS origins for the frontend (defaults to `http://localhost:5173`).

### `frontend/.env`
```env
VITE_SERVER_URL=http://localhost:8000
VITE_FIREBASE_KEY=your_firebase_web_api_key
```

---

## 4. Start Backend Services

### Option A: Docker Compose (Recommended)

```bash
cd backend
docker compose up -d --build
```

Check that all containers are running:
```bash
docker compose ps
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

### Option B: Run Backend Locally with Node.js

1. Ensure **MongoDB** (`27017`), **Redis** (`6379`), and **Qdrant** (`6333`) are running locally (e.g. via Docker: `cd backend && docker compose up -d mongo redis qdrant`).
2. Update the backend `.env` files above to use `localhost` instead of `mongo`, `redis`, `qdrant`, `auth`, `chat`, and `agent`.
3. Install dependencies for the shared backend root, gateway, and each service:
   ```bash
   cd backend && npm install
   cd gateway && npm install
   cd ../services/auth && npm install
   cd ../chat && npm install
   cd ../agent && npm install
   ```
4. Start each service in separate terminals (use `npm run dev` for watch mode or `npm start` for standard Node):
   ```bash
   cd backend/services/auth && npm run dev
   cd backend/services/chat && npm run dev
   cd backend/services/agent && npm run dev
   cd backend/gateway && npm run dev
   ```

---

## 5. Start Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Open **`http://localhost:5173`** in your browser.

---

## 6. Common Docker Commands

- **Rebuild a single service after code changes:**
  ```bash
  cd backend
  docker compose up -d --build agent   # or chat, auth, gateway
  ```
- **View live logs:**
  ```bash
  cd backend
  docker compose logs -f agent         # or chat, auth, gateway
  ```
- **Stop everything:**
  ```bash
  cd backend
  docker compose down
  ```

---

## 7. Production Build Check

```bash
cd frontend
npm run build
```

The production-ready static bundle is generated in `frontend/dist/`.
