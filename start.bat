@echo off
title CaptionFlow AI Launcher
cd /d "%~dp0"

echo Starting CaptionFlow AI Backend (port 4000)...
start "CaptionFlow AI - Backend" cmd /k "npm --prefix backend run dev"

echo Starting CaptionFlow AI Frontend (port 5173)...
start "CaptionFlow AI - Frontend" cmd /k "npm --prefix frontend run dev"

echo Waiting for servers to initialize...
timeout /t 4 /nobreak >nul

echo Opening http://localhost:5173 in your browser...
start "" "http://localhost:5173"

echo.
echo CaptionFlow AI is running! Close the Backend and Frontend windows to stop.
pause
