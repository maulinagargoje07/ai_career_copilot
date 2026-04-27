@echo off
echo ============================================
echo   AI Career Copilot - Starting Up...
echo ============================================

echo.
echo [1/3] Checking Ollama...
ollama list >nul 2>&1
if errorlevel 1 (
    echo WARNING: Ollama not found. Make sure it's installed and running.
    echo Download from: https://ollama.com
) else (
    echo Ollama found. Starting ollama serve in background...
    start /B ollama serve
    timeout /t 2 /nobreak >nul
    echo Pulling llama3 model (first time only - this may take a while)...
    ollama pull llama3
    echo Pulling nomic-embed-text model...
    ollama pull nomic-embed-text
)

echo.
echo [2/3] Starting Backend (port 5000)...
cd backend
if not exist node_modules (
    echo Installing backend dependencies...
    npm install
)
if not exist .env (
    copy .env.example .env
)
start /B cmd /c "npm start"
cd ..

echo.
echo [3/3] Starting Frontend (port 5173)...
cd frontend
if not exist node_modules (
    echo Installing frontend dependencies...
    npm install
)
start /B cmd /c "npm run dev"
cd ..

echo.
echo ============================================
echo   App is starting!
echo   Frontend: http://localhost:5173
echo   Backend:  http://localhost:5000
echo ============================================
echo.
echo Press any key to open the app in your browser...
pause >nul
start http://localhost:5173
