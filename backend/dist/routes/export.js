"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const prisma_1 = require("../lib/prisma");
const exceljs_1 = __importDefault(require("exceljs"));
const router = (0, express_1.Router)();
router.post("/excel", auth_1.authMiddleware, async (req, res, next) => {
    try {
        const { type = "rekonsiliasi", date_from, date_to } = req.body;
        const workbook = new exceljs_1.default.Workbook();
        workbook.creator = "TIMS";
        workbook.created = new Date();
        const dateFilter = {};
        if (date_from || date_to) {
            dateFilter.createdAt = {};
            if (date_from)
                dateFilter.createdAt.gte = new Date(date_from);
            if (date_to)
                dateFilter.createdAt.lte = new Date(date_to + "T23:59:59.999Z");
        }
        if (type === "rekonsiliasi" || type === "all") {
            const ws1 = workbook.addWorksheet("Rekonsiliasi");
            ws1.columns = [
                { header: "No. Faktur", key: "noFaktur", width: 22 },
                { header: "Customer/Supplier", key: "customer", width: 30 },
                { header: "Tanggal Internal", key: "tanggal", width: 16 },
                { header: "DPP Internal", key: "dppInternal", width: 18 },
                { header: "DPP Coretax", key: "dppCoretax", width: 18 },
                { header: "Selisih DPP", key: "selisihDpp", width: 18 },
                { header: "PPN Internal", key: "ppnInternal", width: 18 },
                { header: "PPN Coretax", key: "ppnCoretax", width: 18 },
                { header: "Selisih PPN", key: "selisihPpn", width: 18 },
                { header: "Total Selisih", key: "selisihTotal", width: 18 },
                { header: "Status", key: "status", width: 14 },
                { header: "Rekonsiliasi", key: "rekonsiliasi", width: 18 },
            ];
            ws1.getRow(1).font = { bold: true };
            const data = await prisma_1.prisma.rekonsiliasi.findMany({
                where: {
                    ...dateFilter,
                    OR: [{ internal: { isDeleted: false } }, { internal: null }],
                },
                include: {
                    internal: {
                        select: {
                            namaCustomer: true,
                            tanggal: true,
                            dpp: true,
                            ppn: true,
                            status: true,
                        },
                    },
                    coretax: { select: { subtotal: true, ppn11: true } },
                },
                orderBy: { createdAt: "desc" },
                take: 10000,
            });
            data.forEach((r) => {
                ws1.addRow({
                    noFaktur: r.noFaktur,
                    customer: r.internal?.namaCustomer || "-",
                    tanggal: r.internal?.tanggal
                        ? new Date(r.internal.tanggal).toLocaleDateString("id-ID")
                        : "-",
                    dppInternal: Number(r.internal?.dpp || 0),
                    dppCoretax: Number(r.coretax?.subtotal || 0),
                    selisihDpp: Number(r.selisihDpp || 0),
                    ppnInternal: Number(r.internal?.ppn || 0),
                    ppnCoretax: Number(r.coretax?.ppn11 || 0),
                    selisihPpn: Number(r.selisihPpn || 0),
                    selisihTotal: Number(r.selisihDpp || 0) + Number(r.selisihPpn || 0),
                    status: r.internal?.status || "-",
                    rekonsiliasi: r.statusRekonsiliasi,
                });
            });
        }
        if (type === "customer" || type === "all") {
            const ws2 = workbook.addWorksheet("Customer");
            ws2.columns = [
                { header: "Customer", key: "nama", width: 30 },
                { header: "NPWP", key: "npwp", width: 22 },
                { header: "Jumlah Faktur", key: "jumlah", width: 14 },
                { header: "Total DPP", key: "totalDpp", width: 18 },
                { header: "Total PPN", key: "totalPpn", width: 18 },
                { header: "Total DPP+PPN", key: "totalDppPpn", width: 18 },
                { header: "Match", key: "match", width: 10 },
                { header: "Bermasalah", key: "bermasalah", width: 12 },
            ];
            ws2.getRow(1).font = { bold: true };
            const rekonsiliasi = await prisma_1.prisma.rekonsiliasi.findMany({
                where: {
                    ...dateFilter,
                    internal: { status: "KELUARAN", isDeleted: false },
                },
                include: {
                    internal: {
                        select: {
                            namaCustomer: true,
                            npwp: true,
                            dpp: true,
                            ppn: true,
                            dppPpn: true,
                        },
                    },
                },
            });
            const map = new Map();
            rekonsiliasi.forEach((r) => {
                if (!r.internal)
                    return;
                const key = r.internal.npwp;
                if (!map.has(key))
                    map.set(key, {
                        ...r.internal,
                        jumlah: 0,
                        totalDpp: 0,
                        totalPpn: 0,
                        totalDppPpn: 0,
                        match: 0,
                        bermasalah: 0,
                    });
                const e = map.get(key);
                e.jumlah++;
                e.totalDpp += Number(r.internal.dpp);
                e.totalPpn += Number(r.internal.ppn);
                e.totalDppPpn += Number(r.internal.dppPpn);
                if (r.statusRekonsiliasi === "MATCH")
                    e.match++;
                else
                    e.bermasalah++;
            });
            Array.from(map.values())
                .sort((a, b) => b.totalDppPpn - a.totalDppPpn)
                .forEach((d) => {
                ws2.addRow({
                    nama: d.namaCustomer,
                    npwp: d.npwp,
                    jumlah: d.jumlah,
                    totalDpp: d.totalDpp,
                    totalPpn: d.totalPpn,
                    totalDppPpn: d.totalDppPpn,
                    match: d.match,
                    bermasalah: d.bermasalah,
                });
            });
        }
        if (type === "supplier" || type === "all") {
            const ws3 = workbook.addWorksheet("Supplier");
            ws3.columns = [
                { header: "Supplier", key: "nama", width: 30 },
                { header: "NPWP", key: "npwp", width: 22 },
                { header: "Jumlah Faktur", key: "jumlah", width: 14 },
                { header: "Total DPP", key: "totalDpp", width: 18 },
                { header: "Total PPN", key: "totalPpn", width: 18 },
                { header: "Total DPP+PPN", key: "totalDppPpn", width: 18 },
                { header: "Match", key: "match", width: 10 },
                { header: "Bermasalah", key: "bermasalah", width: 12 },
            ];
            ws3.getRow(1).font = { bold: true };
            const rekonsiliasi = await prisma_1.prisma.rekonsiliasi.findMany({
                where: {
                    ...dateFilter,
                    internal: { status: "MASUKAN", isDeleted: false },
                },
                include: {
                    internal: {
                        select: {
                            namaCustomer: true,
                            npwp: true,
                            dpp: true,
                            ppn: true,
                            dppPpn: true,
                        },
                    },
                },
            });
            const map = new Map();
            rekonsiliasi.forEach((r) => {
                if (!r.internal)
                    return;
                const key = r.internal.npwp;
                if (!map.has(key))
                    map.set(key, {
                        ...r.internal,
                        jumlah: 0,
                        totalDpp: 0,
                        totalPpn: 0,
                        totalDppPpn: 0,
                        match: 0,
                        bermasalah: 0,
                    });
                const e = map.get(key);
                e.jumlah++;
                e.totalDpp += Number(r.internal.dpp);
                e.totalPpn += Number(r.internal.ppn);
                e.totalDppPpn += Number(r.internal.dppPpn);
                if (r.statusRekonsiliasi === "MATCH")
                    e.match++;
                else
                    e.bermasalah++;
            });
            Array.from(map.values())
                .sort((a, b) => b.totalDppPpn - a.totalDppPpn)
                .forEach((d) => {
                ws3.addRow({
                    nama: d.namaCustomer,
                    npwp: d.npwp,
                    jumlah: d.jumlah,
                    totalDpp: d.totalDpp,
                    totalPpn: d.totalPpn,
                    totalDppPpn: d.totalDppPpn,
                    match: d.match,
                    bermasalah: d.bermasalah,
                });
            });
        }
        res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        res.setHeader("Content-Disposition", `attachment; filename=tims-export-${type}-${new Date().toISOString().split("T")[0]}.xlsx`);
        await workbook.xlsx.write(res);
        res.end();
    }
    catch (error) {
        next(error);
    }
});
router.post("/pdf", auth_1.authMiddleware, async (req, res, next) => {
    try {
        const { no_faktur } = req.body;
        const PDFDocument = require("pdfkit");
        if (no_faktur) {
            const detail = await prisma_1.prisma.rekonsiliasi.findFirst({
                where: { noFaktur: no_faktur },
                include: {
                    internal: true,
                    coretax: true,
                    timeline: { orderBy: { createdAt: "desc" } },
                },
            });
            if (!detail) {
                res.status(404).json({ error: "Faktur tidak ditemukan" });
                return;
            }
            const doc = new PDFDocument({ margin: 50, size: "A4" });
            res.setHeader("Content-Type", "application/pdf");
            res.setHeader("Content-Disposition", `attachment; filename=faktur-${no_faktur}.pdf`);
            doc.pipe(res);
            doc
                .fontSize(18)
                .text("TIMS - Detail Faktur Pajak", { align: "center" });
            doc.moveDown();
            doc
                .fontSize(14)
                .text(`No. Faktur: ${detail.noFaktur}`, { align: "center" });
            doc.moveDown();
            doc
                .fontSize(11)
                .text(`Status Rekonsiliasi: ${detail.statusRekonsiliasi}`);
            doc
                .fontSize(11)
                .text(`Tanggal Rekonsiliasi: ${new Date(detail.createdAt).toLocaleDateString("id-ID")}`);
            doc.moveDown();
            const i = detail.internal;
            const c = detail.coretax;
            doc.fontSize(12).text("Perbandingan Data:", { underline: true });
            doc.moveDown(0.5);
            const rows = [
                ["Field", "Internal", "Coretax", "Selisih"],
                ["No. Faktur", i?.noFaktur || "-", c?.noFaktur || "-", "-"],
                [
                    "Tanggal",
                    i?.tanggal ? new Date(i.tanggal).toLocaleDateString("id-ID") : "-",
                    c?.tanggal || "-",
                    "-",
                ],
                [
                    "Nama",
                    i?.namaCustomer || "-",
                    c?.pembeli || c?.penjual || "-",
                    "-",
                ],
                [
                    "NPWP",
                    i?.npwp || "-",
                    c?.npwpPembeli || c?.npwpPenjual || "-",
                    "-",
                ],
                [
                    "DPP",
                    `Rp ${Number(i?.dpp || 0).toLocaleString("id-ID")}`,
                    `Rp ${Number(c?.subtotal || 0).toLocaleString("id-ID")}`,
                    `Rp ${Number(detail.selisihDpp || 0).toLocaleString("id-ID")}`,
                ],
                [
                    "PPN",
                    `Rp ${Number(i?.ppn || 0).toLocaleString("id-ID")}`,
                    `Rp ${Number(c?.ppn11 || 0).toLocaleString("id-ID")}`,
                    `Rp ${Number(detail.selisihPpn || 0).toLocaleString("id-ID")}`,
                ],
                [
                    "Total",
                    `Rp ${Number(i?.dppPpn || 0).toLocaleString("id-ID")}`,
                    `Rp ${Number(c?.totalDppPpn || 0).toLocaleString("id-ID")}`,
                    `Rp ${Number(detail.selisihTotal || 0).toLocaleString("id-ID")}`,
                ],
            ];
            const startX = 50;
            let y = doc.y;
            const colW = [100, 120, 120, 120];
            rows.forEach((row, ri) => {
                row.forEach((cell, ci) => {
                    doc
                        .fontSize(ri === 0 ? 9 : 8)
                        .font(ri === 0 ? "Helvetica-Bold" : "Helvetica")
                        .text(cell, startX + colW.slice(0, ci).reduce((a, b) => a + b, 0), y, { width: colW[ci] });
                });
                y += ri === 0 ? 20 : 16;
                if (y > 700) {
                    doc.addPage();
                    y = 50;
                }
            });
            doc.moveDown(2);
            doc.fontSize(10).text("Timeline Aktivitas:", { underline: true });
            doc.moveDown(0.5);
            detail.timeline?.forEach((t) => {
                doc
                    .fontSize(8)
                    .text(`${new Date(t.createdAt).toLocaleString("id-ID")} - ${t.eventType}: ${t.deskripsi || ""}`);
            });
            doc.end();
        }
        else {
            // Monthly report
            const { period } = req.body;
            const summary = await prisma_1.prisma.rekonsiliasi.aggregate({
                _count: true,
                _sum: { selisihTotal: true },
            });
            const matchCount = await prisma_1.prisma.rekonsiliasi.count({
                where: { statusRekonsiliasi: "MATCH" },
            });
            const doc = new PDFDocument({ margin: 50, size: "A4" });
            res.setHeader("Content-Type", "application/pdf");
            res.setHeader("Content-Disposition", `attachment; filename=laporan-bulanan-${period || "all"}.pdf`);
            doc.pipe(res);
            doc.fontSize(18).text("TIMS - Laporan Bulanan", { align: "center" });
            doc.moveDown();
            doc
                .fontSize(11)
                .text(`Periode: ${period || "Semua"}`, { align: "center" });
            doc
                .fontSize(11)
                .text(`Tanggal Cetak: ${new Date().toLocaleDateString("id-ID")}`, {
                align: "center",
            });
            doc.moveDown(2);
            doc.fontSize(12).text("Ringkasan:", { underline: true });
            doc.moveDown(0.5);
            doc.fontSize(10).text(`Total Faktur: ${summary._count}`);
            doc.fontSize(10).text(`Faktur Match: ${matchCount}`);
            doc
                .fontSize(10)
                .text(`Total Selisih: Rp ${Math.abs(Number(summary._sum.selisihTotal || 0)).toLocaleString("id-ID")}`);
            doc
                .fontSize(10)
                .text(`Match Rate: ${summary._count > 0 ? ((matchCount / summary._count) * 100).toFixed(1) : "0"}%`);
            doc.end();
        }
    }
    catch (error) {
        next(error);
    }
});
// GET /export/template/:type — Download template Excel
router.get("/template/:type", auth_1.authMiddleware, async (req, res, next) => {
    try {
        const { type } = req.params;
        const workbook = new exceljs_1.default.Workbook();
        if (type === "internal") {
            const ws = workbook.addWorksheet("Faktur Internal");
            const headers = [
                "Tanggal",
                "No. Faktur Pajak",
                "Nama Penjual / Pembeli",
                "NPWP",
                "Barang",
                "Qty",
                "Harga DPP",
                "Nominal DPP",
                "DPP",
                "PPN",
                "DPP + PPN",
                "Nota Jual",
                "STATUS",
                "IS_UANG_MUKA",
                "NOTA_UANG_MUKA",
                "DIPOTONG_DP",
                "IS_RETUR",
                "NOTA_ASAL",
            ];
            const headerRow = ws.addRow(headers);
            headerRow.font = { bold: true, size: 11, color: { argb: "FFFFFFFF" } };
            headerRow.fill = {
                type: "pattern",
                pattern: "solid",
                fgColor: { argb: "FF1A56DB" },
            };
            ws.addRow([
                "09/03/2026",
                "04002600103586977",
                "PT Contoh Sukses",
                "00.123.456.7-890.000",
                "Barang Contoh",
                10,
                50000,
                500000,
                500000,
                55000,
                555000,
                "NJ-001",
                "KELUARAN",
                "FALSE",
                null,
                null,
                "FALSE",
                null,
            ]);
        }
        else if (type === "retur-penjualan" || type === "retur-pembelian") {
            const ws = workbook.addWorksheet(type === "retur-penjualan" ? "Retur Penjualan" : "Retur Pembelian");
            const headers = [
                "Nota Retur",
                "Tanggal",
                "Nama Customer/Supplier",
                "NPWP",
                "Nota Asal",
                "DPP",
                "PPN",
                "DPP + PPN",
                "STATUS",
                "IS_RETUR",
                "NOTA_ASAL",
            ];
            const headerRow = ws.addRow(headers);
            headerRow.font = { bold: true, size: 11, color: { argb: "FFFFFFFF" } };
            headerRow.fill = {
                type: "pattern",
                pattern: "solid",
                fgColor: { argb: "FFDC2626" },
            };
            ws.addRow([
                "2601.RET-001",
                "15/03/2026",
                "PT Contoh",
                "00.123.456.7-890.000",
                "2601.00005-1",
                1818182,
                200000,
                2018182,
                type === "retur-penjualan" ? "MASUKAN" : "KELUARAN",
                "TRUE",
                "2601.00005-1",
            ]);
        }
        else if (type === "coretax") {
            const ws = workbook.addWorksheet("Faktur Coretax");
            const headers = [
                "No.",
                "No. Faktur",
                "Tanggal",
                "Referensi",
                "Penjual",
                "NPWP Penjual",
                "Pembeli",
                "NPWP Pembeli",
                "Status",
                "No. Item",
                "Kode",
                "Nama Barang/Jasa",
                "Harga Satuan",
                "Qty",
                "Satuan",
                "Potongan",
                "Subtotal",
                "PPN (11%)",
                "Total DPP+PPN",
                "PPnBM %",
                "PPnBM Rp",
            ];
            const headerRow = ws.addRow(headers);
            headerRow.font = { bold: true, size: 11, color: { argb: "FFFFFFFF" } };
            headerRow.fill = {
                type: "pattern",
                pattern: "solid",
                fgColor: { argb: "FF7C3AED" },
            };
            ws.addRow([
                1,
                "04002600103586977",
                "09 Maret 2026",
                "REF-001",
                "PT Contoh Sukses",
                "00.123.456.7-890.000",
                "PT Pembeli Contoh",
                "00.987.654.3-210.000",
                "KELUARAN",
                1,
                "760400",
                "Barang Contoh",
                50000,
                10,
                "Unit",
                0,
                500000,
                55000,
                555000,
                0,
                0,
            ]);
        }
        else {
            res.status(400).json({
                error: "Type tidak valid. Gunakan: internal, coretax, retur-penjualan, retur-pembelian",
            });
            return;
        }
        res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        res.setHeader("Content-Disposition", `attachment; filename=Template_Faktur_${type}.xlsx`);
        const buffer = await workbook.xlsx.writeBuffer();
        res.send(buffer);
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=export.js.map