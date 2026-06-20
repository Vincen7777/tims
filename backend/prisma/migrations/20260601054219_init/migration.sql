-- CreateEnum
CREATE TYPE "Role" AS ENUM ('SYSTEM_ADMIN', 'TAX_MANAGER', 'TAX_ADMIN', 'CONTROLLER', 'VIEWER');

-- CreateEnum
CREATE TYPE "UploadType" AS ENUM ('INTERNAL', 'CORETAX', 'BOTH');

-- CreateEnum
CREATE TYPE "BatchStatus" AS ENUM ('PARSING', 'VALIDATING', 'SAVING', 'RECONCILING', 'DONE', 'ERROR');

-- CreateEnum
CREATE TYPE "FakturStatus" AS ENUM ('KELUARAN', 'MASUKAN');

-- CreateEnum
CREATE TYPE "StatusRekonsiliasi" AS ENUM ('MATCH', 'SELISIH_DPP', 'SELISIH_PPN', 'SELISIH_KEDUANYA', 'HANYA_INTERNAL', 'HANYA_CORETAX');

-- CreateEnum
CREATE TYPE "TimelineEventType" AS ENUM ('FAKTUR_DIUPLOAD_INTERNAL', 'FAKTUR_DIUPLOAD_CORETAX', 'REKONSILIASI_DILAKUKAN', 'SELISIH_TERDETEKSI', 'FAKTUR_DIFLAG', 'CATATAN_DITAMBAHKAN', 'REKONSILIASI_DIRESOLVE', 'DATA_DIUPDATE');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "username" VARCHAR(50) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "password" VARCHAR(255) NOT NULL,
    "nama" VARCHAR(255) NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'VIEWER',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "upload_batches" (
    "id" UUID NOT NULL,
    "nama" VARCHAR(255) NOT NULL,
    "tipe" "UploadType" NOT NULL,
    "status" "BatchStatus" NOT NULL DEFAULT 'PARSING',
    "file_name" VARCHAR(500),
    "file_path" VARCHAR(1000),
    "file_size" INTEGER,
    "row_count" INTEGER,
    "error_log" JSONB,
    "uploaded_by" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "upload_batches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "faktur_internal" (
    "id" UUID NOT NULL,
    "tanggal" DATE NOT NULL,
    "no_faktur" VARCHAR(30) NOT NULL,
    "nama_customer" VARCHAR(255) NOT NULL,
    "npwp" VARCHAR(25) NOT NULL,
    "barang" TEXT,
    "qty" DECIMAL(15,2),
    "harga_dpp" DECIMAL(18,2),
    "nominal_dpp" DECIMAL(18,2),
    "dpp" DECIMAL(18,2) NOT NULL,
    "ppn" DECIMAL(18,2) NOT NULL,
    "dpp_ppn" DECIMAL(18,2) NOT NULL,
    "nota_jual" VARCHAR(50),
    "status" "FakturStatus" NOT NULL,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "upload_batch_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "faktur_internal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "faktur_coretax" (
    "id" UUID NOT NULL,
    "no_faktur" VARCHAR(30) NOT NULL,
    "tanggal" VARCHAR(20),
    "referensi" VARCHAR(50),
    "penjual" VARCHAR(255),
    "npwp_penjual" VARCHAR(25),
    "pembeli" VARCHAR(255),
    "npwp_pembeli" VARCHAR(25),
    "status" VARCHAR(20),
    "nama_barang" TEXT,
    "harga_satuan" DECIMAL(18,2),
    "qty" DECIMAL(15,2),
    "potongan" DECIMAL(18,2),
    "subtotal" DECIMAL(18,2),
    "ppn_11" DECIMAL(18,2),
    "total_dpp_ppn" DECIMAL(18,2),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "upload_batch_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "faktur_coretax_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rekonsiliasi" (
    "id" UUID NOT NULL,
    "no_faktur" VARCHAR(30) NOT NULL,
    "internal_id" UUID,
    "coretax_id" UUID,
    "status_rekonsiliasi" "StatusRekonsiliasi" NOT NULL,
    "selisih_dpp" DECIMAL(18,2),
    "selisih_ppn" DECIMAL(18,2),
    "selisih_total" DECIMAL(18,2),
    "catatan" TEXT,
    "flagged_by" UUID,
    "flagged_at" TIMESTAMP(3),
    "resolved_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rekonsiliasi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "timeline_logs" (
    "id" UUID NOT NULL,
    "rekonsiliasi_id" UUID NOT NULL,
    "no_faktur" VARCHAR(30) NOT NULL,
    "event_type" "TimelineEventType" NOT NULL,
    "deskripsi" TEXT,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "timeline_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "faktur_internal_no_faktur_key" ON "faktur_internal"("no_faktur");

-- CreateIndex
CREATE INDEX "rekonsiliasi_no_faktur_idx" ON "rekonsiliasi"("no_faktur");

-- CreateIndex
CREATE INDEX "rekonsiliasi_status_rekonsiliasi_idx" ON "rekonsiliasi"("status_rekonsiliasi");

-- CreateIndex
CREATE INDEX "rekonsiliasi_created_at_idx" ON "rekonsiliasi"("created_at");

-- CreateIndex
CREATE INDEX "timeline_logs_no_faktur_idx" ON "timeline_logs"("no_faktur");

-- CreateIndex
CREATE INDEX "timeline_logs_created_at_idx" ON "timeline_logs"("created_at");

-- AddForeignKey
ALTER TABLE "upload_batches" ADD CONSTRAINT "upload_batches_uploaded_by_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "faktur_internal" ADD CONSTRAINT "faktur_internal_upload_batch_id_fkey" FOREIGN KEY ("upload_batch_id") REFERENCES "upload_batches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "faktur_coretax" ADD CONSTRAINT "faktur_coretax_upload_batch_id_fkey" FOREIGN KEY ("upload_batch_id") REFERENCES "upload_batches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rekonsiliasi" ADD CONSTRAINT "rekonsiliasi_internal_id_fkey" FOREIGN KEY ("internal_id") REFERENCES "faktur_internal"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rekonsiliasi" ADD CONSTRAINT "rekonsiliasi_coretax_id_fkey" FOREIGN KEY ("coretax_id") REFERENCES "faktur_coretax"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rekonsiliasi" ADD CONSTRAINT "rekonsiliasi_flagged_by_fkey" FOREIGN KEY ("flagged_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timeline_logs" ADD CONSTRAINT "timeline_logs_rekonsiliasi_id_fkey" FOREIGN KEY ("rekonsiliasi_id") REFERENCES "rekonsiliasi"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
