@echo off
chcp 65001 >nul
title Cua Hang Mong Tham - Che do Phat trien (Dev)

set "ROOT_DIR=%~dp0"

echo Dang mo Backend (port 3001) va Frontend Dev (port 5173)...
start "RiceShop-BE (3001)" cmd /k "cd /d "%ROOT_DIR%BE" && npm run dev"
start "RiceShop-FE (5173)" cmd /k "cd /d "%ROOT_DIR%FE" && npm run dev"

timeout /t 3 >nul
start "" "http://localhost:5173"
