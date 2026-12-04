@echo off
title AVAKids Print Bridge - EPSON TM-T81III
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
    echo [LOI] May tinh chua cai Node.js. Vui long cai Node.js LTS (https://nodejs.org) 1 lan!
    pause
    exit /b 1
)
if not exist "%~dp0print-bridge.js" (
    echo [THONG BAO] Khong thay print-bridge.js cung thu muc. Dang tu tai ve tu GitHub...
    powershell -NoProfile -Command "Invoke-WebRequest -UseBasicParsing 'https://raw.githubusercontent.com/nguyendinhphi2708/avakids-popup-manager/main/print-bridge/print-bridge.js' -OutFile 'print-bridge.js'; if (-not (Test-Path 'config.example.json')) { Invoke-WebRequest -UseBasicParsing 'https://raw.githubusercontent.com/nguyendinhphi2708/avakids-popup-manager/main/print-bridge/config.example.json' -OutFile 'config.example.json' }"
)
if not exist "%~dp0print-bridge.js" (
    echo [LOI] Khong tim thay file print-bridge.js trong thu muc nay!
    echo Hay chay file START_TRAM_IN.bat ben trong thu muc print-bridge (co du print-bridge.js & config.example.json).
    pause
    exit /b 1
)
node --use-system-ca print-bridge.js
if errorlevel 1 (
    node print-bridge.js
)
pause
