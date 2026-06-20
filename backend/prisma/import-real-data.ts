import { prisma } from "../src/lib/prisma";
import * as XLSX from "xlsx";
import * as path from "path";

interface InternalRow {
  Tanggal: number;
  "No. Faktur Pajak": string;
  "Nama Customer": string;
  NPWP: string;
  Barang: string;
  Qty: number;
  "Harga DPP": number;
  "Nominal DPP": number;
  DPP: number;
  PPN: number;
  "DPP + PPN": number;
  "Nota Jual": string;
  STATUS: string;
}

interface CoretaxRow {
  "No.": number;
  "No. Faktur": string;
  Tanggal: string;
  Referensi: string;
  Penjual: string;
  "NPWP Penjual": string;
  Pembeli: string;
  "NPWP Pembeli": string;
  Status: string;
  "No. Item": number;
  Kode: string;
  "Nama Barang/Jasa": string;
  "Harga Satuan": number;
  Qty: number;
  Satuan: string;
  Potongan: number;
  Subtotal: number;
  "PPN (11%)": number;
  "Total DPP+PPN": number;
  "PPnBM %": number;
  "PPnBM Rp": number;
}

function excelSerialToDate(serial: number): Date {
  // Excel serial date (days since 1900-01-01, with the 1900 leap year bug)
  return new Date(Math.round((serial - 25569) * 86400 * 1000));
}

function parseExcelRows<T>(filePath: string): T[] {
  const workbook = XLSX.readFile(filePath);
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const data = XLSX.utils.sheet_to_json(sheet, { header: 1 }) as any[][];
  const headers = data[0].map((h: any) => String(h || "").trim());
  return data
    .slice(1)
    .map((row: any[]) => {
      const obj: any = {};
      headers.forEach((h: string, i: number) => {
        obj[h] = row[i] !== undefined && row[i] !== null ? row[i] : null;
      });
      return obj as T;
    })
    .filter((r) => r[headers[0]] !== null && r[headers[0]] !== "");
}

async function main() {
  console.log("📥 Import data dari file Excel...\n");

  const internalPath = path.resolve(
    __dirname,
    "../../Faktur_Pajak_internal.xlsx",
  );
  const coretaxPath = path.resolve(
    __dirname,
    "../../Faktur_Pajak_coretax.xlsx",
  );

  // Parse files
  const internalRows = parseExcelRows<InternalRow>(internalPath).filter(
    (r) => r["No. Faktur Pajak"] && String(r["No. Faktur Pajak"]).trim() !== "",
  );
  const coretaxRows = parseExcelRows<CoretaxRow>(coretaxPath).filter(
    (r) => r["No. Faktur"] && String(r["No. Faktur"]).trim() !== "",
  );

  console.log(`Internal: ${internalRows.length} baris`);
  console.log(`Coretax : ${coretaxRows.length} baris\n`);

  // Create upload batch
  const admin = await prisma.user.findFirst({
    where: { role: "SYSTEM_ADMIN" },
  });
  if (!admin) {
    console.error("❌ Admin user not found. Run seed first.");
    process.exit(1);
  }

  const batch = await prisma.uploadBatch.create({
    data: {
      nama: "Import Real Data",
      tipe: "BOTH",
      status: "DONE",
      fileName: "Faktur_Pajak_internal.xlsx, Faktur_Pajak_coretax.xlsx",
      rowCount: internalRows.length + coretaxRows.length,
      uploadedBy: admin.id,
    },
  });
  console.log("✅ Batch created:", batch.id);

  // Import internal faktur — aggregate per no_faktur
  let internalCount = 0;
  const internalAgg = new Map<
    string,
    {
      row: InternalRow;
      totalDpp: number;
      totalPpn: number;
      totalDppPpn: number;
      totalQty: number;
    }
  >();

  for (const row of internalRows) {
    const noFaktur = String(
      row["No. Faktur Pajak"] || row["Nota Retur"],
    ).trim();
    if (!noFaktur) continue;

    const existing = internalAgg.get(noFaktur);
    if (existing) {
      existing.totalDpp += Number(row.DPP || 0);
      existing.totalPpn += Number(row.PPN || 0);
      existing.totalDppPpn += Number(row["DPP + PPN"] || 0);
      existing.totalQty += Number(row.Qty || 0);
    } else {
      internalAgg.set(noFaktur, {
        row,
        totalDpp: Number(row.DPP || 0),
        totalPpn: Number(row.PPN || 0),
        totalDppPpn: Number(row["DPP + PPN"] || 0),
        totalQty: Number(row.Qty || 0),
      });
    }
  }

  for (const [noFaktur, agg] of internalAgg) {
    const row = agg.row;
    const npwp = String(row.NPWP || "").trim();
    const namaCustomer = String(
      row["Nama Penjual / Pembeli"] ||
        row["Nama Customer"] ||
        row["Nama Customer/Supplier"] ||
        "",
    ).trim();
    const barang = String(row.Barang || "");
    const hargaDpp = Number(row["Harga DPP"] || 0);
    const dpp = agg.totalDpp;
    const ppn = agg.totalPpn;
    const dppPpn = agg.totalDppPpn;
    const qty = agg.totalQty;
    const notaJual = String(row["Nota Jual"] || "");
    const status = String(row.STATUS || "")
      .trim()
      .toUpperCase();
    const tanggal = excelSerialToDate(row.Tanggal);

    if (!noFaktur) continue;

    try {
      await prisma.fakturInternal.upsert({
        where: { noFaktur },
        create: {
          noFaktur,
          tanggal,
          namaCustomer,
          npwp,
          barang,
          qty,
          hargaDpp,
          nominalDpp: dpp,
          dpp,
          ppn,
          dppPpn,
          notaJual,
          status: status === "MASUKAN" ? "MASUKAN" : "KELUARAN",
          isUangMuka:
            String(row["IS_UANG_MUKA"] || "")
              .trim()
              .toUpperCase() === "TRUE",
          notaUangMuka: String(row["NOTA_UANG_MUKA"] || "").trim() || undefined,
          dipotongDp: Number(row["DIPOTONG_DP"] || 0) || undefined,
          isRetur:
            String(row["IS_RETUR"] || "")
              .trim()
              .toUpperCase() === "TRUE",
          notaAsal: String(row["NOTA_ASAL"] || "").trim() || undefined,
          isDeleted: false,
          uploadBatchId: batch.id,
        },
        update: {
          tanggal,
          namaCustomer,
          npwp,
          barang,
          qty,
          hargaDpp,
          nominalDpp: dpp,
          dpp,
          ppn,
          dppPpn,
          notaJual,
          status: status === "MASUKAN" ? "MASUKAN" : "KELUARAN",
          isUangMuka:
            String(row["IS_UANG_MUKA"] || "")
              .trim()
              .toUpperCase() === "TRUE",
          notaUangMuka: String(row["NOTA_UANG_MUKA"] || "").trim() || undefined,
          dipotongDp: Number(row["DIPOTONG_DP"] || 0) || undefined,
          isRetur:
            String(row["IS_RETUR"] || "")
              .trim()
              .toUpperCase() === "TRUE",
          notaAsal: String(row["NOTA_ASAL"] || "").trim() || undefined,
          isDeleted: false,
          uploadBatchId: batch.id,
        },
      });
      internalCount++;
      console.log(
        `  ✓ Internal: ${noFaktur} | ${namaCustomer} | ${status} | DPP: ${dpp.toLocaleString("id-ID")}`,
      );
    } catch (err: any) {
      console.error(`  ✗ Internal error ${noFaktur}:`, err.message);
    }
  }
  console.log(`\n✅ Internal: ${internalCount} faktur imported\n`);

  // Import coretax faktur — aggregate per no_faktur
  let coretaxCount = 0;
  const coretaxAgg = new Map<
    string,
    {
      row: CoretaxRow;
      totalSubtotal: number;
      totalPpn: number;
      totalDppPpn: number;
      totalQty: number;
      totalPotongan: number;
    }
  >();

  for (const row of coretaxRows) {
    const noFaktur = String(row["No. Faktur"]).trim();
    if (!noFaktur) continue;

    const existing = coretaxAgg.get(noFaktur);
    if (existing) {
      existing.totalSubtotal += Number(row.Subtotal || 0);
      existing.totalPpn += Number(row["PPN (11%)"] || 0);
      existing.totalDppPpn += Number(row["Total DPP+PPN"] || 0);
      existing.totalQty += Number(row.Qty || 0);
      existing.totalPotongan += Number(row.Potongan || 0);
    } else {
      coretaxAgg.set(noFaktur, {
        row,
        totalSubtotal: Number(row.Subtotal || 0),
        totalPpn: Number(row["PPN (11%)"] || 0),
        totalDppPpn: Number(row["Total DPP+PPN"] || 0),
        totalQty: Number(row.Qty || 0),
        totalPotongan: Number(row.Potongan || 0),
      });
    }
  }

  for (const [noFaktur, agg] of coretaxAgg) {
    const row = agg.row;
    const tanggal = String(row.Tanggal || "");
    const referensi = String(row.Referensi || "");
    const penjual = String(row.Penjual || "");
    const npwpPenjual = String(row["NPWP Penjual"] || "");
    const pembeli = String(row.Pembeli || "");
    const npwpPembeli = String(row["NPWP Pembeli"] || "");
    const status = String(row.Status || "");
    const namaBarang = String(row["Nama Barang/Jasa"] || "");
    const hargaSatuan = Number(row["Harga Satuan"] || 0);
    const qty = agg.totalQty;
    const potongan = agg.totalPotongan;
    const subtotal = agg.totalSubtotal;
    const ppn11 = agg.totalPpn;
    const totalDppPpn = agg.totalDppPpn;

    try {
      const existing = await prisma.fakturCoretax.findFirst({
        where: { noFaktur },
      });
      if (existing) {
        await prisma.fakturCoretax.update({
          where: { id: existing.id },
          data: {
            tanggal,
            referensi,
            penjual,
            npwpPenjual,
            pembeli,
            npwpPembeli,
            status,
            namaBarang,
            hargaSatuan,
            qty,
            potongan,
            subtotal,
            ppn11,
            totalDppPpn,
            isDeleted: false,
            uploadBatchId: batch.id,
          },
        });
      } else {
        await prisma.fakturCoretax.create({
          data: {
            noFaktur,
            tanggal,
            referensi,
            penjual,
            npwpPenjual,
            pembeli,
            npwpPembeli,
            status,
            namaBarang,
            hargaSatuan,
            qty,
            potongan,
            subtotal,
            ppn11,
            totalDppPpn,
            isDeleted: false,
            uploadBatchId: batch.id,
          },
        });
      }
      coretaxCount++;
      console.log(
        `  ✓ Coretax: ${noFaktur} | ${penjual || pembeli} | ${status} | Subtotal: ${subtotal.toLocaleString("id-ID")}`,
      );
    } catch (err: any) {
      console.error(`  ✗ Coretax error ${noFaktur}:`, err.message);
    }
  }
  console.log(`\n✅ Coretax: ${coretaxCount} faktur imported\n`);

  // Run reconciliation
  console.log("🔄 Running reconciliation...");
  const allInternal = await prisma.fakturInternal.findMany({
    where: { uploadBatchId: batch.id },
  });
  const allCoretax = await prisma.fakturCoretax.findMany({
    where: { uploadBatchId: batch.id },
  });

  const coretaxMap = new Map(allCoretax.map((c) => [c.noFaktur, c]));
  const internalMap = new Map(allInternal.map((i) => [i.noFaktur, i]));

  const tolerance = 0; // Selisih 0 = MATCH, selisih > 0 = SELISIH
  let matchCount = 0,
    selisihCount = 0,
    hanyaInternal = 0,
    hanyaCoretax = 0;

  for (const internal of allInternal) {
    const coretax = coretaxMap.get(internal.noFaktur);
    if (coretax) {
      const selisihDpp = Number(internal.dpp) - Number(coretax.subtotal || 0);
      const selisihPpn = Number(internal.ppn) - Number(coretax.ppn11 || 0);
      let status: string;

      if (
        Math.abs(selisihDpp) <= tolerance &&
        Math.abs(selisihPpn) <= tolerance
      ) {
        status = "MATCH";
        matchCount++;
      } else if (
        Math.abs(selisihDpp) > tolerance &&
        Math.abs(selisihPpn) > tolerance
      ) {
        status = "SELISIH_KEDUANYA";
        selisihCount++;
      } else if (Math.abs(selisihDpp) > tolerance) {
        status = "SELISIH_DPP";
        selisihCount++;
      } else {
        status = "SELISIH_PPN";
        selisihCount++;
      }

      const rek = await prisma.rekonsiliasi.upsert({
        where: { noFaktur: internal.noFaktur },
        create: {
          noFaktur: internal.noFaktur,
          internalId: internal.id,
          coretaxId: coretax.id,
          statusRekonsiliasi: status as any,
          selisihDpp: Math.round(selisihDpp * 100) / 100,
          selisihPpn: Math.round(selisihPpn * 100) / 100,
          selisihTotal: Math.round((selisihDpp + selisihPpn) * 100) / 100,
        },
        update: {
          internalId: internal.id,
          coretaxId: coretax.id,
          statusRekonsiliasi: status as any,
          selisihDpp: Math.round(selisihDpp * 100) / 100,
          selisihPpn: Math.round(selisihPpn * 100) / 100,
          selisihTotal: Math.round((selisihDpp + selisihPpn) * 100) / 100,
        },
      });

      await prisma.timelineLog.createMany({
        data: [
          {
            rekonsiliasiId: rek.id,
            noFaktur: internal.noFaktur,
            eventType: "FAKTUR_DIUPLOAD_INTERNAL",
            deskripsi: "Faktur internal diimpor dari Excel",
          },
          {
            rekonsiliasiId: rek.id,
            noFaktur: internal.noFaktur,
            eventType: "FAKTUR_DIUPLOAD_CORETAX",
            deskripsi: "Faktur Coretax diimpor dari Excel",
          },
          {
            rekonsiliasiId: rek.id,
            noFaktur: internal.noFaktur,
            eventType: "REKONSILIASI_DILAKUKAN",
            deskripsi: `Rekonsiliasi: ${status}`,
          },
          ...(status !== "MATCH"
            ? [
                {
                  rekonsiliasiId: rek.id,
                  noFaktur: internal.noFaktur,
                  eventType: "SELISIH_TERDETEKSI" as const,
                  deskripsi: `Selisih DPP: Rp ${selisihDpp.toLocaleString("id-ID")}, PPN: Rp ${selisihPpn.toLocaleString("id-ID")}`,
                },
              ]
            : []),
        ],
      });

      console.log(
        `  ${status === "MATCH" ? "✓" : "⚠"} ${internal.noFaktur}: ${status} | Selisih DPP: ${selisihDpp.toLocaleString("id-ID")} | Selisih PPN: ${selisihPpn.toLocaleString("id-ID")}`,
      );
    } else {
      await prisma.rekonsiliasi.upsert({
        where: { noFaktur: internal.noFaktur },
        create: {
          noFaktur: internal.noFaktur,
          internalId: internal.id,
          statusRekonsiliasi: "HANYA_INTERNAL",
          selisihDpp: 0,
          selisihPpn: 0,
          selisihTotal: 0,
        },
        update: {
          internalId: internal.id,
          statusRekonsiliasi: "HANYA_INTERNAL",
        },
      });
      hanyaInternal++;
      console.log(`  → ${internal.noFaktur}: HANYA_INTERNAL`);
    }
  }

  for (const coretax of allCoretax) {
    if (!internalMap.has(coretax.noFaktur)) {
      await prisma.rekonsiliasi.upsert({
        where: { noFaktur: coretax.noFaktur },
        create: {
          noFaktur: coretax.noFaktur,
          coretaxId: coretax.id,
          statusRekonsiliasi: "HANYA_CORETAX",
          selisihDpp: 0,
          selisihPpn: 0,
          selisihTotal: 0,
        },
        update: {
          coretaxId: coretax.id,
          statusRekonsiliasi: "HANYA_CORETAX",
        },
      });
      hanyaCoretax++;
      console.log(`  ← ${coretax.noFaktur}: HANYA_CORETAX`);
    }
  }

  console.log(`\n📊 Hasil Rekonsiliasi:`);
  console.log(`  ✅ MATCH         : ${matchCount}`);
  console.log(`  ⚠️  Selisih       : ${selisihCount}`);
  console.log(`  → Hanya Internal : ${hanyaInternal}`);
  console.log(`  ← Hanya Coretax  : ${hanyaCoretax}`);

  // Summary detail
  const summary = await prisma.rekonsiliasi.groupBy({
    by: ["statusRekonsiliasi"],
    _count: true,
  });
  console.log(`\n📋 Detail per Status:`);
  summary.forEach((s) => console.log(`  ${s.statusRekonsiliasi}: ${s._count}`));

  console.log("\n🎉 Import selesai!");
}

main()
  .catch((e) => {
    console.error("❌", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
