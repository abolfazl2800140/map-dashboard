@echo off
echo ========================================
echo Starting Backend with VPN Bypass
echo ========================================
echo.
echo Setting NO_PROXY for internal IP...
set NO_PROXY=78.39.182.49,localhost,127.0.0.1
echo NO_PROXY=%NO_PROXY%
echo.
echo Starting development server...
echo.
npm run dev
