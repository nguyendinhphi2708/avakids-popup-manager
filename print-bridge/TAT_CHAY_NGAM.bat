@echo off
title Tat va Go Chay Ngam Tram In AVAKids
echo Dang dung Tram In dang chay ngam...
powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter 'Name = \"node.exe\"' | Where-Object { $_.CommandLine -like '*AVAKidsPrintBridge*print-bridge.js*' -or $_.CommandLine -like '*print-bridge.js*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"
if exist "%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\AVAKidsPrintBridge.lnk" del /f /q "%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\AVAKidsPrintBridge.lnk"
echo Da dung Tram In va tat khoi dong cung Windows!
pause
exit /b 0
