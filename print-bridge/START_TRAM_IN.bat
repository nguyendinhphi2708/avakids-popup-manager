@echo off
title AVAKids Print Bridge - EPSON TM-T81III
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
    echo [LOI] May tinh chua cai Node.js. Vui long cai Node.js LTS (https://nodejs.org) 1 lan!
    pause
    exit /b 1
)
node --use-system-ca print-bridge.js
if errorlevel 1 (
    node print-bridge.js
)
pause
