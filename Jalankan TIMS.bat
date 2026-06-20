@echo off
title TIMS - Tax Invoice Monitoring System
cls
echo ============================================
echo    TIMS - Tax Invoice Monitoring System
echo    By Vincent Company
echo ============================================
echo.
echo Memulai semua service TIMS...
echo.

cd /d "C:\project\tims"

echo [1/3] Mengecek PostgreSQL...
pg_isready -h localhost -p 5433 >nul 2>&1
if %errorlevel% neq 0 (
    echo [WARNING] PostgreSQL tidak terdeteksi di port 5433
    echo Pastikan PostgreSQL sudah berjalan!
) else (
    echo [OK] PostgreSQL terhubung
)
echo.

echo [2/3] Memulai Backend API (port 3001)...
pm2 start tims-api >nul 2>&1
if %errorlevel% neq 0 (
    pm2 start backend/dist/index.js --name tims-api
)
echo [OK] Backend API berjalan
echo.

echo [3/3] Memulai Frontend (port 3000)...
pm2 start tims-web >nul 2>&1
if %errorlevel% neq 0 (
    pm2 start frontend/serve.js --name tims-web
)
echo [OK] Frontend berjalan
echo.

echo ============================================
echo    SEMUA SERVICE TELAH BERJALAN
echo ============================================
echo.
echo    Dashboard : http://localhost:3000
echo    API       : http://localhost:3001
echo.
echo    Login:
echo    Username  : admin
echo    Password  : Password123!
echo.
echo ============================================
echo.
pm2 list
echo.
pause
