@echo off
cd /d "%~dp0"
start "HENNYU-SERVER" /min cmd /c "npm run preview -- --port 4173 --host"
timeout /t 2 /nobreak >nul
start http://localhost:4173/