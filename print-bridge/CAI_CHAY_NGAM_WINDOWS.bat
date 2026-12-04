@echo off
title Cai Dat Tram In Ngam AVAKids (EPSON TM-T81III)
set "INSTALL_DIR=C:\AVAKidsPrintBridge"
set "SHOP_ID=%~1"

echo ============================================================
echo   CAI DAT TRAM IN CHAY NGAM AVAKIDS (TU DONG KHI MO MAY)
echo ============================================================
echo.

if "%SHOP_ID%"=="" goto :ask_shop
goto :check_node

:ask_shop
set /p "SHOP_ID=Nhap Ma Shop cua ban (bam Enter de mac dinh AVK_HCM_PTB): "
if "%SHOP_ID%"=="" set "SHOP_ID=AVK_HCM_PTB"

:check_node
echo [1/5] Kiem tra Node.js...
where node >nul 2>nul
if not errorlevel 1 goto :prep_dir
if exist "C:\Program Files\nodejs\node.exe" set "PATH=%PATH%;C:\Program Files\nodejs"
where node >nul 2>nul
if not errorlevel 1 goto :prep_dir

echo May chua co Node.js. Dang thu tu cai Node.js LTS...
where winget >nul 2>nul
if errorlevel 1 goto :no_node
winget install -e --id OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements
if exist "C:\Program Files\nodejs\node.exe" set "PATH=%PATH%;C:\Program Files\nodejs"
where node >nul 2>nul
if errorlevel 1 goto :no_node

:prep_dir
echo [2/5] Chuan bi thu muc %INSTALL_DIR% cho Shop [%SHOP_ID%]...
if not exist "%INSTALL_DIR%" mkdir "%INSTALL_DIR%"
if exist "%~dp0print-bridge.js" copy /y "%~dp0print-bridge.js" "%INSTALL_DIR%\print-bridge.js" >nul
if not exist "%INSTALL_DIR%\print-bridge.js" powershell -NoProfile -Command "Invoke-WebRequest -UseBasicParsing 'https://raw.githubusercontent.com/nguyendinhphi2708/avakids-popup-manager/main/print-bridge/print-bridge.js' -OutFile '%INSTALL_DIR%\print-bridge.js'"
if not exist "%INSTALL_DIR%\print-bridge.js" goto :no_bridge

echo [3/5] Ghi file cau hinh config.json...
powershell -NoProfile -Command "$cfg = [ordered]@{ supabaseUrl='https://anknaltyafulhkoaupyc.supabase.co'; supabaseKey='sb_publishable_2LbdQ1yiwnrK-FUi5ipI9Q_pzNe7hIz'; shopId='%SHOP_ID%'; pollIntervalMs=1200; threshold=175; feedLinesAfterCut=4; timeoutMs=7000; maxJobAgeMinutes=15 }; [System.IO.File]::WriteAllText('%INSTALL_DIR%\config.json', ($cfg | ConvertTo-Json), [System.Text.UTF8Encoding]::new($false))"

echo [4/5] Tao trinh chay ngam va dang ky tu khoi dong cung Windows...
powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter 'Name = \"node.exe\"' | Where-Object { $_.CommandLine -like '*AVAKidsPrintBridge*print-bridge.js*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"
(
  echo @echo off
  echo cd /d "C:\AVAKidsPrintBridge"
  echo if exist "C:\Program Files\nodejs\node.exe" set "PATH=%%PATH%%;C:\Program Files\nodejs"
  echo node --use-system-ca "C:\AVAKidsPrintBridge\print-bridge.js" ^>^> "C:\AVAKidsPrintBridge\bridge.log" 2^>^&1
  echo if errorlevel 1 node "C:\AVAKidsPrintBridge\print-bridge.js" ^>^> "C:\AVAKidsPrintBridge\bridge.log" 2^>^&1
) > "%INSTALL_DIR%\run-hidden.cmd"
(
  echo Set WshShell = CreateObject("WScript.Shell"^)
  echo WshShell.Run """C:\AVAKidsPrintBridge\run-hidden.cmd""", 0, False
) > "%INSTALL_DIR%\run-silent.vbs"
powershell -NoProfile -Command "$ws = New-Object -ComObject WScript.Shell; $lnk = $ws.CreateShortcut("$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Startup\AVAKidsPrintBridge.lnk"); $lnk.TargetPath = 'wscript.exe'; $lnk.Arguments = '\"C:\AVAKidsPrintBridge\run-silent.vbs\"'; $lnk.WorkingDirectory = 'C:\AVAKidsPrintBridge'; $lnk.Save()"

echo [5/5] Khoi chay ngam Tram In ngay bay gio...
wscript.exe "%INSTALL_DIR%\run-silent.vbs"
echo.
echo ============================================================
echo   HOAN TAT! TRAM IN DANG CHAY NGAM CHO SHOP [%SHOP_ID%]
echo   - Tu dong chay moi khi mo may tinh thu ngan (khong hien cua so den).
echo   - File nhat ky: %INSTALL_DIR%\bridge.log
echo   - Dien thoai Android / iOS / Laptop bam IN la ra giay ngay.
echo ============================================================
echo.
pause
exit /b 0

:no_node
echo.
echo [LOI] May tinh chua cai Node.js. Dang mo trang tai Node.js...
start https://nodejs.org/en/download
echo Hay cai Node.js LTS xong roi mo lai file nay 1 lan nua!
pause
exit /b 1

:no_bridge
echo [LOI] Khong tai duoc print-bridge.js. Vui long kiem tra mang Internet.
pause
exit /b 1
