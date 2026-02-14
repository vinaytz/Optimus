@echo off
echo ========================================
echo Starting Optimus Auth System
echo ========================================
echo.

echo Starting Auth Service...
start "Auth Service" cmd /k "cd /d D:\hack\optimus\backend\services\auth-service && npm run dev"

timeout /t 3 /nobreak >nul

echo Starting Email Service...
start "Email Service" cmd /k "cd /d D:\hack\optimus\backend\services\email-service && npm run dev"

echo.
echo ========================================
echo Both services are starting!
echo ========================================
echo.
echo Auth Service: http://localhost:5000
echo Email Service: Running as consumer
echo.
echo Check the opened terminal windows for logs.
echo Press any key to exit this window...
pause >nul
