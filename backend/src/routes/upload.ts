import { Router, Response, NextFunction } from "express";
import { authMiddleware, requireRole, AuthRequest } from "../middleware/auth";
import { upload } from "../utils/upload";
import { ApiError } from "../middleware/errorHandler";
import * as XLSX from "xlsx";
import { validateNoFaktur } from "../utils/validators";
import { prisma } from "../lib/prisma";
import { reconcileBatch } from "../services/reconciliationService";

const router = Router();

const INTERNAL_REQUIRED_COLS = [
  "Tanggal",
  "No. Faktur Pajak",
  "NPWP",
  "DPP",
  "PPN",
  "STATUS",
];
const CORETAX_REQUIRED_COLS = [
  "No. Faktur",
  "Tanggal",
  "Pembeli/Penjual",
  "NPWP Pembeli/Penjual",
  "DPP (Subtotal)",
  "PPN (11%)",
];

// Chunk size for batch database operations
const CHUNK_SIZE = 500;

function parseExcel(buffer: Buffer): {
  headers: string[];
  rows: Record<string, any>[];
} {
  const workbook = XLSX.read(buffer, { type: "buffer" });
  const data = XLSX.utils.sheet_to_json(
    workbook.Sheets[workbook.SheetNames[0]],
    { header: 1 },
  ) as any[][];
  if (data.length === 0) throw new ApiError(400, "File Excel kosong");
  const headers = data[0].map((h: any) => String(h || "").trim());
  const rows = data
    .slice(1)
    .map((row: any[]) => {
      const obj: Record<string, any> = {};
      headers.forEach((h, i) => {
        obj[h] = row[i] !== undefined ? row[i] : null;
      });
      return obj;
    })
    .filter((row) => row[headers[0]] !== null && row[headers[0]] !== "");
  return { headers, rows };
}

function validateColumns(headers: string[], required: string[]): string[] {
  return required.filter(
    (col) => !headers.some((h) => h.toLowerCase().includes(col.toLowerCase())),
  );
}

function chunkArray<T>(arr: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

function parseTanggal(raw: any): Date {
  const d =
    typeof raw === "number"
      ? new Date(Math.round((raw - 25569) * 86400 * 1000))
      : new Date(raw);
  return isNaN(d.getTime()) ? new Date() : d;
}

// POST /upload - Preview & validate
router.post(
  "/upload",
  authMiddleware,
  requireRole("TAX_ADMIN", "TAX_MANAGER", "SYSTEM_ADMIN"),
  upload.fields([
    { name: "file_internal", maxCount: 1 },
    { name: "file_coretax", maxCount: 1 },
  ]),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const files = req.files as { [fieldname: string]: Express.Multer.File[] };
      const result: any = {
        batch_name:
          req.body.batch_name ||
          `Upload ${new Date().toLocaleDateString("id-ID")}`,
        internal: null,
        coretax: null,
      };

      if (files.file_internal?.[0]) {
        try {
          const { headers, rows } = parseExcel(files.file_internal[0].buffer);
          const missingCols = validateColumns(headers, INTERNAL_REQUIRED_COLS);
          result.internal = {
            fileName: files.file_internal[0].originalname,
            fileSize: files.file_internal[0].size,
            rowCount: rows.length,
            headers,
            preview: rows.slice(0, 5),
            isValid: missingCols.length === 0,
            missingColumns: missingCols,
          };
        } catch (err: any) {
          result.internal = { error: err.message, isValid: false };
        }
      }
      if (files.file_coretax?.[0]) {
        try {
          const { headers, rows } = parseExcel(files.file_coretax[0].buffer);
          const missingCols = validateColumns(headers, CORETAX_REQUIRED_COLS);
          result.coretax = {
            fileName: files.file_coretax[0].originalname,
            fileSize: files.file_coretax[0].size,
            rowCount: rows.length,
            headers,
            preview: rows.slice(0, 5),
            isValid: missingCols.length === 0,
            missingColumns: missingCols,
          };
        } catch (err: any) {
          result.coretax = { error: err.message, isValid: false };
        }
      }
      res.json({ message: "File berhasil divalidasi", ...result });
    } catch (error) {
      next(error);
    }
  },
);

// POST /upload/confirm - Save & RECONCILE (chunked for large datasets)
router.post(
  "/upload/confirm",
  authMiddleware,
  requireRole("TAX_ADMIN", "TAX_MANAGER", "SYSTEM_ADMIN"),
  upload.fields([
    { name: "file_internal", maxCount: 1 },
    { name: "file_coretax", maxCount: 1 },
  ]),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const files = req.files as { [fieldname: string]: Express.Multer.File[] };
      const batchName =
        req.body.batch_name ||
        `Upload ${new Date().toLocaleDateString("id-ID")}`;

      // 1. Create batch record first
      const batch = await prisma.uploadBatch.create({
        data: {
          nama: batchName,
          tipe:
            files.file_internal && files.file_coretax
              ? "BOTH"
              : files.file_internal
                ? "INTERNAL"
                : "CORETAX",
          status: "SAVING",
          uploadedBy: req.user!.id,
        },
      });

      let internalCount = 0,
        coretaxCount = 0;
      const allErrors: string[] = [];
      let savedSuccessfully = true;

      // --- SAVE INTERNAL (chunked) ---
      if (files.file_internal?.[0]) {
        const { rows } = parseExcel(files.file_internal[0].buffer);

        // Aggregate duplicate noFaktur
        const agg = new Map<
          string,
          { row: any; totalDpp: number; totalPpn: number; totalQty: number }
        >();

        for (const row of rows) {
          const isRetur =
            String(row["IS_RETUR"] || "")
              .trim()
              .toUpperCase() === "TRUE";
          const noFaktur = String(
            row["No. Faktur Pajak"] || row["Nota Retur"] || "",
          ).trim();
          if (!noFaktur || (!isRetur && !validateNoFaktur(noFaktur))) {
            allErrors.push(`No. Faktur invalid: ${noFaktur || "(kosong)"}`);
            continue;
          }
          const dpp = parseFloat(
            String(row["DPP"] || "0").replace(/[^\d.-]/g, ""),
          );
          const ppn = parseFloat(
            String(row["PPN"] || "0").replace(/[^\d.-]/g, ""),
          );
          const qty = Number(row["Qty"] || 0);
          const ex = agg.get(noFaktur);
          if (ex) {
            ex.totalDpp += dpp;
            ex.totalPpn += ppn;
            ex.totalQty += qty;
          } else {
            agg.set(noFaktur, {
              row,
              totalDpp: dpp,
              totalPpn: ppn,
              totalQty: qty,
            });
          }
        }

        const agged = Array.from(agg.entries());
        const chunks = chunkArray(agged, CHUNK_SIZE);
        let chunkIndex = 0;

        for (const chunk of chunks) {
          const ops = chunk.map(([noFaktur, a]) => {
            const row = a.row;
            const dpp = a.totalDpp;
            const ppn = a.totalPpn;
            const tanggal = parseTanggal(row["Tanggal"]);

            return prisma.fakturInternal.upsert({
              where: { noFaktur },
              create: {
                tanggal,
                noFaktur,
                namaCustomer: String(
                  row["Nama Penjual / Pembeli"] ||
                    row["Nama Customer"] ||
                    row["Nama Customer/Supplier"] ||
                    "",
                ).trim(),
                npwp: String(row["NPWP"] || "").trim(),
                dpp,
                ppn,
                dppPpn: dpp + ppn,
                barang: String(row["Barang"] || ""),
                qty: a.totalQty,
                hargaDpp: Number(row["Harga DPP"] || 0),
                nominalDpp: dpp,
                notaJual: String(row["Nota Jual"] || row["Nota Retur"] || ""),
                status:
                  String(row["STATUS"] || "KELUARAN")
                    .trim()
                    .toUpperCase() === "MASUKAN"
                    ? "MASUKAN"
                    : "KELUARAN",
                isDeleted: false,
                isUangMuka:
                  String(row["IS_UANG_MUKA"] || "")
                    .trim()
                    .toUpperCase() === "TRUE",
                notaUangMuka:
                  String(row["NOTA_UANG_MUKA"] || "").trim() || undefined,
                dipotongDp: Number(row["DIPOTONG_DP"] || 0) || undefined,
                isRetur:
                  String(row["IS_RETUR"] || "")
                    .trim()
                    .toUpperCase() === "TRUE",
                notaAsal: String(row["NOTA_ASAL"] || "").trim() || undefined,
                uploadBatchId: batch.id,
              },
              update: {
                tanggal,
                namaCustomer: String(
                  row["Nama Penjual / Pembeli"] ||
                    row["Nama Customer"] ||
                    row["Nama Customer/Supplier"] ||
                    "",
                ).trim(),
                npwp: String(row["NPWP"] || "").trim(),
                dpp,
                ppn,
                dppPpn: dpp + ppn,
                barang: String(row["Barang"] || ""),
                qty: a.totalQty,
                hargaDpp: Number(row["Harga DPP"] || 0),
                nominalDpp: dpp,
                notaJual: String(row["Nota Jual"] || row["Nota Retur"] || ""),
                status:
                  String(row["STATUS"] || "KELUARAN")
                    .trim()
                    .toUpperCase() === "MASUKAN"
                    ? "MASUKAN"
                    : "KELUARAN",
                isDeleted: false,
                isUangMuka:
                  String(row["IS_UANG_MUKA"] || "")
                    .trim()
                    .toUpperCase() === "TRUE",
                notaUangMuka:
                  String(row["NOTA_UANG_MUKA"] || "").trim() || undefined,
                dipotongDp: Number(row["DIPOTONG_DP"] || 0) || undefined,
                isRetur:
                  String(row["IS_RETUR"] || "")
                    .trim()
                    .toUpperCase() === "TRUE",
                notaAsal: String(row["NOTA_ASAL"] || "").trim() || undefined,
                uploadBatchId: batch.id,
              },
            });
          });

          // Execute chunk with timeout
          try {
            await prisma.$transaction(ops, { timeout: 60000 });
            internalCount += ops.length;
          } catch (err: any) {
            // If chunk fails, try individual ops to identify bad records
            savedSuccessfully = false;
            for (const op of ops) {
              try {
                await prisma.$transaction([op], { timeout: 30000 });
                internalCount++;
              } catch (e2: any) {
                allErrors.push(`Internal chunk ${chunkIndex}: ${e2.message}`);
              }
            }
          }
          chunkIndex++;
        }
      }

      // --- SAVE CORETAX (chunked) ---
      if (files.file_coretax?.[0]) {
        const { rows } = parseExcel(files.file_coretax[0].buffer);

        // Aggregate duplicate noFaktur
        const agg = new Map<
          string,
          {
            row: any;
            totalSubtotal: number;
            totalPpn: number;
            totalQty: number;
          }
        >();
        for (const row of rows) {
          const noFaktur = String(row["No. Faktur"] || "").trim();
          if (!noFaktur || !validateNoFaktur(noFaktur)) {
            allErrors.push(
              `No. Faktur Coretax invalid: ${noFaktur || "(kosong)"}`,
            );
            continue;
          }
          const subtotal = parseFloat(
            String(row["DPP (Subtotal)"] || row["Subtotal"] || "0").replace(
              /[^\d.-]/g,
              "",
            ),
          );
          const ppn11 = parseFloat(
            String(row["PPN (11%)"] || row["PPN"] || "0").replace(
              /[^\d.-]/g,
              "",
            ),
          );
          const qty = Number(row["Qty"] || 0);
          const ex = agg.get(noFaktur);
          if (ex) {
            ex.totalSubtotal += subtotal;
            ex.totalPpn += ppn11;
            ex.totalQty += qty;
          } else {
            agg.set(noFaktur, {
              row,
              totalSubtotal: subtotal,
              totalPpn: ppn11,
              totalQty: qty,
            });
          }
        }

        const agged = Array.from(agg.entries());
        const chunks = chunkArray(agged, CHUNK_SIZE);
        let chunkIndex = 0;

        for (const chunk of chunks) {
          const ops = chunk.map(([noFaktur, a]) => {
            const row = a.row;
            const subtotal = a.totalSubtotal;
            const ppn11 = a.totalPpn;
            return prisma.fakturCoretax.upsert({
              where: { noFaktur },
              create: {
                noFaktur,
                tanggal: String(row["Tanggal"] || ""),
                referensi: String(row["Referensi"] || ""),
                penjual: String(row["Penjual"] || ""),
                npwpPenjual: String(row["NPWP Penjual"] || ""),
                pembeli: String(row["Pembeli"] || ""),
                npwpPembeli: String(row["NPWP Pembeli"] || ""),
                status: String(row["Status"] || ""),
                namaBarang: String(row["Nama Barang/Jasa"] || ""),
                hargaSatuan: Number(row["Harga Satuan"] || 0),
                qty: a.totalQty,
                potongan: Number(row["Potongan"] || 0),
                subtotal,
                ppn11,
                totalDppPpn: subtotal + ppn11,
                isDeleted: false,
                uploadBatchId: batch.id,
              },
              update: {
                tanggal: String(row["Tanggal"] || ""),
                referensi: String(row["Referensi"] || ""),
                penjual: String(row["Penjual"] || ""),
                npwpPenjual: String(row["NPWP Penjual"] || ""),
                pembeli: String(row["Pembeli"] || ""),
                npwpPembeli: String(row["NPWP Pembeli"] || ""),
                status: String(row["Status"] || ""),
                namaBarang: String(row["Nama Barang/Jasa"] || ""),
                hargaSatuan: Number(row["Harga Satuan"] || 0),
                qty: a.totalQty,
                potongan: Number(row["Potongan"] || 0),
                subtotal,
                ppn11,
                totalDppPpn: subtotal + ppn11,
                isDeleted: false,
                uploadBatchId: batch.id,
              },
            });
          });

          try {
            await prisma.$transaction(ops, { timeout: 60000 });
            coretaxCount += ops.length;
          } catch (err: any) {
            savedSuccessfully = false;
            for (const op of ops) {
              try {
                await prisma.$transaction([op], { timeout: 30000 });
                coretaxCount++;
              } catch (e2: any) {
                allErrors.push(`Coretax chunk ${chunkIndex}: ${e2.message}`);
              }
            }
          }
          chunkIndex++;
        }
      }

      // 3. Update batch status
      if (savedSuccessfully && allErrors.length === 0) {
        await prisma.uploadBatch.update({
          where: { id: batch.id },
          data: { status: "DONE", rowCount: internalCount + coretaxCount },
        });
      } else {
        await prisma.uploadBatch.update({
          where: { id: batch.id },
          data: {
            status: "ERROR",
            rowCount: internalCount + coretaxCount,
            errorLog: allErrors.slice(0, 100),
          },
        });
      }

      // 4. Run reconciliation (outside save transaction)
      let reconciliationResult: any = null;
      if (internalCount > 0 || coretaxCount > 0) {
        reconciliationResult = await reconcileBatch(batch.id);
      }

      // 5. Response
      const successMessage =
        savedSuccessfully && allErrors.length === 0
          ? "Upload & Rekonsiliasi berhasil"
          : `Upload selesai dengan ${allErrors.length} error`;

      res.json({
        message: successMessage,
        batch: {
          id: batch.id,
          nama: batch.nama,
          internalCount,
          coretaxCount,
          total: internalCount + coretaxCount,
        },
        hasErrors: allErrors.length > 0,
        errors: allErrors.slice(0, 20),
        reconciliation: reconciliationResult,
      });
    } catch (error) {
      next(error);
    }
  },
);

// GET /upload/history
router.get(
  "/history",
  authMiddleware,
  requireRole("TAX_ADMIN", "TAX_MANAGER", "SYSTEM_ADMIN"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = Math.min(parseInt(req.query.limit as string) || 25, 100);
      const [data, total] = await Promise.all([
        prisma.uploadBatch.findMany({
          include: { uploader: { select: { nama: true } } },
          skip: (page - 1) * limit,
          take: limit,
          orderBy: { createdAt: "desc" },
        }),
        prisma.uploadBatch.count(),
      ]);
      res.json({
        data,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
