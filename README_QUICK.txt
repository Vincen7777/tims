╔══════════════════════════════════════════════════════════╗
║              TIMS - PANDUAN CEPAT                         ║
║       Tax Invoice Monitoring System v1.0                  ║
║            By Vincent Company                             ║
╚══════════════════════════════════════════════════════════╝

══════════════════════════════════════════════════════════
                    CARA MENJALANKAN
══════════════════════════════════════════════════════════

   CARA 1 (Paling Mudah):
   ─────────────────────
   Klik 2x file   "Jalankan TIMS.bat"   di folder C:\project\tims

   CARA 2 (Manual via Terminal):
   ─────────────────────────────
   1. Buka Terminal / CMD
   2. cd C:\project\tims
   3. pm2 start backend/dist/index.js --name tims-api
   4. pm2 start frontend/serve.js --name tims-web
   5. pm2 save

══════════════════════════════════════════════════════════
                     AKSES APLIKASI
══════════════════════════════════════════════════════════

   Buka browser → http://localhost:3000

   Login:
   ──────
   Username  : admin
   Password  : Password123!

   Akun lainnya:
   ─────────────
   tax_manager  / Password123!  (Manajer Pajak)
   tax_admin    / Password123!  (Admin Pajak)
   controller   / Password123!  (Finance Controller)
   viewer       / Password123!  (Hanya Lihat)

══════════════════════════════════════════════════════════
                    FITUR UTAMA
══════════════════════════════════════════════════════════

   📊 Dashboard     → Ringkasan rekonsiliasi
   ⬆️  Upload       → Upload Faktur Internal & Coretax
   🔄 Retur         → Upload retur penjualan/pembelian
   📈 Rekap         → Rekap per customer/supplier
   📉 Statistik     → Grafik dan tren

══════════════════════════════════════════════════════════
              PERINTAH PENTING PM2
══════════════════════════════════════════════════════════

   pm2 list            → Cek status service
   pm2 stop all        → Matikan semua
   pm2 restart tims-api → Restart backend
   pm2 logs tims-api   → Lihat log backend
   pm2 save            → Simpan konfigurasi
   pm2 resurrect       → Hidupkan semua (setelah restart PC)

══════════════════════════════════════════════════════════
               PANDUAN LENGKAP
══════════════════════════════════════════════════════════

   Buka file:  BUKU_PANDUAN_TIMS.md
   (di folder C:\project\tims)

══════════════════════════════════════════════════════════
                 PEMECAHAN MASALAH
══════════════════════════════════════════════════════════

   ❌ "Halaman tidak bisa diakses"
      → Jalankan "Jalankan TIMS.bat"
      → Cek pm2 list (harus ada 2 service ONLINE)

   ❌ "Upload gagal"
      → Cek format Excel (sama dengan template)
      → Cek No. Faktur harus 17 digit
      → Cek ukuran file max 100 MB

   ❌ "Data tidak muncul"
      → Cek backend jalan: pm2 list
      → Refresh halaman (F5)
      → Cek filter bulan/tahun

   ❌ "Token tidak valid"
      → Login ulang

══════════════════════════════════════════════════════════
