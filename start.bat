@echo off
title BillFlow Launcher
echo ==================================================
echo   Starting BillFlow Subscription Billing System
echo ==================================================
echo.

REM 1. Start FastAPI Backend from backend\
echo [1/3] Starting FastAPI Backend on http://127.0.0.1:8000 ...
start "BillFlow Backend" cmd /k "cd /d "%~dp0backend" && python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000"

REM 2. Start React Frontend from frontend\
echo [2/3] Starting React Frontend on http://localhost:5173 ...
start "BillFlow Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"

REM 3. Wait a moment and open the app in the default browser
echo [3/3] Opening browser...
timeout /t 4 /nobreak >nul
start http://localhost:5173

echo.
echo Both servers are running in separate windows.
echo   - App UI:       http://localhost:5173
echo   - Swagger Docs: http://127.0.0.1:8000/docs
echo.
pause
