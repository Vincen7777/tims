# PRODUCT REQUIREMENTS DOCUMENT

## Sistem Monitoring Faktur Pajak

### Internal vs. Coretax Reconciliation Dashboard

**Versi 1.0** | **Juni 2026** | **KONFIDENSIAL – INTERNAL USE ONLY**

---

### Informasi Produk

| Atribut            | Detail                               |
| :----------------- | :----------------------------------- |
| **Produk**         | Tax Invoice Monitoring System (TIMS) |
| **Owner**          | Finance & Tax Division               |
| **Tech Lead**      | Engineering Team                     |
| **Status**         | Draft — Untuk Review                 |
| **Platform**       | Web App (React + Node.js)            |
| **Target Release** | Q3 2026                              |

---

## 1. Ringkasan Eksekutif

Sistem Monitoring Faktur Pajak (Tax Invoice Monitoring System / TIMS) adalah aplikasi web internal yang dirancang untuk menyelesaikan permasalahan rekonsiliasi antara data faktur pajak yang dicatat secara internal oleh perusahaan dengan data yang tercatat di sistem Coretax DJP (Direktorat Jenderal Pajak).

Dokumen ini merupakan Product Requirements Document (PRD) yang mendefinisikan secara eksplisit seluruh kebutuhan fungsional, non-fungsional, arsitektur teknis, komponen UI, aturan bisnis, dan instruksi eksekusi untuk membangun TIMS versi 1.0.

**🎯 Tujuan Utama Produk:**

- Memvisualisasikan selisih (discrepancy) antara Faktur Pajak Internal dan Coretax secara real-time.
- Menyediakan tracking timeline kapan faktur dibuat, diproses, dan divalidasi.
- Menghasilkan rekap customer (Keluaran) dan supplier (Masukan) yang dapat diekspor.
- Mempercepat identifikasi error pajak sebelum dilaporkan ke DJP.
- Memberikan audit trail lengkap untuk compliance dan pemeriksaan pajak.

---

## 2. Peran & Persona Pengguna

Sistem ini dirancang untuk melayani empat peran utama dengan hak akses yang berbeda-beda.

### 2.1 Role Matrix

| Role                   | Persona                                                       | Hak Akses               | Prioritas Fitur                            |
| :--------------------- | :------------------------------------------------------------ | :---------------------- | :----------------------------------------- |
| **Tax Admin**          | Staff pajak harian yang menginput dan memantau faktur         | Read + Upload + Flag    | Dashboard, Upload, Search, Detail Faktur   |
| **Tax Manager**        | Kepala divisi pajak yang mereview dan menyetujui rekonsiliasi | Read + Approve + Export | Dashboard, Rekap, Export, Alert Management |
| **Finance Controller** | CFO / Controller yang memantau eksposur pajak perusahaan      | Read-only + Export      | Dashboard Overview, Statistik, Export PDF  |
| **System Admin**       | IT admin yang mengelola user, konfigurasi, dan integrasi data | Full Access + Settings  | User Management, Import Config, Log System |

### 2.2 User Stories Per Role

**Tax Admin**

- Sebagai Tax Admin, saya ingin meng-upload file Excel faktur internal agar sistem dapat membandingkannya dengan data Coretax secara otomatis.
- Sebagai Tax Admin, saya ingin melihat selisih DPP dan PPN per faktur agar saya dapat mengidentifikasi faktur mana yang perlu dikoreksi.
- Sebagai Tax Admin, saya ingin mencari faktur berdasarkan nomor, nama customer, atau tanggal agar saya tidak perlu scroll seluruh tabel.
- Sebagai Tax Admin, saya ingin memberi flag/komentar pada faktur bermasalah agar Tax Manager dapat segera mereview.

**Tax Manager**

- Sebagai Tax Manager, saya ingin melihat dashboard ringkasan jumlah faktur match vs. tidak match agar saya tahu kondisi rekonsiliasi bulan ini.
- Sebagai Tax Manager, saya ingin mengekspor rekap customer dan supplier ke Excel/PDF agar dapat dilampirkan dalam laporan bulanan.
- Sebagai Tax Manager, saya ingin menerima notifikasi/alert ketika ada selisih yang melebihi threshold tertentu (misal: > Rp 100.000) agar saya dapat bertindak cepat.

**Finance Controller**

- Sebagai Finance Controller, saya ingin melihat total nilai PPN Masukan dan Keluaran dalam satu tampilan agar saya dapat memantau posisi pajak perusahaan.
- Sebagai Finance Controller, saya ingin melihat tren rekonsiliasi bulan ke bulan agar saya dapat mengidentifikasi pola error yang berulang.

---

## 3. Arsitektur Sistem

### 3.1 Tech Stack

| Layer                  | Teknologi             | Versi    | Justifikasi                                                      |
| :--------------------- | :-------------------- | :------- | :--------------------------------------------------------------- |
| **Frontend Framework** | React                 | 18.x     | Component-based, ecosystem luas, cocok untuk dashboard real-time |
| **State Management**   | Zustand               | 4.x      | Ringan, tanpa boilerplate berlebihan vs Redux                    |
| **Styling**            | Tailwind CSS          | 3.4.x    | Utility-first, rapid development, konsistensi design             |
| **Data Visualization** | Recharts              | 2.x      | Deklaratif, mudah integrasi dengan React, mendukung responsive   |
| **Table Component**    | TanStack Table        | 8.x      | Fitur sorting/filtering/pagination bawaan, headless              |
| **File Parsing**       | SheetJS (xlsx)        | 0.18.x   | Parse .xlsx client-side tanpa upload ke server                   |
| **Backend Runtime**    | Node.js + Express     | 20.x LTS | Ringan, cocok untuk REST API + file processing                   |
| **Database**           | PostgreSQL            | 15.x     | Relasional, cocok untuk data terstruktur faktur pajak            |
| **ORM**                | Prisma                | 5.x      | Type-safe, auto-migration, developer experience terbaik          |
| **Auth**               | NextAuth.js / JWT     | 4.x      | Role-based access control, session management                    |
| **File Storage**       | MinIO (S3-compatible) | Latest   | Self-hosted, penyimpanan file Excel upload                       |
| **Cache**              | Redis                 | 7.x      | Cache hasil rekonsiliasi berat, session store                    |
| **Export**             | ExcelJS + PDFKit      | Latest   | Export laporan ke .xlsx dan .pdf                                 |

### 3.2 Arsitektur High-Level

```text
┌─────────────────────────────────────────────────────────────┐
│                      BROWSER (React SPA)                    │
│  [Dashboard] [Upload] [Rekap] [Search] [Settings]           │
└──────────────────────┬──────────────────────────────────────┘
                       │ REST API (HTTPS)
┌──────────────────────▼──────────────────────────────────────┐
│                   API SERVER (Express.js)                   │
│  /api/faktur   /api/rekonsiliasi   /api/export   /api/auth  │
└──────┬──────────────┬──────────────────┬────────────────────┘
       │              │                  │
  ┌────▼───┐    ┌────▼────┐    ┌────────▼──────┐
  │Postgres│    │  Redis  │    │  MinIO        │
  │  DB    │    │  Cache  │    │  (File Store) │
  └────────┘    └─────────┘    └───────────────┘
```

### 3.3 Struktur Database

#### Tabel: `faktur_internal`

| Kolom           | Tipe           | Constraint                      | Deskripsi                                    |
| :-------------- | :------------- | :------------------------------ | :------------------------------------------- |
| id              | UUID           | PK, DEFAULT gen_random_uuid()   | Primary key                                  |
| tanggal         | DATE           | NOT NULL                        | Tanggal faktur (dari kolom "Tanggal" Excel)  |
| no_faktur       | VARCHAR(30)    | UNIQUE, NOT NULL                | Nomor faktur pajak 17 digit                  |
| nama_customer   | VARCHAR(255)   | NOT NULL                        | Nama customer/supplier                       |
| npwp            | VARCHAR(25)    | NOT NULL                        | NPWP dalam format XX.XXX.XXX.X-XXX.XXX       |
| barang          | TEXT           |                                 | Deskripsi barang/jasa                        |
| qty             | DECIMAL(15,2)  |                                 | Kuantitas                                    |
| harga_dpp       | DECIMAL(18,2)  |                                 | Harga satuan DPP                             |
| nominal_dpp     | DECIMAL(18,2)  |                                 | Total DPP (qty × harga_dpp)                  |
| dpp             | DECIMAL(18,2)  | NOT NULL                        | Dasar Pengenaan Pajak                        |
| ppn             | DECIMAL(18,2)  | NOT NULL                        | Pajak Pertambahan Nilai                      |
| dpp_ppn         | DECIMAL(18,2)  | NOT NULL                        | Total DPP + PPN                              |
| nota_jual       | VARCHAR(50)    |                                 | Nomor nota penjualan/referensi internal      |
| status          | ENUM           | NOT NULL ('KELUARAN','MASUKAN') | Jenis faktur pajak                           |
| upload_batch_id | UUID           | FK → upload_batches             | Referensi batch upload                       |
| created_at      | TIMESTAMP      | DEFAULT NOW()                   | Waktu record dibuat di sistem                |

#### Tabel: `faktur_coretax`

| Kolom           | Tipe           | Constraint | Deskripsi                                          |
| :-------------- | :------------- | :--------- | :------------------------------------------------- |
| id              | UUID           | PK         | Primary key                                        |
| no_faktur       | VARCHAR(30)    | NOT NULL   | Nomor faktur (join key dengan internal)            |
| tanggal         | VARCHAR(20)    |            | Tanggal sebagai string (format Coretax)            |
| referensi       | VARCHAR(50)    |            | No. referensi/nota dari Coretax                    |
| penjual         | VARCHAR(255)   |            | Nama penjual                                       |
| npwp_penjual    | VARCHAR(25)    |            | NPWP penjual (format Coretax: XX.XXX.XXX.X-XXX.XXXX) |
| pembeli         | VARCHAR(255)   |            | Nama pembeli                                       |
| npwp_pembeli    | VARCHAR(25)    |            | NPWP pembeli                                       |
| status          | VARCHAR(20)    |            | Status faktur di Coretax                           |
| nama_barang     | TEXT           |            | Nama barang/jasa di Coretax                        |
| harga_satuan    | DECIMAL(18,2)  |            | Harga satuan di Coretax                            |
| qty             | DECIMAL(15,2)  |            | Kuantitas di Coretax                               |
| potongan        | DECIMAL(18,2)  |            | Potongan/diskon                                    |
| subtotal        | DECIMAL(18,2)  |            | Subtotal sebelum PPN                               |
| ppn_11          | DECIMAL(18,2)  |            | PPN 11% dari Coretax                               |
| total_dpp_ppn   | DECIMAL(18,2)  |            | Total DPP+PPN di Coretax                           |
| upload_batch_id | UUID           | FK         | Referensi batch upload                             |
| created_at      | TIMESTAMP      | DEFAULT NOW() | Waktu record dibuat                             |

#### Tabel: `rekonsiliasi`

| Kolom                | Tipe           | Deskripsi                                                                                                      |
| :------------------- | :------------- | :------------------------------------------------------------------------------------------------------------- |
| id                   | UUID           | Primary key                                                                                                    |
| no_faktur            | VARCHAR(30)    | Nomor faktur (foreign key logis ke kedua tabel)                                                                |
| internal_id          | UUID           | FK → faktur_internal.id (nullable jika hanya ada di Coretax)                                                  |
| coretax_id           | UUID           | FK → faktur_coretax.id (nullable jika hanya ada di Internal)                                                  |
| status_rekonsiliasi  | ENUM           | ('MATCH','SELISIH_DPP','SELISIH_PPN','SELISIH_KEDUANYA','HANYA_INTERNAL','HANYA_CORETAX') — Hasil rekonsiliasi otomatis |
| selisih_dpp          | DECIMAL(18,2)  | DPP Internal − DPP Coretax (bisa negatif)                                                                     |
| selisih_ppn          | DECIMAL(18,2)  | PPN Internal − PPN Coretax (bisa negatif)                                                                     |
| selisih_total        | DECIMAL(18,2)  | Total selisih DPP+PPN                                                                                          |
| catatan              | TEXT           | Catatan manual dari Tax Admin/Manager                                                                          |
| flagged_by           | UUID           | FK → users.id, user yang memflag                                                                               |
| flagged_at           | TIMESTAMP      | Waktu diflag                                                                                                   |
| resolved_at          | TIMESTAMP      | Waktu selisih diselesaikan                                                                                     |
| created_at           | TIMESTAMP      | Waktu rekonsiliasi dihitung                                                                                    |
| updated_at           | TIMESTAMP      | Waktu terakhir diupdate                                                                                        |

---

## 4. Komponen UI — Dashboard Utama

Dashboard adalah halaman utama setelah login. Dirancang mengikuti prinsip "information density without clutter" — semua KPI kritis terlihat di atas fold tanpa scroll.

### 4.1 Layout Grid Dashboard

📐 **Spesifikasi Layout**

- Grid: 12 kolom, gap 24px (desktop), 4 kolom (tablet), 1 kolom (mobile)
- Sidebar: 240px fixed (desktop), collapsible (tablet/mobile)
- Content area: `calc(100vw - 240px - 48px padding)`
- Header: 64px fixed top, z-index: 50
- Background: `#F9FAFB` (abu-abu sangat terang), Card: `#FFFFFF` dengan `shadow-sm`

### 4.2 KPI Cards — Baris Pertama (4 Kartu)

| Kartu             | Nilai Ditampilkan                              | Sub-teks                           | Warna Indikator                           | Posisi Grid |
| :---------------- | :--------------------------------------------- | :--------------------------------- | :---------------------------------------- | :---------- |
| Total Faktur      | COUNT(rekonsiliasi)                            | Internal + Coretax bulan ini       | Biru (#1A56DB)                            | Col 1-3     |
| Faktur Match      | COUNT WHERE status=MATCH                       | % dari total + delta vs bulan lalu | Hijau (#059669)                           | Col 4-6     |
| Total Selisih     | SUM(ABS(selisih_total))                        | Dalam Rupiah, highlight jika > threshold | Kuning jika normal, Merah jika > 1jt | Col 7-9     |
| Pending Resolve   | COUNT WHERE resolved_at IS NULL AND status≠MATCH | Jumlah faktur bermasalah belum resolved | Merah (#DC2626)                      | Col 10-12   |

### 4.3 Chart Section — Baris Kedua

#### 4.3.1 Chart: Timeline Pembuatan Faktur (Col 1-8)

- **Tipe:** Stacked Bar Chart (Recharts `BarChart`)
- **X-axis:** Tanggal (per hari atau per minggu, toggle switch)
- **Y-axis:** Jumlah faktur
- **Stack 1 (Biru):** Faktur KELUARAN
- **Stack 2 (Oranye):** Faktur MASUKAN
- **Overlay line (Abu-abu):** Jumlah faktur Coretax pada tanggal yang sama
- **Tooltip:** Hover menampilkan breakdown + selisih antara Internal vs Coretax pada tanggal tersebut
- **Interaktif:** Klik bar → filter tabel di bawah ke tanggal tersebut

#### 4.3.2 Chart: Distribusi Status Rekonsiliasi (Col 9-12)

- **Tipe:** Donut Chart (Recharts `PieChart`)
- **Segment:** MATCH (hijau), SELISIH_DPP (kuning), SELISIH_PPN (oranye), SELISIH_KEDUANYA (merah), HANYA_INTERNAL (biru muda), HANYA_CORETAX (ungu)
- **Center label:** Total faktur dan persentase match
- **Legend** di bawah chart dengan warna dan count

### 4.4 Tabel Utama Rekonsiliasi (Full Width)

**Kolom Tabel (TanStack Table)**

| #  | Nama Kolom            | Tipe Data | Sortable | Filterable           | Keterangan                              |
| :- | :-------------------- | :-------- | :------: | :------------------- | :-------------------------------------- |
| 1  | No. Faktur            | String    | ✓        | ✓ (exact + partial)  | Link ke halaman detail faktur           |
| 2  | Tanggal Internal      | Date      | ✓        | ✓ (date range picker)| Tanggal dari data internal              |
| 3  | Tanggal Coretax       | String    | ✓        | ✓ (date range)       | Tanggal dari data Coretax               |
| 4  | Nama Customer/Supplier| String    | ✓        | ✓ (partial match)    | Nama pihak lawan transaksi              |
| 5  | Status                | Enum      | –        | ✓ (multi-select)     | KELUARAN / MASUKAN badge berwarna       |
| 6  | DPP Internal          | Currency  | ✓        | ✓ (range)            | Format Rp X.XXX.XXX                     |
| 7  | DPP Coretax           | Currency  | ✓        | ✓ (range)            | Format Rp X.XXX.XXX                     |
| 8  | Selisih DPP           | Currency  | ✓        | ✓ (range + positif/negatif) | Merah jika selisih, Hijau jika 0 |
| 9  | PPN Internal          | Currency  | ✓        | ✓ (range)            | Format Rp X.XXX                         |
| 10 | PPN Coretax           | Currency  | ✓        | ✓ (range)            | Format Rp X.XXX                         |
| 11 | Selisih PPN           | Currency  | ✓        | ✓ (range)            | Merah jika selisih, Hijau jika 0        |
| 12 | Status Rekonsiliasi   | Enum      | ✓        | ✓ (multi-select)     | Badge berwarna: MATCH/SELISIH/dst       |
| 13 | Aksi                  | –         | –        | –                    | Tombol: Detail \| Flag \| Resolve       |

**Fitur Tabel Tambahan:**

- **Pagination:** 25 / 50 / 100 rows per halaman, dengan total count.
- **Column visibility toggle:** user dapat menyembunyikan kolom yang tidak perlu.
- **Row selection:** checkbox untuk bulk action (export, bulk flag, bulk resolve).
- **Sticky header** saat scroll vertikal.
- **Row highlight:** baris dengan selisih > Rp 0 diberi background kuning terang (`#FEF3C7`).
- **Row highlight:** baris dengan status HANYA_INTERNAL atau HANYA_CORETAX diberi background merah muda (`#FEE2E2`).

---

## 5. Fitur Pencarian & Filter

### 5.1 Global Search Bar

- **Posisi:** Fixed di header, lebar 400px (desktop), full-width (mobile)
- **Placeholder:** "Cari nomor faktur, nama customer, NPWP..."

⚙️ **Aturan Teknis Search**

- **Implementasi:** Full-text search PostgreSQL dengan `tsvector` pada kolom: `no_faktur`, `nama_customer`, `npwp`, `nota_jual`
- **Minimum karakter** untuk trigger search: 3 karakter
- **Debounce:** 300ms setelah user berhenti mengetik
- Hasil muncul dalam dropdown overlay (max 10 item, dengan "Lihat semua" jika > 10)
- Setiap hasil menampilkan: No. Faktur (bold), Nama Customer, Tanggal, Status badge
- **Keyboard navigation:** Arrow up/down untuk navigasi, Enter untuk select, Escape untuk tutup
- **Search history:** Simpan 5 pencarian terakhir di localStorage (bukan server)

### 5.2 Advanced Filter Panel

Tombol "Filter Lanjutan" di sebelah kanan search bar. Klik membuka panel filter (slide-in dari kanan, 320px width).

| Filter                 | Komponen UI                        | Tipe Operasi              | Nilai Default              |
| :--------------------- | :--------------------------------- | :------------------------ | :------------------------- |
| Rentang Tanggal        | DateRangePicker (react-day-picker) | BETWEEN                   | Bulan berjalan (1st–today) |
| Status Faktur          | Multi-select Checkbox              | IN (KELUARAN, MASUKAN, ALL) | ALL                      |
| Status Rekonsiliasi    | Multi-select Badge                 | IN (enum values)          | ALL                        |
| Nama Customer/Supplier | Autocomplete dari DB               | ILIKE %value%             | (kosong)                   |
| NPWP                   | Text input dengan mask XX.XXX.XXX.X-XXX.XXX | LIKE value%      | (kosong)                   |
| Rentang DPP            | Dual range slider + number input   | BETWEEN min AND max       | Min: 0, Max: no limit      |
| Hanya Berselisih       | Toggle switch                      | WHERE ABS(selisih_total) > 0 | OFF                     |
| Hanya Belum Resolved   | Toggle switch                      | WHERE resolved_at IS NULL | OFF                        |
| Upload Batch           | Dropdown pilih batch               | = batch_id                | ALL (semua batch)          |

Tombol di bagian bawah panel filter: **[Terapkan Filter]** (biru) | **[Reset Semua]** (abu-abu).

Active filter chips ditampilkan di bawah search bar, dapat dihapus satu per satu dengan tombol ×.

---

## 6. Fitur Upload & Rekonsiliasi Otomatis

### 6.1 Halaman Upload

**URL:** `/upload` | **Akses:** Tax Admin, Tax Manager, System Admin

#### 6.1.1 Upload Flow

1. User memilih "Upload Faktur Baru" dari sidebar.
2. Halaman upload menampilkan dua zona drag-and-drop:
   - **Zona 1 — "Faktur Internal":** Menerima `.xlsx`, `.xls`, `.csv`
   - **Zona 2 — "Faktur Coretax":** Menerima `.xlsx`, `.xls`, `.csv`
3. User dapat upload kedua file sekaligus atau hanya satu (untuk update data).
4. Klik tombol **[Validasi & Preview]** → sistem menganalisis file tanpa menyimpan.
5. Preview menampilkan: jumlah baris terdeteksi, preview 5 baris pertama, mapping kolom otomatis.
6. Jika mapping gagal (kolom tidak dikenali), tampilkan dialog "Column Mapping" untuk mapping manual.
7. User klik **[Konfirmasi Upload & Rekonsiliasi]** → data disimpan dan rekonsiliasi dijalankan.
8. Progress bar menampilkan status: **Parsing → Validasi → Simpan → Rekonsiliasi → Selesai.**
9. Setelah selesai, redirect ke dashboard dengan filter otomatis ke batch yang baru diupload.

#### 6.1.2 Validasi File Upload

⚠️ **Aturan Validasi**

- Ukuran file maksimum: **10 MB** per file
- Format diterima: `.xlsx`, `.xls`, `.csv`
- Kolom wajib Internal: `Tanggal`, `No. Faktur Pajak`, `Nama Customer`, `NPWP`, `DPP`, `PPN`, `STATUS`
- Kolom wajib Coretax: `No. Faktur`, `Tanggal`, `Pembeli/Penjual`, `NPWP Pembeli/Penjual`, `DPP (Subtotal)`, `PPN (11%)`
- Validasi format No. Faktur: 17 digit angka
- Validasi format NPWP: `XX.XXX.XXX.X-XXX.XXX` (15 digit)
- Validasi nilai numerik: DPP, PPN harus > 0
- Duplikasi No. Faktur dalam satu file: tampilkan warning, izinkan user memilih skip atau override

### 6.2 Engine Rekonsiliasi Otomatis

**Algoritma Rekonsiliasi (Pseudocode)**

```plaintext
FUNCTION reconcile(batch_id):
  internal_invoices = SELECT * FROM faktur_internal WHERE batch_id = ?
  coretax_invoices  = SELECT * FROM faktur_coretax  WHERE batch_id = ?

  FOR each invoice IN union(internal, coretax) BY no_faktur:
    IF exists_in_both:
      selisih_dpp = internal.dpp - coretax.subtotal
      selisih_ppn = internal.ppn - coretax.ppn_11

      IF selisih_dpp = 0 AND selisih_ppn = 0:
        status = MATCH
      ELIF selisih_dpp ≠ 0 AND selisih_ppn ≠ 0:
        status = SELISIH_KEDUANYA
      ELIF selisih_dpp ≠ 0:
        status = SELISIH_DPP
      ELSE:
        status = SELISIH_PPN

    ELIF exists_only_in_internal:
      status = HANYA_INTERNAL
    ELSE:
      status = HANYA_CORETAX

    INSERT INTO rekonsiliasi (no_faktur, status, selisih_dpp, selisih_ppn, ...)
  END FOR

  RETURN summary { total, match, selisih, hanya_internal, hanya_coretax }
```

**Aturan Toleransi Selisih**

| Kondisi                  | Threshold              | Status Sistem        | Tindakan Otomatis                                     |
| :----------------------- | :--------------------- | :------------------- | :---------------------------------------------------- |
| Selisih pembulatan PPN   | ≤ Rp 1                 | MATCH (dengan catatan)| Log warning "Pembulatan PPN terdeteksi"              |
| Selisih DPP kecil        | > Rp 1 dan ≤ Rp 100    | SELISIH_DPP          | Flag otomatis, notifikasi Tax Admin                   |
| Selisih DPP signifikan   | > Rp 100.000           | SELISIH_DPP          | Flag PRIORITAS TINGGI, notifikasi Tax Manager         |
| Faktur hanya di Internal | N/A                    | HANYA_INTERNAL       | Alert: "Faktur belum terdaftar di Coretax"            |
| Faktur hanya di Coretax  | N/A                    | HANYA_CORETAX        | Alert: "Faktur Coretax tidak ada di sistem internal"  |

---

## 7. Halaman Rekap Customer & Supplier

**URL:** `/rekap` | Dua tab: **[Customer (Keluaran)]** dan **[Supplier (Masukan)]**

### 7.1 Rekap Customer (Faktur Keluaran)

Data diagregasi dari `faktur_internal WHERE status = 'KELUARAN'`

| Kolom               | Perhitungan                                        | Format                |
| :------------------ | :------------------------------------------------- | :-------------------- |
| Nama Customer       | GROUP BY nama_customer                             | Text                  |
| NPWP                | NPWP terkait customer                              | XX.XXX.XXX.X-XXX.XXX  |
| Jumlah Faktur       | COUNT(no_faktur)                                   | Integer               |
| Total DPP           | SUM(dpp)                                           | Rp X.XXX.XXX.XXX      |
| Total PPN           | SUM(ppn)                                           | Rp X.XXX.XXX.XXX      |
| Total DPP+PPN       | SUM(dpp_ppn)                                       | Rp X.XXX.XXX.XXX      |
| Faktur Match        | COUNT WHERE rekonsiliasi.status = MATCH            | N / Total (badge hijau) |
| Faktur Bermasalah   | COUNT WHERE rekonsiliasi.status ≠ MATCH            | N (badge merah jika > 0) |
| Rata-rata Selisih   | AVG(ABS(selisih_total))                            | Rp X.XXX              |
| Aksi                | –                                                  | [Lihat Detail] [Export] |

### 7.2 Rekap Supplier (Faktur Masukan)

Struktur kolom identik dengan Rekap Customer, namun data dari `faktur WHERE status = 'MASUKAN'`. Nama kolom "Customer" diganti "Supplier", dan field NPWP merujuk ke NPWP penjual dari Coretax.

### 7.3 Summary Cards di Atas Tabel Rekap

- **Card 1:** Total customer/supplier unik
- **Card 2:** Total nilai transaksi (DPP+PPN) keseluruhan
- **Card 3:** Customer/Supplier dengan nilai transaksi terbesar (Top 1)
- **Card 4:** Customer/Supplier dengan selisih rekonsiliasi terbesar (perlu perhatian)

### 7.4 Drill-Down: Detail Per Customer/Supplier

Klik nama customer → halaman detail menampilkan:

- **Profil:** Nama, NPWP, jumlah faktur total, nilai total
- **Timeline chart:** nilai transaksi per bulan (line chart)
- **Tabel** semua faktur dari customer tersebut (reuse komponen tabel utama dengan filter preset)
- **Status rekonsiliasi** per faktur secara inline

---

## 8. Halaman Statistik & Analytics

**URL:** `/statistik` | Halaman dedicated untuk analisis mendalam.

### 8.1 Komponen Statistik yang Wajib Ada

| # | Komponen                              | Tipe Chart                    | Data Source                                         | Insight yang Diberikan                                            |
| :- | :----------------------------------- | :---------------------------- | :-------------------------------------------------- | :---------------------------------------------------------------- |
| 1 | Tren Nilai Faktur Bulanan             | Line Chart (dual axis)        | GROUP BY MONTH(tanggal)                             | Perbandingan nilai Internal vs Coretax per bulan                  |
| 2 | Top 10 Customer by Value             | Horizontal Bar Chart          | SUM(dpp_ppn) GROUP BY nama_customer LIMIT 10        | Customer dengan nilai transaksi terbesar                          |
| 3 | Top 10 Customer by Volume            | Horizontal Bar Chart          | COUNT(*) GROUP BY nama_customer LIMIT 10            | Customer dengan frekuensi faktur terbanyak                        |
| 4 | Distribusi Nilai Selisih             | Histogram / Box Plot          | Distribution of ABS(selisih_total)                  | Sebaran besarnya selisih — deteksi outlier                        |
| 5 | Akurasi Rekonsiliasi per Bulan       | Area Chart                    | match_count / total_count per month                 | Tren perbaikan atau penurunan akurasi                             |
| 6 | Faktur per Hari dalam Seminggu       | Heatmap Calendar              | COUNT(*) GROUP BY DAY_OF_WEEK, WEEK                 | Pola kerja — hari apa faktur paling banyak dibuat                 |
| 7 | Breakdown Status Rekonsiliasi per Customer | Stacked Bar (per customer) | JOIN rekonsiliasi + GROUP BY customer          | Customer mana yang paling sering bermasalah                       |
| 8 | PPN Masukan vs Keluaran              | Grouped Bar per Bulan         | SUM(ppn) GROUP BY status, month                     | Posisi PPN net perusahaan — potensi lebih bayar/kurang bayar      |

### 8.2 Summary Statistics Card

| Metric                    | Formula                                          | Keterangan                                                 |
| :------------------------ | :----------------------------------------------- | :--------------------------------------------------------- |
| Total Faktur Diproses      | COUNT(*) rekonsiliasi                            | All-time total sejak sistem digunakan                      |
| Match Rate                | COUNT(MATCH) / COUNT(*) × 100                   | Persentase faktur yang rekonsiliasi sempurna               |
| Rata-rata Selisih DPP     | AVG(ABS(selisih_dpp)) WHERE selisih_dpp ≠ 0     | Besarnya selisih DPP rata-rata saat ada perbedaan          |
| Total Eksposur Selisih    | SUM(ABS(selisih_total))                          | Total nilai yang perlu dikoreksi                           |
| Waktu Resolve Rata-rata   | AVG(resolved_at - created_at)                   | Rata-rata berapa lama faktur bermasalah diselesaikan        |
| Faktur Pending Terlama    | MAX(NOW() - created_at) WHERE resolved_at IS NULL | Alert jika faktur pending > 30 hari                      |

---

## 9. Fitur Tracking Timeline Faktur

### 9.1 Halaman Detail Faktur

**URL:** `/faktur/:no_faktur` | Diakses dari link di tabel utama.

**Layout Halaman Detail**

- **Header:** No. Faktur (besar), Status badge, tombol **[Flag] [Resolve] [Export PDF]**
- **Section kiri (60%):** Data faktur side-by-side Internal vs Coretax dalam tabel perbandingan
- **Section kanan (40%):** Timeline vertikal (activity log) + info selisih dalam box merah/hijau

**Komponen Perbandingan Side-by-Side**

| Field        | Nilai Internal  | Nilai Coretax | Selisih      | Status                          |
| :----------- | :-------------- | :------------ | :----------- | :------------------------------ |
| No. Faktur   | [value]         | [value]       | –            | Wajib sama                      |
| Tanggal      | [value]         | [value]       | [delta hari] | Highlight jika berbeda          |
| Nama Pihak   | [value]         | [value]       | –            | Highlight jika berbeda          |
| NPWP         | [value]         | [value]       | –            | Highlight jika berbeda (format beda) |
| DPP          | Rp [value]      | Rp [value]    | Rp [delta]   | Merah jika ≠ 0                  |
| PPN          | Rp [value]      | Rp [value]    | Rp [delta]   | Merah jika ≠ 0                  |
| Total DPP+PPN| Rp [value]      | Rp [value]    | Rp [delta]   | Merah jika ≠ 0                  |
| Status Faktur| [KELUARAN/MASUKAN] | [dari Coretax] | –         | Highlight jika berbeda          |

### 9.2 Timeline Activity Log

Setiap event pada faktur direkam dan ditampilkan sebagai timeline vertikal dengan ikon dan timestamp.

| Event                        | Trigger                   | Ikon | Warna    |
| :--------------------------- | :------------------------ | :--- | :------- |
| Faktur diunggah (Internal)   | INSERT faktur_internal    | 📤   | Biru     |
| Faktur diunggah (Coretax)    | INSERT faktur_coretax     | ☁️   | Ungu     |
| Rekonsiliasi dilakukan       | INSERT rekonsiliasi       | 🔄   | Abu-abu  |
| Selisih terdeteksi           | status ≠ MATCH            | ⚠️   | Kuning   |
| Faktur di-flag               | flagged_by IS SET         | 🚩   | Oranya   |
| Catatan ditambahkan          | UPDATE catatan            | 💬   | Biru muda|
| Rekonsiliasi di-resolve      | resolved_at IS SET        | ✅   | Hijau    |
| Data diupdate (re-upload)    | UPDATE faktur             | ✏️   | Abu-abu  |

---

## 10. Fitur Export & Pelaporan

### 10.1 Opsi Export yang Tersedia

| Format       | Scope                                     | Konten                                                                     | Tombol Akses                          |
| :----------- | :---------------------------------------- | :------------------------------------------------------------------------- | :------------------------------------ |
| Excel (.xlsx)| Tabel rekonsiliasi (sesuai filter aktif)  | Semua kolom tabel + sheet "Rekap Customer" + sheet "Rekap Supplier"        | Header tabel → [Export Excel]         |
| Excel (.xlsx)| Rekap Customer/Supplier                   | Summary aggregat per customer/supplier                                     | Halaman Rekap → [Export Excel]        |
| PDF (.pdf)   | Laporan Rekonsiliasi Bulanan              | Cover, KPI summary, chart (screenshot), tabel top 20 selisih terbesar     | Dashboard → [Generate Laporan PDF]    |
| CSV (.csv)   | Raw data faktur (Internal atau Coretax)   | Export data mentah untuk keperluan audit/backup                            | Halaman Upload History → [Export CSV] |
| PDF (.pdf)   | Detail satu faktur                        | Halaman perbandingan side-by-side + timeline                               | Halaman Detail Faktur → [Export PDF]  |

### 10.2 Struktur Laporan PDF Bulanan

1. **Cover:** Logo perusahaan, judul "Laporan Rekonsiliasi Faktur Pajak", periode, tanggal generate, nama generator
2. **Ringkasan Eksekutif:** KPI tabel (total faktur, match rate, total selisih, pending resolve)
3. **Grafik:** Chart tren bulanan + donut status rekonsiliasi (di-screenshot dari UI atau di-render server-side dengan Chart.js)
4. **Tabel 20 Faktur Selisih Terbesar:** diurutkan DESC by ABS(selisih_total)
5. **Rekap Customer Keluaran:** Tabel summary per customer
6. **Rekap Supplier Masukan:** Tabel summary per supplier
7. **Appendix:** Log Validasi dari upload batch terpilih
8. **Footer:** Nomor halaman, disclaimer "Dokumen ini bersifat konfidensial"

---

## 11. Spesifikasi API Endpoints

**Base URL:** `/api/v1` | **Authentication:** Bearer JWT token di header `Authorization`

| Method | Endpoint                        | Akses Role             | Query Params / Body                                                        | Response                                |
| :----- | :------------------------------ | :--------------------- | :------------------------------------------------------------------------- | :-------------------------------------- |
| GET    | /faktur                         | All                    | page, limit, search, date_from, date_to, status, rekonsiliasi_status, customer_id | Paginated list + total count      |
| GET    | /faktur/:no_faktur              | All                    | –                                                                          | Detail faktur + rekonsiliasi + timeline |
| POST   | /faktur/upload                  | Admin, Manager         | multipart/form-data: file_internal, file_coretax, batch_name               | batch_id, preview data, mapping result  |
| POST   | /faktur/upload/confirm          | Admin, Manager         | { batch_id, column_mapping }                                               | Job ID untuk tracking progress          |
| GET    | /rekonsiliasi                   | All                    | Sama dengan /faktur plus: selisih_min, selisih_max, flagged                | Paginated rekonsiliasi list             |
| PATCH  | /rekonsiliasi/:id/flag          | Admin, Manager         | { catatan: string }                                                        | Updated rekonsiliasi object             |
| PATCH  | /rekonsiliasi/:id/resolve       | Manager                | { catatan: string }                                                        | Updated rekonsiliasi with resolved_at   |
| GET    | /rekap/customer                 | All                    | date_from, date_to, search                                                 | Aggregated customer data                |
| GET    | /rekap/supplier                 | All                    | date_from, date_to, search                                                 | Aggregated supplier data                |
| GET    | /statistik/summary              | All                    | period (month/quarter/year)                                                | KPI metrics object                      |
| GET    | /statistik/tren                 | All                    | period, granularity (day/week/month)                                       | Array of time-series data points        |
| POST   | /export/excel                   | Admin, Manager, Controller | { type, filters, include_rekap }                                       | Binary .xlsx file stream                |
| POST   | /export/pdf                     | All                    | { type, period, filters }                                                  | Binary .pdf file stream                 |
| GET    | /upload/history                 | Admin, Manager         | page, limit                                                                | List of upload batches                  |
| GET    | /upload/:batch_id/status        | Admin, Manager         | –                                                                          | Job status: parsing/validating/saving/done/error |

---

## 12. Aturan Bisnis & Constraint

### 12.1 Aturan Nomor Faktur Pajak

📋 **Format No. Faktur Pajak (Sesuai Regulasi DJP)**

- **Panjang:** 17 digit angka
- **3 digit pertama:** Kode transaksi (040 = penyerahan kepada selain pemungut PPN)
- **Digit 4-5:** Kode status (00 = normal, 01 = pengganti)
- **Digit 6-7:** Tahun penerbitan (26 = 2026)
- **Digit 8-17:** Nomor urut (10 digit, dimulai dari 0000000001)
- **Contoh valid:** `04002600103586977`
- **Validasi regex:** `/^\d{17}$/`

### 12.2 Aturan Rekonsiliasi NPWP

NPWP di sistem Internal dan Coretax menggunakan format berbeda:

- **Internal:** `XX.XXX.XXX.X-XXX.XXX` (15 digit + 2 separator titik dan 1 separator strip)
- **Coretax:** `XX.XXX.XXX.X-XXX.XXXX` (16 digit terakhir — ada tambahan digit "0" di akhir)

**Normalisasi:** Sistem harus strip semua karakter non-digit sebelum join/compare NPWP.

Contoh: `"02.913.239.6-424.000"` = `"00291323964240000"` = `"00.291.323.9-642.4000"` setelah normalisasi.

### 12.3 Aturan PPN

- Tarif PPN efektif yang digunakan Coretax: **11%** (DPP Nilai Lain: 11/12 × Harga Jual, kemudian dikalikan 11%)
- Toleransi pembulatan PPN: ≤ Rp 1 dianggap MATCH dengan catatan "Pembulatan PPN"
- Faktur dengan keterangan "WARNING: PPN selisih Rp X.XX" dari Log Validasi Coretax harus di-flag otomatis

### 12.4 Aturan Data Retention

- Data faktur dan rekonsiliasi disimpan minimal **10 tahun** (sesuai UU KUP Pasal 28 ayat 11)
- Upload file (.xlsx) disimpan di MinIO selama **5 tahun**, kemudian dapat diarsipkan ke cold storage
- Activity log (timeline) **tidak boleh dihapus** — hanya boleh di-append
- **Soft delete:** faktur tidak boleh dihapus fisik, hanya ditandai `is_deleted = true`

---

## 13. Instruksi Eksekusi — Build Sequence

Ikuti urutan berikut secara ketat. Setiap fase harus selesai dan divalidasi sebelum lanjut ke fase berikutnya.

### FASE 1: Setup Infrastruktur & Boilerplate (Hari 1-2)

1. Inisialisasi monorepo: `/frontend` (Vite + React 18) dan `/backend` (Express + TypeScript)
2. Setup PostgreSQL lokal + Docker Compose (postgres, redis, minio services)
3. Jalankan: `npm create vite@latest frontend -- --template react-ts`
4. Install frontend deps: `npm install zustand @tanstack/react-table recharts react-day-picker xlsx tailwindcss lucide-react`
5. Install backend deps: `npm install express prisma @prisma/client jsonwebtoken multer exceljs pdfkit`
6. Inisialisasi Prisma: `npx prisma init` → Tulis semua model schema dari Section 3.3
7. Jalankan: `npx prisma migrate dev --name init`
8. Buat seed data: 50 faktur dummy dengan variasi status rekonsiliasi untuk development

### FASE 2: Backend API Core (Hari 3-6)

1. Buat middleware: `authMiddleware` (JWT verify + role check), `errorHandler`, `requestLogger`
2. Implementasi endpoint `/api/v1/faktur` (GET list dengan pagination + filter)
3. Implementasi endpoint `/api/v1/faktur/:no_faktur` (GET detail + timeline)
4. Implementasi upload handler: Multer config → SheetJS parse → validate columns → preview response
5. Implementasi rekonsiliasi engine (fungsi `reconcile()` dari Section 6.2)
6. Implementasi endpoint `/api/v1/rekap/customer` dan `/supplier` dengan aggregasi PostgreSQL
7. Implementasi endpoint `/api/v1/statistik/*` (summary + tren time-series)
8. Unit test: Rekonsiliasi engine dengan data dari file Excel sample yang sudah ada

### FASE 3: Frontend Core (Hari 7-12)

1. Setup routing: `react-router-dom v6` dengan layout wrapper (sidebar + header)
2. Buat komponen Sidebar dengan navigasi: Dashboard, Upload, Rekap, Statistik, Settings
3. Buat komponen Header dengan GlobalSearch (dengan debounce + dropdown hasil)
4. Halaman Dashboard: 4 KPI cards → Timeline Bar Chart → Donut Chart → Tabel Rekonsiliasi
5. Tabel Rekonsiliasi: TanStack Table dengan sorting, filtering, pagination, column toggle, row selection
6. Filter Panel: Implementasi semua 9 filter dari Section 5.2 dengan komponen UI yang sesuai
7. Halaman Upload: Dual drag-and-drop zone + preview + column mapping dialog + progress bar
8. Halaman Rekap: Dua tab Customer/Supplier dengan summary cards + tabel + drill-down
9. Halaman Statistik: 8 chart komponen dari Section 8.1
10. Halaman Detail Faktur: Side-by-side comparison + timeline vertical + flag/resolve actions

### FASE 4: Export & Polish (Hari 13-15)

1. Implementasi export Excel menggunakan ExcelJS: multi-sheet (rekonsiliasi + customer + supplier)
2. Implementasi export PDF laporan bulanan menggunakan PDFKit
3. Implementasi export PDF detail faktur
4. Responsive design: pastikan semua halaman berfungsi di tablet (768px) dan mobile (375px)
5. Loading states: skeleton loader untuk semua komponen yang fetch data
6. Error boundaries: tangkap error API dan tampilkan pesan yang informatif
7. Notifikasi toast: sukses upload, error upload, flag berhasil, resolve berhasil

### FASE 5: Testing & Deployment (Hari 16-18)

1. E2E test dengan Playwright: flow upload → rekonsiliasi → flag → resolve → export
2. Performance test: Tabel dengan 10.000 baris harus render < 2 detik (gunakan virtualization jika perlu: `react-window`)
3. Security audit: Pastikan semua endpoint protected, SQL injection prevention (Prisma), XSS prevention
4. Build production: `npm run build` untuk frontend, Docker image untuk backend
5. Deploy: Frontend ke static hosting (Nginx), Backend ke container (Docker + docker-compose)
6. Setup monitoring: Health check endpoint `/api/health`, basic logging ke file

---

## 14. Persyaratan Non-Fungsional

| Kategori        | Requirement                                             | Target Metrik                                    | Cara Verifikasi                             |
| :-------------- | :------------------------------------------------------ | :----------------------------------------------- | :------------------------------------------ |
| Performance     | Waktu load halaman dashboard (first contentful paint)   | < 2 detik pada koneksi 10 Mbps                   | Lighthouse CI score ≥ 80                    |
| Performance     | Response time API endpoint (P95)                        | < 500ms untuk query dengan filter                | Load test dengan k6 (100 concurrent users)  |
| Performance     | Rekonsiliasi 1000 faktur                                | < 10 detik total processing time                 | Benchmark test dengan data dummy            |
| Reliability     | Uptime sistem                                           | 99.5% (max downtime 3.6 jam/bulan)               | Monitoring uptime dengan healthcheck        |
| Security        | Semua komunikasi terenkripsi                            | HTTPS wajib di production                        | SSL Labs score A                            |
| Security        | Password policy                                         | Min 8 karakter, 1 huruf besar, 1 angka, 1 simbol | Validasi di frontend + backend             |
| Security        | Session timeout                                         | Auto logout setelah 4 jam inaktif                | JWT exp + sliding window                    |
| Scalability     | Concurrent users                                        | Mendukung 50 concurrent users tanpa degradasi    | Load test dengan k6                         |
| Usability       | Task completion rate                                    | > 90% user dapat upload & lihat rekonsiliasi tanpa training | Usability testing dengan 5 user   |
| Accessibility   | WCAG compliance                                         | Level AA minimum                                 | axe DevTools scan                           |
| Browser Support | Browser yang didukung                                   | Chrome 110+, Firefox 110+, Edge 110+, Safari 16+ | Cross-browser testing                       |
| Data Integrity  | Tidak ada data loss saat upload gagal                   | Transaction rollback pada error                  | Unit test rekonsiliasi engine               |

---

## 15. Design System & UI Guidelines

### 15.1 Palet Warna

| Nama           | Hex       | Penggunaan                                                  |
| :------------- | :-------- | :---------------------------------------------------------- |
| Primary Blue   | `#1A56DB` | CTA button, link, accent, border focus, badge "MATCH"       |
| Success Green  | `#059669` | Badge "MATCH", status positif, icon ceklis                  |
| Warning Yellow | `#D97706` | Selisih kecil, badge "WARNING", highlight row               |
| Danger Red     | `#DC2626` | Badge "SELISIH", error message, pending alert, angka negatif|
| Info Purple    | `#7C3AED` | Badge "HANYA CORETAX", statistik sekunder                   |
| Neutral 900    | `#111827` | Teks utama, heading                                         |
| Neutral 600    | `#4B5563` | Teks sekunder, label                                        |
| Neutral 300    | `#D1D5DB` | Border tabel, divider                                       |
| Neutral 50     | `#F9FAFB` | Background halaman                                          |
| White          | `#FFFFFF` | Background card                                             |

### 15.2 Tipografi

| Elemen               | Font             | Size          | Weight       | Contoh Penggunaan              |
| :------------------- | :--------------- | :------------ | :----------- | :----------------------------- |
| Page Title (H1)      | Inter            | 30px / 2rem   | 700 Bold     | "Dashboard Rekonsiliasi"       |
| Section Title (H2)   | Inter            | 24px / 1.5rem | 600 SemiBold | "KPI Bulan Ini"                |
| Card Title (H3)      | Inter            | 18px / 1.125rem | 600 SemiBold | "Total Faktur"               |
| Body Text            | Inter            | 14px / 0.875rem | 400 Regular | Deskripsi, label, konten tabel |
| KPI Value            | Inter            | 36px / 2.25rem | 700 Bold    | "1.234.567"                    |
| Badge / Label        | Inter            | 12px / 0.75rem | 500 Medium  | "KELUARAN", "MATCH"            |
| Monospace / Code     | JetBrains Mono   | 13px / 0.8rem  | 400 Regular | No. Faktur, NPWP, kode barang  |
| Timestamp            | Inter            | 12px / 0.75rem | 400 Regular | "09 Mar 2026, 14:32"           |

### 15.3 Komponen UI — Spesifikasi Badge Status

| Status             | Background | Text Color | Border    | Label Teks          |
| :----------------- | :--------- | :--------- | :-------- | :------------------ |
| MATCH              | `#ECFDF5`  | `#065F46`  | `#A7F3D0` | ✓ Match             |
| SELISIH_DPP        | `#FFFBEB`  | `#92400E`  | `#FDE68A` | ⚠ Selisih DPP      |
| SELISIH_PPN        | `#FFF7ED`  | `#9A3412`  | `#FDBA74` | ⚠ Selisih PPN      |
| SELISIH_KEDUANYA   | `#FEF2F2`  | `#991B1B`  | `#FECACA` | ✕ Selisih DPP+PPN  |
| HANYA_INTERNAL     | `#EFF6FF`  | `#1E40AF`  | `#BFDBFE` | → Hanya Internal    |
| HANYA_CORETAX      | `#F5F3FF`  | `#4C1D95`  | `#DDD6FE` | ← Hanya Coretax    |
| KELUARAN           | `#EFF6FF`  | `#1E40AF`  | `#BFDBFE` | ↑ Keluaran          |
| MASUKAN            | `#F0FDF4`  | `#14532D`  | `#BBF7D0` | ↓ Masukan           |

---

## 16. Appendix

### A. Struktur File Excel Internal — Spesifikasi Kolom

| Kolom | Header Asli       | Tipe   | Contoh Nilai                        | Catatan                                    |
| :---- | :---------------- | :----- | :---------------------------------- | :----------------------------------------- |
| A     | Tanggal           | Date   | 3/9/2026                            | Format tanggal Excel serial number atau string |
| B     | No. Faktur Pajak  | String | 04002600103586977                   | 17 digit, wajib unik dalam file            |
| C     | Nama Customer     | String | SAMUDERA MANDIRI SEJAHTERA, PT      | Nama lengkap termasuk badan hukum          |
| D     | NPWP              | String | 02.913.239.6-424.000                | Format standar DJP lama                    |
| E     | Barang            | String | ANGKA 5 / 2301 SAA MF L= 6.00      | Deskripsi barang/jasa                      |
| F     | Qty               | Number | 100                                 | Kuantitas, dapat desimal                   |
| G     | Harga DPP         | Number | 69924                               | Harga satuan sebelum PPN                   |
| H     | Nominal DPP       | Number | 6992400                             | Qty × Harga DPP                            |
| I     | DPP               | Number | 6992400                             | Dasar Pengenaan Pajak final                |
| J     | PPN               | Number | 769164                              | Pajak Pertambahan Nilai (11%)              |
| K     | DPP + PPN         | Number | 7761564                             | Total tagihan                              |
| L     | Nota Jual         | String | 2603.00233-1                        | Referensi dokumen internal                 |
| M     | STATUS            | String | KELUARAN                            | KELUARAN atau MASUKAN                      |

### B. Struktur File Excel Coretax — Spesifikasi Kolom

| Kolom | Header Asli        | Tipe   | Contoh Nilai                    | Catatan                              |
| :---- | :----------------- | :----- | :------------------------------ | :----------------------------------- |
| A     | No.                | Number | 1                               | Nomor urut baris                     |
| B     | No. Faktur         | String | 04002600103586977               | 17 digit, join key                   |
| C     | Tanggal            | String | 09 Maret 2026                   | Format teks Indonesia, perlu parse   |
| D     | Referensi          | String | 2603.00233-1                    | Nomor referensi nota/PO              |
| E     | Penjual            | String | SUKSES SESAMA                   | Nama perusahaan penjual              |
| F     | NPWP Penjual       | String | 00.199.260.5-400.8000           | Format Coretax (16 digit)            |
| G     | Pembeli            | String | SAMUDERA MANDIRI SEJAHTERA      | Nama perusahaan pembeli              |
| H     | NPWP Pembeli       | String | 00.291.323.9-642.4000           | Format Coretax (16 digit)            |
| I     | Status             | String | KELUARAN                        | Sama dengan internal                 |
| J     | No. Item           | Number | 1                               | Nomor item dalam faktur              |
| K     | Kode               | String | 760400                          | Kode barang/jasa                     |
| L     | Nama Barang/Jasa   | String | ANGKA 5 / 2301 SAA MF L= 6.00  | Deskripsi dari Coretax               |
| M     | Harga Satuan       | Number | 69924                           | Harga dari Coretax                   |
| N     | Qty                | Number | 100                             | Kuantitas                            |
| O     | Satuan             | String | Unit                            | Unit ukuran                          |
| P     | Potongan           | Number | 0                               | Diskon/potongan dalam Rp             |
| Q     | Subtotal           | Number | 6992400                         | DPP (setara dengan kolom I internal) |
| R     | PPN (11%)          | Number | 769164                          | PPN efektif 11%                      |
| S     | Total DPP+PPN      | Number | 7761564                         | Total tagihan di Coretax             |
| T     | PPnBM %            | Number | 0                               | Tarif PPnBM (0 jika tidak kena)      |
| U     | PPnBM Rp           | Number | 0                               | Nilai PPnBM dalam Rp                 |

### C. Glossary

| Istilah       | Definisi                                                                                                                                    |
| :------------ | :------------------------------------------------------------------------------------------------------------------------------------------ |
| Faktur Pajak  | Bukti pungutan pajak oleh Pengusaha Kena Pajak (PKP) yang melakukan penyerahan Barang Kena Pajak (BKP) atau Jasa Kena Pajak (JKP).          |
| Coretax       | Core Tax Administration System — sistem administrasi pajak terpadu yang dioperasikan oleh Direktorat Jenderal Pajak (DJP) Indonesia, mulai digunakan 2025. |
| DPP           | Dasar Pengenaan Pajak — nilai transaksi yang menjadi dasar perhitungan PPN.                                                                 |
| PPN           | Pajak Pertambahan Nilai — pajak yang dikenakan atas konsumsi BKP/JKP di dalam daerah pabean.                                               |
| Faktur Keluaran | Faktur pajak yang diterbitkan oleh PKP penjual kepada pembeli. Mencerminkan PPN yang dipungut.                                            |
| Faktur Masukan  | Faktur pajak yang diterima oleh PKP pembeli dari PKP penjual. Mencerminkan PPN yang dapat dikreditkan.                                    |
| NPWP          | Nomor Pokok Wajib Pajak — identitas pajak yang diberikan kepada setiap wajib pajak.                                                        |
| Rekonsiliasi  | Proses pencocokan dan penyelarasan data dari dua sumber berbeda (Internal vs Coretax) untuk memastikan keselarasan dan keakuratan data.     |
| Selisih / Discrepancy | Perbedaan nilai antara data faktur internal dengan data yang tercatat di Coretax DJP.                                             |
| TIMS          | Tax Invoice Monitoring System — nama sistem yang dibangun berdasarkan PRD ini.                                                              |
| Batch Upload  | Satu sesi upload yang berisi satu set file faktur (internal dan/atau Coretax) beserta metadata waktu dan user yang mengupload.              |
