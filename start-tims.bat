@echo off
:: TIMS Auto-Start Script
:: Jalankan PM2 resurrect untuk memulai ulang semua service
cd /d "C:\project\tims"
call pm2 resurrect
