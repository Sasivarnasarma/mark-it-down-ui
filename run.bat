@echo off
title MarkItDown Studio Launcher
echo ==========================================
echo Starting MarkItDown Studio...
echo ==========================================

:: Navigate to the directory containing this script (project root)
cd /d "%~dp0"

:: Check if the virtual environment python exists; if not, bootstrap with system python
if exist venv\Scripts\python.exe (
    start "MarkItDown Studio Server" venv\Scripts\python.exe run.py
) else (
    start "MarkItDown Studio Server" python run.py
)

:: Give the server a couple of seconds to initialize and start listening on port 8000
echo Waiting for server to start...
timeout /t 10 /nobreak >nul

:: Open the default browser to the application page
echo Opening browser to http://127.0.0.1:8000...
start http://127.0.0.1:8000

echo Launch complete!
exit
