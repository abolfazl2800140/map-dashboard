@echo off
echo ========================================
echo Starting News Intelligence System
echo ========================================
echo.

echo Checking Redis...
redis-cli ping >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Redis is not running!
    echo Please start Redis first: redis-server
    pause
    exit /b 1
)
echo [OK] Redis is running

echo.
echo Starting API Server and Worker...
echo.
echo Terminal 1: API Server
echo Terminal 2: Worker
echo.

start "News API Server" cmd /k "npm run dev"
timeout /t 3 /nobreak >nul
start "News Analysis Worker" cmd /k "npm run worker:dev"

echo.
echo ========================================
echo System started successfully!
echo ========================================
echo.
echo API Server: http://localhost:3001
echo Health Check: http://localhost:3001/api/health
echo.
echo Press any key to stop all services...
pause >nul

taskkill /FI "WindowTitle eq News API Server*" /T /F >nul 2>&1
taskkill /FI "WindowTitle eq News Analysis Worker*" /T /F >nul 2>&1

echo.
echo All services stopped.
pause
