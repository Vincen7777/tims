"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const prisma_1 = require("../lib/prisma");
const router = (0, express_1.Router)();
router.get("/summary", auth_1.authMiddleware, async (req, res, next) => {
    try {
        // Filter by faktur tanggal (not created_at)
        const where = {
            OR: [{ internal: { isDeleted: false } }, { internal: null }],
        };
        if (req.query.date_from || req.query.date_to) {
            const dateCond = {};
            if (req.query.date_from)
                dateCond.gte = new Date(req.query.date_from);
            if (req.query.date_to)
                dateCond.lte = new Date(req.query.date_to + "T23:59:59.999Z");
            // Filter on internal faktur's tanggal
            where.AND = [
                {
                    OR: [
                        { internal: { tanggal: dateCond, isDeleted: false } },
                        { internal: null },
                    ],
                },
            ];
        }
        const rekons = await prisma_1.prisma.rekonsiliasi.findMany({
            where,
            select: {
                statusRekonsiliasi: true,
                selisihTotal: true,
                selisihDpp: true,
                selisihPpn: true,
                resolvedAt: true,
            },
        });
        const totalFaktur = rekons.length;
        const matchCount = rekons.filter((r) => r.statusRekonsiliasi === "MATCH").length;
        const selisihCount = totalFaktur - matchCount;
        const pendingCount = rekons.filter((r) => r.statusRekonsiliasi !== "MATCH" && !r.resolvedAt).length;
        const totalEksposur = Math.abs(rekons.reduce((s, r) => s + Number(r.selisihDpp || 0) + Number(r.selisihPpn || 0), 0));
        const selisihNonMatch = rekons.filter((r) => r.statusRekonsiliasi !== "MATCH" && Number(r.selisihDpp || 0) !== 0);
        const rataSelisih = selisihNonMatch.length > 0
            ? selisihNonMatch.reduce((s, r) => s + Math.abs(Number(r.selisihDpp || 0)), 0) / selisihNonMatch.length
            : 0;
        const matchRate = totalFaktur > 0 ? ((matchCount / totalFaktur) * 100).toFixed(1) : "0";
        res.json({
            totalFaktur,
            fakturMatch: matchCount,
            totalSelisih: selisihCount,
            pendingResolve: pendingCount,
            matchRate: parseFloat(matchRate),
            totalEksposurSelisih: totalEksposur,
            rataRataSelisihDpp: rataSelisih,
        });
    }
    catch (error) {
        next(error);
    }
});
router.get("/tren", auth_1.authMiddleware, async (req, res, next) => {
    try {
        const granularity = req.query.granularity || "day";
        const dateClause = req.query.date_from || req.query.date_to
            ? `AND i.tanggal >= '${req.query.date_from || "2000-01-01"}' AND i.tanggal <= '${req.query.date_to || "2099-12-31"}'`
            : "";
        const trend = await prisma_1.prisma.$queryRawUnsafe(`
        SELECT TO_CHAR(i.tanggal, '${granularity === "month" ? "YYYY-MM" : "YYYY-MM-DD"}') as period,
          COUNT(*)::int as total_faktur,
          COUNT(CASE WHEN r.status_rekonsiliasi = 'MATCH' THEN 1 END)::int as faktur_match,
          COALESCE(SUM(ABS(r.selisih_dpp)), 0) as total_dpp,
          COALESCE(SUM(ABS(r.selisih_ppn)), 0) as total_ppn
        FROM rekonsiliasi r
        JOIN faktur_internal i ON r.internal_id = i.id AND i.is_deleted = false
        WHERE 1=1 ${dateClause}
        GROUP BY period ORDER BY period ASC
      `);
        res.json(trend);
    }
    catch (error) {
        next(error);
    }
});
router.get("/uang-muka", auth_1.authMiddleware, async (req, res, next) => {
    try {
        // Ambil semua faktur uang muka (KELUARAN + is_uang_muka = true)
        const uangMukaList = await prisma_1.prisma.fakturInternal.findMany({
            where: { status: "KELUARAN", isUangMuka: true, isDeleted: false },
            orderBy: { tanggal: "desc" },
        });
        const result = [];
        for (const um of uangMukaList) {
            // Cari pelunasan: faktur yang nota_uang_muka = nota_jual uang muka ini
            const pelunasan = await prisma_1.prisma.fakturInternal.findMany({
                where: {
                    notaUangMuka: um.notaJual || "",
                    isDeleted: false,
                },
                select: {
                    noFaktur: true,
                    notaJual: true,
                    dppPpn: true,
                    dipotongDp: true,
                    tanggal: true,
                },
            });
            const totalDipotong = pelunasan.reduce((s, p) => s + Number(p.dipotongDp || 0), 0);
            const sisa = Number(um.dppPpn || 0) - totalDipotong;
            // Update sisa di database
            if (Number(um.sisaUangMuka || 0) !== sisa) {
                await prisma_1.prisma.fakturInternal.update({
                    where: { id: um.id },
                    data: { sisaUangMuka: Math.max(0, sisa) },
                });
            }
            result.push({
                noFaktur: um.noFaktur,
                namaCustomer: um.namaCustomer,
                notaJual: um.notaJual,
                totalUangMuka: Number(um.dppPpn || 0),
                totalDipotong,
                sisa: Math.max(0, sisa),
                status: sisa <= 0
                    ? "LUNAS"
                    : totalDipotong > 0
                        ? "LUNAS SEBAGIAN"
                        : "BELUM LUNAS",
                pelunasan: pelunasan.map((p) => ({
                    noFaktur: p.noFaktur,
                    notaJual: p.notaJual,
                    nilaiNota: Number(p.dppPpn || 0),
                    dipotongDp: Number(p.dipotongDp || 0),
                    sisaNota: Number(p.dppPpn || 0) - Number(p.dipotongDp || 0),
                    tanggal: p.tanggal,
                })),
            });
        }
        res.json(result);
    }
    catch (error) {
        next(error);
    }
});
// GET /statistik/retur — Monitoring retur pembelian & penjualan
router.get("/retur", auth_1.authMiddleware, async (req, res, next) => {
    try {
        // Filter by tanggal
        const returWhere = { isRetur: true, isDeleted: false };
        if (req.query.date_from || req.query.date_to) {
            returWhere.tanggal = {};
            if (req.query.date_from)
                returWhere.tanggal.gte = new Date(req.query.date_from);
            if (req.query.date_to)
                returWhere.tanggal.lte = new Date(req.query.date_to + "T23:59:59.999Z");
        }
        const returList = await prisma_1.prisma.fakturInternal.findMany({
            where: returWhere,
            orderBy: { tanggal: "desc" },
        });
        const returMap = new Map();
        for (const r of returList) {
            const key = r.notaAsal || r.noFaktur;
            if (!returMap.has(key)) {
                const original = await prisma_1.prisma.fakturInternal.findFirst({
                    where: {
                        notaJual: r.notaAsal || "",
                        isRetur: false,
                        isDeleted: false,
                    },
                    select: {
                        noFaktur: true,
                        dppPpn: true,
                        namaCustomer: true,
                        status: true,
                    },
                });
                returMap.set(key, {
                    noFaktur: r.noFaktur,
                    namaCustomer: r.namaCustomer,
                    status: r.status,
                    notaAsal: r.notaAsal || "",
                    original: original || null,
                    retur: [],
                });
            }
            returMap.get(key).retur.push({
                noFaktur: r.noFaktur,
                notaJual: r.notaJual,
                dppPpn: Math.abs(Number(r.dppPpn || 0)),
                tanggal: r.tanggal,
            });
        }
        const result = [];
        for (const [_, data] of returMap) {
            const totalRetur = data.retur.reduce((s, r) => s + r.dppPpn, 0);
            const nilaiAwal = Number(data.original?.dppPpn || 0);
            result.push({
                noFakturAsli: data.original?.noFaktur || data.noFaktur,
                namaCustomer: data.original?.namaCustomer || data.namaCustomer,
                status: data.original?.status || data.status,
                notaAsal: data.notaAsal,
                nilaiAwal,
                totalRetur,
                nilaiSetelahRetur: nilaiAwal - totalRetur,
                retur: data.retur,
            });
        }
        res.json(result);
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=statistik.js.map