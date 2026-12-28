@echo off
chcp 65001 >nul
title Cua Hang Mong Tham - Khoi dong he thong hoa don

set "ROOT_DIR=%~dp0"
set "BE_DIR=%ROOT_DIR%BE"
set "FE_DIR=%ROOT_DIR%FE"
set "APP_URL=http://localhost:3001"

echo ============================================================
echo   CUA HANG MONG THAM - HE THONG QUAN LY & IN HOA DON BAN LE
echo ============================================================
echo.

:: Kiem tra xem cong 3001 da chay san chua
powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -Uri 'http://localhost:3001/api/health' -TimeoutSec 2; if ($r.StatusCode -eq 200) { exit 0 } else { exit 1 } } catch { exit 1 }"
if %errorlevel%==0 (
    echo [OK] He thong dang chay san tai %APP_URL%
    echo Dang mo trinh duyet...
    start "" "%APP_URL%"
    timeout /t 2 >nul
    exit /b 0
)

:: Kiem tra node_modules Backend
if not exist "%BE_DIR%\node_modules" (
    echo [1/4] Dang cai dat thu vien Backend...
    pushd "%BE_DIR%"
    call npm install
    popd
)

:: Kiem tra co so du lieu SQLite
if not exist "%BE_DIR%\prisma\rice_shop.db" (
    echo [2/4] Dang khoi tao co so du lieu SQLite...
    pushd "%BE_DIR%"
    call npx prisma db push --skip-generate
    call npx prisma generate
    call npm run db:seed
    popd
)

:: Kiem tra ban build Frontend (FE\dist)
if not exist "%FE_DIR%\dist\index.html" (
    echo [3/4] Dang dong goi giao dien Frontend lan dau...
    pushd "%FE_DIR%"
    if not exist "node_modules" call npm install
    call npm run build
    popd
)

echo [4/4] Dang khoi chay may chu tai %APP_URL% ...
echo (Vui long giu cua so nay mo trong suot qua trinh ban hang)
echo.

:: Khoi dong BE (phuc vu ca API + FE tren 1 cong duy nhat) va tu mo trinh duyet khi san sang
start "MongTham-OpenBrowser" /min cmd /c "for /L %%i in (1,1,20) do (powershell -NoProfile -Command ""try { $r = Invoke-WebRequest -UseBasicParsing -Uri 'http://localhost:3001/api/health' -TimeoutSec 1; if ($r.StatusCode -eq 200) { exit 0 } else { exit 1 } } catch { exit 1 }"" && (start """" ""%APP_URL%"" & exit /b 0) || timeout /t 1 >nul)"

pushd "%BE_DIR%"
node src/server.js
popd
