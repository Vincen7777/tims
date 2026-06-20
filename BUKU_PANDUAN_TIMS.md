# 📘 Buku Panduan TIMS
## Tax Invoice Monitoring System v1.0
### By Vincent Company

---

## Daftar Isi

1. [Syarat Sistem](#1-syarat-sistem)
2. [Cara Menjalankan Aplikasi](#2-cara-menjalankan-aplikasi)
3. [Cara Login](#3-cara-login)
4. [Navigasi Menu](#4-navigasi-menu)
5. [Cara Upload Data Faktur](#5-cara-upload-data-faktur)
6. [Cara Upload Retur](#6-cara-upload-retur)
7. [Dashboard](#7-dashboard)
8. [Rekap Customer / Supplier](#8-rekap-customer--supplier)
9. [Tracking Uang Muka](#9-tracking-uang-muka)
10. [Monitoring Retur](#10-monitoring-retur)
11. [Statistik](#11-statistik)
12. [Filter Tanggal - Bulan - Tahun](#12-filter-tanggal---bulan---tahun)
13. [Ekspor Data (Excel / PDF)](#13-ekspor-data-excel--pdf)
14. [Format Template Excel](#14-format-template-excel)
15. [Pemecahan Masalah Umum](#15-pemecahan-masalah-umum)
16. [Cara Mematikan Aplikasi](#16-cara-mematikan-aplikasi)

---

## 1. Syarat Sistem

Sebelum menjalankan TIMS, pastikan komputer Anda sudah terinstall:

| Software | Keterangan |
|----------|------------|
| **Node.js** v20+ | Download di [nodejs.org](https://nodejs.org) |
| **PostgreSQL** 15+ | Database server |
| **PM2** | `npm install -g pm2` (Process Manager) |
| **Web Browser** | Chrome, Edge, atau Firefox |

---

## 2. Cara Menjalankan Aplikasi

### 2.1. Buka Terminal / Command Prompt

Buka **Terminal** atau **Command Prompt** (CMD), lalu arahkan ke folder proyek:

```bash
cd C:\project\tims
```

### 2.2. Jalankan Backend

```bash
pm2 start backend/dist/index.js --name tims-api
```

Tunggu hingga muncul pesan:
```
🚀 TIMS API Server running on http://localhost:3001
```

### 2.3. Jalankan Frontend

```bash
pm2 start frontend/serve.js --name tims-web
```

Tunggu hingga muncul pesan:
```
TIMS Frontend serving on http://localhost:3000
```

### 2.4. Cek Status Kedua Service

```bash
pm2 list
```

Hasilnya harus menampilkan **2 service ONLINE**:

```
┌────┬───────────┬────────┬──────┬────────┐
│ id │ name      │ status │ cpu  │ memory │
├────┼───────────┼────────┼──────┼────────┤
│ 3  │ tims-api  │ online │ 0%   │ 85mb   │
│ 2  │ tims-web  │ online │ 0%   │ 53mb   │
└────┴───────────┴────────┴──────┴────────┘
```

### 2.5. Simpan Konfigurasi PM2

```bash
pm2 save
```

> **💡 Tips:** Setelah `pm2 save`, jika komputer di-restart, jalankan `pm2 resurrect` untuk menghidupkan semua service kembali.

---

## 3. Cara Login

### 3.1. Buka Aplikasi

Buka browser Anda dan akses:

```
http://localhost:3000
```

### 3.2. Akun yang Tersedia

| Username | Password | Role | Keterangan |
|----------|----------|------|------------|
| `admin` | `Password123!` | **SYSTEM_ADMIN** | Akses penuh ke semua fitur |
| `tax_manager` | `Password123!` | **TAX_MANAGER** | Manajer pajak |
| `tax_admin` | `Password123!` | **TAX_ADMIN** | Admin pajak (bisa upload) |
| `controller` | `Password123!` | **CONTROLLER** | Finance controller |
| `viewer` | `Password123!` | **VIEWER** | Hanya bisa melihat |

> **⚠️ Catatan:** Password bersifat case-sensitive. Gunakan `Password123!` persis seperti di atas.

### 3.3. Halaman Login

- Buka http://localhost:3000
- Masukkan **Username** dan **Password**
- Klik tombol **"Masuk"**

![Halaman Login](https://via.placeholder.com/400x300?text=Halaman+Login+TIMS)

---

## 4. Navigasi Menu

Setelah login, Anda akan melihat sidebar di sebelah kiri dengan menu berikut:

| Menu | Icon | Halaman | Fungsi |
|------|------|---------|--------|
| **Dashboard** | 📊 | `/` | Ringkasan data rekonsiliasi |
| **Upload** | ⬆️ | `/upload` | Upload file Excel Internal & Coretax |
| **Retur** | 🔄 | `/retur` | Upload & monitoring retur |
| **Rekap** | 📈 | `/rekap` | Rekap per Customer/Supplier |
| **Statistik** | 📉 | `/statistik` | Grafik & statistik tren |
| **Settings** | ⚙️ | `/settings` | Pengaturan sistem |

---

## 5. Cara Upload Data Faktur

### 5.1. Siapkan File Excel

Anda perlu **2 file Excel**:

1. **Faktur_Pajak_internal.xlsx** — Data faktur dari sistem internal perusahaan
2. **Faktur_Pajak_coretax.xlsx** — Data faktur dari sistem Coretax

> Format template bisa di-download dari halaman Upload (tombol **"Template Internal"** dan **"Template Coretax"**).

### 5.2. Langkah Upload

1. Klik menu **"Upload"** di sidebar
2. **Drag & drop** atau klik area upload untuk memilih file:
   - Kolom kiri: **Faktur Internal**
   - Kolom kanan: **Faktur Coretax**
3. Klik tombol **"Validasi & Preview"**
4. Periksa preview data yang akan diupload
5. Klik **"Konfirmasi Upload & Rekonsiliasi"**

### 5.3. Proses Upload

Sistem akan:
1. ✅ **Membaca file** Excel dan menggabungkan baris duplikat (berdasarkan No. Faktur)
2. ✅ **Menyimpan data** ke database dalam batch 500 data per transaksi
3. ✅ **Menjalankan rekonsiliasi** — membandingkan Internal vs Coretax
4. ✅ **Menampilkan hasil** jumlah data yang tersimpan

### 5.4. Format Template Internal

| Kolom | Contoh | Keterangan |
|-------|--------|------------|
| `Tanggal` | `2026-01-15` | Tanggal faktur |
| `No. Faktur Pajak` | `04002600000720252` | 17 digit nomor faktur |
| `Nama Penjual / Pembeli` | `ALEXINDO, PT` | Nama customer/supplier |
| `NPWP` | `01.001.888.5-431.000` | NPWP |
| `Barang` | `Kain` | Deskripsi barang |
| `Qty` | `100` | Jumlah barang |
| `Harga DPP` | `50000` | Harga satuan |
| `Nominal DPP` | `5000000` | Total DPP |
| `DPP` | `5000000` | Nilai DPP |
| `PPN` | `550000` | Nilai PPN |
| `DPP + PPN` | `5550000` | Total DPP + PPN |
| `Nota Jual` | `2601.00001-1` | Nomor nota penjualan |
| `STATUS` | `KELUARAN` / `MASUKAN` | Status faktur |
| `IS_UANG_MUKA` | `TRUE` / (kosong) | Tanda uang muka |
| `NOTA_UANG_MUKA` | `2601.00001-1` | Nota uang muka (jika pelunasan) |
| `DIPOTONG_DP` | `3000000` | Nilai potongan DP |
| `IS_RETUR` | `TRUE` / (kosong) | Tanda retur |
| `NOTA_ASAL` | `04002600000720252` | No faktur asli (jika retur) |

### 5.5. Format Template Coretax

| Kolom | Contoh | Keterangan |
|-------|--------|------------|
| `No.` | `1` | Nomor urut |
| `No. Faktur` | `04002600000720252` | 17 digit nomor faktur |
| `Tanggal` | `2026-01-15` | Tanggal faktur |
| `Referensi` | `INV/2026/001` | Referensi |
| `Penjual` | `CV MAJU JAYA` | Nama penjual |
| `NPWP Penjual` | `01.234.567.8-901.000` | NPWP penjual |
| `Pembeli` | `ALEXINDO, PT` | Nama pembeli |
| `NPWP Pembeli` | `01.001.888.5-431.000` | NPWP pembeli |
| `Status` | `KELUARAN` / `MASUKAN` | Status |
| `No. Item` | `1` | Nomor item |
| `Kode` | `BRG001` | Kode barang |
| `Nama Barang/Jasa` | `Kain` | Nama barang |
| `Harga Satuan` | `50000` | Harga satuan |
| `Qty` | `100` | Kuantitas |
| `Satuan` | `PCS` | Satuan |
| `Potongan` | `0` | Diskon |
| `Subtotal` | `5000000` | Subtotal (DPP) |
| `PPN (11%)` | `550000` | PPN 11% |
| `Total DPP+PPN` | `5550000` | Total |
| `PPnBM %` | `0` | PPnBM persen |
| `PPnBM Rp` | `0` | PPnBM rupiah |

---

## 6. Cara Upload Retur

### 6.1. Menu Retur

Klik menu **"Retur"** di sidebar untuk halaman upload retur.

### 6.2. Format File Retur

File retur menggunakan **template yang sama dengan Faktur Internal**, dengan tambahan kolom:

| Kolom | Isi |
|-------|-----|
| `IS_RETUR` | `TRUE` |
| `NOTA_ASAL` | No. Faktur asli yang diretur |
| `Nota Retur` | Nomor nota retur (bisa dibuat bebas, tidak harus 17 digit) |
| `STATUS` | `KELUARAN` (retur penjualan) atau `MASUKAN` (retur pembelian) |

### 6.3. Upload Retur

1. Klik menu **"Retur"**
2. Drag & drop file Excel retur
3. Klik **"Validasi & Preview"**
4. Klik **"Konfirmasi Upload"**

### 6.4. Catatan Retur

- Retur **mengurangi** total nilai transaksi di Rekap
- Data retur akan muncul di **Dashboard** pada bagian Monitoring Retur
- Untuk menghapus retur, gunakan tombol **"Hapus"** di Dashboard bagian Monitoring Retur

---

## 7. Dashboard

Halaman utama setelah login menampilkan ringkasan:

### 7.1. Kartu KPI

| Kartu | Warna | Keterangan |
|-------|-------|------------|
| **Total Faktur** | Biru | Jumlah seluruh faktur yang direkonsiliasi |
| **Match** | Hijau | Faktur yang cocok (selisih = 0) |
| **Ada Selisih** | Merah | Faktur yang memiliki selisih |
| **Pending Resolve** | Kuning | Faktur yang belum di-resolve |

### 7.2. Grafik

- **Grafik Garis** (Trend) — Tren rekonsiliasi per hari
- **Donut Chart** — Proporsi Match vs Selisih

### 7.3. Tabel Rekonsiliasi

Tabel detail semua faktur dengan informasi:

| Kolom | Keterangan |
|-------|------------|
| No. Faktur | Nomor faktur pajak |
| Tanggal | Tanggal faktur |
| Customer | Nama customer/supplier |
| DPP Internal | Nilai DPP dari data internal |
| PPN Internal | Nilai PPN dari data internal |
| DPP Coretax | Nilai DPP dari data coretax |
| PPN Coretax | Nilai PPN dari data coretax |
| Selisih DPP | Selisih DPP (Internal - Coretax) |
| Selisih PPN | Selisih PPN (Internal - Coretax) |
| Selisih Total | Total selisih (selisih DPP + selisih PPN) |
| Status | Warna: 🟢 Match, 🟡 Selisih < 1000, 🔴 Selisih ≥ 1000 |
| Aksi | Tombol hapus |

### 7.4. Klik Kartu KPI

- **Klik kartu "Ada Selisih"** → menampilkan semua faktur yang selisih
- **Klik kartu "Pending Resolve"** → menampilkan faktur yang pending

---

## 8. Rekap Customer / Supplier

### 8.1. Menu Rekap

Klik menu **"Rekap"** di sidebar.

### 8.2. Dua Tab

| Tab | Fungsi |
|-----|--------|
| **Customer** (Keluaran) | Rekap faktur KELUARAN per customer |
| **Supplier** (Masukan) | Rekap faktur MASUKAN per supplier |

### 8.3. Informasi per Customer/Supplier

- Nama & NPWP
- Jumlah faktur
- Total DPP, PPN, DPP+PPN
- Jumlah Match
- Jumlah Bermasalah (selisih)
- Status: 🟢 (0 selisih), 🟡 (ada selisih)

### 8.4. Detail Faktur

Klik pada nama customer/supplier untuk melihat daftar faktur mereka pada bulan tersebut (modal dengan fitur **search**).

---

## 9. Tracking Uang Muka

### 9.1. Dashboard

Di Dashboard terdapat bagian **"Tracking Faktur Uang Muka"** yang menampilkan:

| Informasi | Keterangan |
|-----------|------------|
| No. Faktur | Nomor faktur uang muka |
| Customer | Nama customer |
| Nota Jual | Nomor nota penjualan |
| Total Uang Muka | Nilai uang muka |
| Sudah Dipotong | Total yang sudah dipotong |
| Sisa | Sisa uang muka |
| Status | 🟢 LUNAS / 🟡 LUNAS SEBAGIAN / 🔴 BELUM LUNAS |

### 9.2. Cara Pengisian

Di file Excel Internal, isi kolom:

- `IS_UANG_MUKA` = `TRUE` — untuk faktur uang muka
- `NOTA_UANG_MUKA` = nomor nota penjualan — diisi pada faktur pelunasan (nota yang dipotong DP)
- `DIPOTONG_DP` = nilai potongan DP — diisi pada faktur pelunasan

### 9.3. Contoh

Faktur uang muka:
- `No. Faktur`: 04002600000720252
- `Nota Jual`: `2601.00001-1`
- `IS_UANG_MUKA`: `TRUE`
- `DPP + PPN`: Rp 5.000.000

Faktur pelunasan 1:
- `No. Faktur`: 04002600000720255
- `Nota Jual`: `2601.00005-1`
- `NOTA_UANG_MUKA`: `2601.00001-1`
- `DIPOTONG_DP`: 3000000
- `DPP + PPN`: 7.000.000 → nilai nota setelah dipotong DP = 4.000.000

Faktur pelunasan 2:
- `No. Faktur`: 04002600000720258
- `Nota Jual`: `2601.00008-1`
- `NOTA_UANG_MUKA`: `2601.00001-1`
- `DIPOTONG_DP`: 2000000
- `DPP + PPN`: 6.000.000 → nilai nota setelah dipotong DP = 4.000.000

Sisa uang muka: 5.000.000 - 3.000.000 - 2.000.000 = **LUNAS** ✅

---

## 10. Monitoring Retur

### 10.1. Dashboard

Di Dashboard terdapat bagian **"Monitoring Retur Penjualan & Pembelian"** yang menampilkan:

- No. Faktur Asli
- Nama Customer/Supplier
- Nilai Awal
- Total Retur
- Nilai Setelah Retur
- Detail retur (Nota Retur & Nilai)

### 10.2. Hapus Retur

Gunakan tombol **"Hapus"** pada setiap item retur di Dashboard.

---

## 11. Statistik

Klik menu **"Statistik"** di sidebar untuk melihat:

- Ringkasan numerik (Total, Match, Selisih, Match Rate, Rata-rata Selisih)
- Tren harian/bulanan dalam bentuk grafik
- Filter berdasarkan tanggal

---

## 12. Filter Tanggal - Bulan - Tahun

### 12.1. Filter di Dashboard, Rekap, & Statistik

Terdapat filter dropdown:

| Filter | Pilihan |
|--------|---------|
| **Bulan** | Januari - Desember |
| **Tahun** | 2024, 2025, 2026, ... |

### 12.2. Cara Penggunaan

1. Pilih **Bulan** (misal: Maret)
2. Pilih **Tahun** (misal: 2026)
3. Data akan otomatis berubah sesuai filter
4. Pilih **"Semua"** untuk menampilkan seluruh data

---

## 13. Ekspor Data (Excel / PDF)

### 13.1. Ekspor Excel

1. Di Dashboard, klik tombol **"Export Excel"**
2. File akan terdownload dalam format `.xlsx` multi-sheet

### 13.2. Ekspor PDF

Tersedia opsi ekspor PDF untuk laporan detail dan laporan ringkasan.

---

## 14. Format Template Excel

### 14.1. Download Template

1. Buka halaman **Upload**
2. Klik tombol **"Template Internal"** untuk mendownload template Faktur Internal
3. Klik tombol **"Template Coretax"** untuk mendownload template Faktur Coretax

### 14.2. Aturan Pengisian

- **Tanggal**: Format `YYYY-MM-DD` atau serial number Excel
- **Angka**: Gunakan angka tanpa format mata uang (contoh: `5000000`, bukan `Rp 5.000.000`)
- **STATUS**: `KELUARAN` atau `MASUKAN` (huruf besar)
- **IS_UANG_MUKA**: `TRUE` jika faktur uang muka, kosongkan jika tidak
- **IS_RETUR**: `TRUE` jika faktur retur, kosongkan jika tidak
- **No. Faktur Pajak**: 17 digit angka (kecuali retur, bisa bebas)

---

## 15. Pemecahan Masalah Umum

### Masalah: "Aplikasi tidak bisa diakses"

**Solusi:**
1. Buka Terminal, jalankan `cd C:\project\tims`
2. Jalankan `pm2 list` untuk cek status
3. Jika ada service yang **stopped**, jalankan:
   ```bash
   pm2 start tims-api
   pm2 start tims-web
   ```
4. Pastikan http://localhost:3000 bisa diakses di browser

### Masalah: "Upload gagal"

**Solusi:**
1. Pastikan format Excel sesuai template (cek nama kolom)
2. Pastikan **No. Faktur** 17 digit (kecuali untuk retur)
3. Pastikan **DPP** dan **PPN** adalah angka (bukan format Rp)
4. Cek ukuran file tidak lebih dari **100 MB**

### Masalah: "Data tidak muncul di Dashboard"

**Solusi:**
1. Cek apakah backend berjalan: `pm2 list` (tims-api harus **online**)
2. Refresh halaman Dashboard (F5)
3. Cek apakah ada filter bulan/tahun yang aktif

### Masalah: "Token tidak valid / kadaluarsa"

**Solusi:**
1. Login ulang di http://localhost:3000/login
2. Jika masih bermasalah, clear cache browser

### Masalah: "PM2 service restart terus-menerus"

**Solusi:**
1. Cek log error: `pm2 logs tims-api --lines 50 --nostream`
2. Restart service: `pm2 restart tims-api`
3. Jika masih bermasalah, kill proses di port 3001 lalu start ulang:
   ```bash
   netstat -ano | grep ":3001 "
   taskkill //F //PID [nomor_pid]
   pm2 start backend/dist/index.js --name tims-api
   ```

---

## 16. Cara Mematikan Aplikasi

### 16.1. Matikan Semua Service

```bash
pm2 stop all
```

### 16.2. Matikan Service Tertentu

```bash
pm2 stop tims-api    # Matikan backend saja
pm2 stop tims-web    # Matikan frontend saja
```

### 16.3. Hapus Service dari PM2

```bash
pm2 delete tims-api
pm2 delete tims-web
```

---

## Lampiran: Cheat Sheet Perintah

| Perintah | Fungsi |
|----------|--------|
| `pm2 list` | Lihat status semua service |
| `pm2 start tims-api` | Start backend |
| `pm2 start tims-web` | Start frontend |
| `pm2 stop tims-api` | Stop backend |
| `pm2 restart tims-api` | Restart backend |
| `pm2 logs tims-api` | Lihat log backend |
| `pm2 save` | Simpan konfigurasi |
| `pm2 resurrect` | Hidupkan semua service (setelah restart komputer) |
| `pm2 startup` | Daftarkan auto-start (Linux/Mac) |
| `pm2 stop all` | Matikan semua service |

---

**📅 Versi Dokumen**: v1.0 — Juni 2026  
**👤 Dibuat oleh**: Vincent Company  
**📧 Kontak**: [Tim IT / Tax Division]
