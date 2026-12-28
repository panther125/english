@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"

echo ================================
echo   julebu - one click start
echo ================================

where node >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js not found. Please install Node.js 18+ first:
    echo         https://nodejs.org/
    pause
    exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
    echo [ERROR] npm not found. Please reinstall Node.js.
    pause
    exit /b 1
)

if not exist "node_modules" (
    echo [1/2] Installing dependencies...
    call npm install
    if errorlevel 1 (
        echo [ERROR] npm install failed.
        pause
        exit /b 1
    )
) else (
    echo [1/2] Dependencies already installed, skipping.
)

echo [2/2] Starting dev server...
echo Press Ctrl+C to stop.
echo.
call npm run dev
if errorlevel 1 (
    echo.
    echo [ERROR] Dev server exited with an error.
    pause
    exit /b 1
)
endlocal
