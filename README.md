# 🚀 AI Career Copilot

A full-stack AI-powered career assistant that parses your resume, matches you with jobs, and gives personalised career advice — all running **100% locally** using Ollama.

---

## ✨ Features

- 📄 **Resume Upload** — PDF & DOCX, AI parsing with ATS score
- 🎯 **Job Matching** — Hybrid semantic + skill + experience scoring
- 📊 **Dashboard** — Skills analysis, experience timeline, score breakdown
- 💬 **AI Chat** — Career advice, interview prep, salary tips (Ollama-powered)
- 🗺️ **Roadmap Generator** — Personalised 6-month learning plan
- 🔍 **Interview Prep** — Role-specific question bank with model answers

---

## 📋 Prerequisites

You need these installed before running the app:

| Tool | Download Link | Why |
|------|--------------|-----|
| **Node.js 18+** | https://nodejs.org | Backend + Frontend |
| **Ollama** | https://ollama.com | Local AI models |

---

## 🏃 Quick Start (Recommended)

### Step 1 — Extract the ZIP
Extract `ai-career-copilot.zip` to any folder, e.g. `C:\Projects\` or `~/Projects/`

### Step 2 — Install & Start Ollama
Download and install Ollama from https://ollama.com

After installation, open a terminal and run:
```bash
ollama serve
```
Keep this terminal open.

In a **new terminal**, pull the required AI models:
```bash
ollama pull llama3
ollama pull nomic-embed-text
```
> ⚠️ `llama3` is ~4.7 GB. This only downloads once.

### Step 3 — Start the App

**On Windows:**
Double-click `start.bat` OR open Command Prompt in the project folder and run:
```
start.bat
```

**On Mac/Linux:**
```bash
chmod +x start.sh
./start.sh
```

### Step 4 — Open the App
Go to **http://localhost:5173** in your browser 🎉

---

## 🔧 Manual Setup (Step-by-Step)

If the quick start script doesn't work, follow these steps manually:

### Terminal 1 — Ollama
```bash
ollama serve
```

### Terminal 2 — Backend
```bash
cd ai-career-copilot/backend
npm install
cp .env.example .env
npm start
```
You should see: `🚀 Backend running → http://localhost:5000`

### Terminal 3 — Frontend
```bash
cd ai-career-copilot/frontend
npm install
npm run dev
```
You should see: `Local: http://localhost:5173`

### Now open http://localhost:5173 in your browser

---

## 📁 Project Structure

```
ai-career-copilot/
├── backend/
│   ├── server.js              # Express server entry
│   ├── .env.example           # Environment config template
│   └── src/
│       ├── routes/
│       │   ├── resume.js      # Upload, parse, retrieve resume
│       │   ├── jobs.js        # Job listings CRUD
│       │   ├── match.js       # Matching + AI explanation
│       │   └── chat.js        # AI chat, roadmap, interview prep
│       ├── services/
│       │   ├── ollamaService.js   # Ollama API wrapper
│       │   ├── resumeParser.js    # PDF/DOCX parsing + ATS scoring
│       │   └── matchingEngine.js  # Hybrid job matching algorithm
│       ├── middleware/
│       │   └── upload.js      # Multer file validation
│       └── database/
│           └── db.js          # SQLite schema + seed jobs
├── frontend/
│   ├── index.html
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx            # Router
│       ├── main.jsx           # Entry point
│       ├── index.css          # Global styles + design tokens
│       ├── services/
│       │   └── api.js         # All API calls
│       ├── components/
│       │   └── Layout.jsx     # Sidebar + navigation
│       └── pages/
│           ├── Upload.jsx     # Resume upload + results
│           ├── Dashboard.jsx  # Analytics overview
│           ├── Jobs.jsx       # Job listings + matching
│           └── Chat.jsx       # AI chat assistant
├── data/                      # Auto-created: SQLite DB lives here
├── start.bat                  # Windows one-click start
├── start.sh                   # Mac/Linux one-click start
└── README.md
```

---

## ⚙️ Configuration

Edit `backend/.env` to change settings:

```env
PORT=5000                          # Backend port
OLLAMA_URL=http://localhost:11434  # Ollama server URL
OLLAMA_MODEL=llama3                # Chat model (try: mistral, phi3)
EMBED_MODEL=nomic-embed-text       # Embedding model
```

### Alternative Models
If `llama3` is too slow on your machine, try lighter models:
```bash
ollama pull phi3        # ~2.3 GB, faster
ollama pull mistral     # ~4.1 GB, good quality
ollama pull gemma2:2b   # ~1.6 GB, very fast
```
Then update `OLLAMA_MODEL=phi3` in `backend/.env`

---

## 🐛 Troubleshooting

### "Ollama OFFLINE" shown in sidebar
→ Make sure `ollama serve` is running in a terminal

### "Upload failed" or parsing errors
→ Ensure backend is running at port 5000
→ Check terminal for error messages

### Frontend not loading
→ Make sure `npm install` completed successfully in the `frontend/` folder
→ Check that port 5173 isn't in use

### AI responses very slow
→ Normal for first response (model loading). Subsequent responses are faster.
→ Switch to a lighter model: `OLLAMA_MODEL=phi3` in `.env`

### `npm install` fails
→ Make sure Node.js 18+ is installed: `node --version`
→ Try deleting `node_modules` and running `npm install` again

---

## 📊 How the Matching Algorithm Works

```
Final Match Score = (0.50 × Semantic Score)
                 + (0.30 × Skill Overlap Score)
                 + (0.20 × Experience Score)
```

- **Semantic Score**: Cosine similarity of Ollama embeddings (resume vs job description)
- **Skill Overlap**: Fuzzy matching of your skills against job requirements
- **Experience Score**: Your years of experience vs job requirements

---

## 🛡️ Privacy

Everything runs **100% locally**. Your resume data never leaves your machine.
- AI processing: Ollama (local)
- Database: SQLite file in `/data/` folder
- No external API calls except Google Fonts

---

## 📝 License

MIT — free to use, modify, and distribute.
# ai_career_copilot
