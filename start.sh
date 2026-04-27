#!/bin/bash

echo "============================================"
echo "  AI Career Copilot - Starting Up..."
echo "============================================"
echo ""

# Check Ollama
if ! command -v ollama &> /dev/null; then
  echo "⚠️  WARNING: Ollama not found!"
  echo "   Install from: https://ollama.com"
  echo "   Then run: ollama pull llama3 && ollama pull nomic-embed-text"
else
  echo "✅ Ollama found. Starting ollama serve..."
  ollama serve &>/dev/null &
  sleep 2

  echo "📦 Pulling llama3 (first time only - may take a few minutes)..."
  ollama pull llama3

  echo "📦 Pulling nomic-embed-text..."
  ollama pull nomic-embed-text
fi

echo ""
echo "[2/3] Starting Backend (port 5000)..."
cd backend
[ ! -f .env ] && cp .env.example .env
[ ! -d node_modules ] && npm install
npm start &
BACKEND_PID=$!
cd ..
sleep 3

echo ""
echo "[3/3] Starting Frontend (port 5173)..."
cd frontend
[ ! -d node_modules ] && npm install
npm run dev &
FRONTEND_PID=$!
cd ..

echo ""
echo "============================================"
echo "  ✅ App is running!"
echo "  🌐 Frontend: http://localhost:5173"
echo "  🔧 Backend:  http://localhost:5000"
echo "============================================"
echo ""
echo "Press Ctrl+C to stop all services"

# Open browser
sleep 3
if command -v xdg-open &>/dev/null; then
  xdg-open http://localhost:5173
elif command -v open &>/dev/null; then
  open http://localhost:5173
fi

# Wait and cleanup on exit
wait $FRONTEND_PID
kill $BACKEND_PID 2>/dev/null
