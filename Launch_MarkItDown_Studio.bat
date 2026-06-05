@echo off
title MarkItDown Studio Launcher
echo ==========================================
echo Starting MarkItDown Studio...
echo ==========================================

:: Navigate to the backend directory relative to this script
cd /d "%~dp0backend"

:: Start the Python backend in a separate window so it runs in the background
echo Starting backend server...
start "MarkItDown Studio Server" venv\Scripts\python.exe run.py

:: Give the server a couple of seconds to initialize and start listening on port 8000
echo Waiting for server to start...
timeout /t 3 /nobreak >nul

:: Open the default browser to the application page
echo Opening browser to http://127.0.0.1:8000...
start http://127.0.0.1:8000

echo Launch complete!
exit
