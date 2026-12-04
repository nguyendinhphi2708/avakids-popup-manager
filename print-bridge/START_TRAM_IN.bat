@echo off
title AVAKids Print Bridge - EPSON TM-T81III
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 goto :no_node

if not exist "%~dp0print-bridge.js" call :fetch_bridge
if not exist "%~dp0print-bridge.js" goto :no_bridge

node --use-system-ca "%~dp0print-bridge.js"
if errorlevel 1 node "%~dp0print-bridge.js"
pause
exit /b 0

:fetch_bridge
echo [THONG BAO] Dang tai print-bridge.js tu GitHub...
powershell -NoProfile -Command "Invoke-WebRequest -UseBasicParsing 'https://raw.githubusercontent.com/nguyendinhphi2708/avakids-popup-manager/main/print-bridge/print-bridge.js' -OutFile 'print-bridge.js'"
if not exist "%~dp0config.example.json" powershell -NoProfile -Command "Invoke-WebRequest -UseBasicParsing 'https://raw.githubusercontent.com/nguyendinhphi2708/avakids-popup-manager/main/print-bridge/config.example.json' -OutFile 'config.example.json'"
exit /b 0

:no_node
echo [LOI] May tinh chua cai Node.js. Vui long tai va cai Node.js LTS tai https://nodejs.org
pause
exit /b 1

:no_bridge
echo [LOI] Khong tim thay file print-bridge.js trong thu muc nay.
pause
exit /b 1
