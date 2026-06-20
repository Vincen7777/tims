"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const prisma_1 = require("../lib/prisma");
const router = (0, express_1.Router)();
router.get("/", auth_1.authMiddleware, async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = Math.min(parseInt(req.query.limit) || 25, 100);
        const skip = (page - 1) * limit;
        const where = {
            AND: [{ OR: [{ internal: { isDeleted: false } }, { internal: null }] }],
        };
        if (req.query.rekonsiliasi_status)
            where.statusRekonsiliasi = {
                in: req.query.rekonsiliasi_status.split(","),
            };
        if (req.query.flagged === "true")
            where.flaggedBy = { not: null };
        if (req.query.selisih_min || req.query.selisih_max) {
            where.selisihTotal = {};
            if (req.query.selisih_min)
                where.selisihTotal.gte = parseFloat(req.query.selisih_min);
            if (req.query.selisih_max)
                where.selisihTotal.lte = parseFloat(req.query.selisih_max);
        }
        if (req.query.date_from || req.query.date_to) {
            const dateCond = {};
            if (req.query.date_from)
                dateCond.gte = new Date(req.query.date_from);
            if (req.query.date_to)
                dateCond.lte = new Date(req.query.date_to + "T23:59:59.999Z");
            where.AND.push({
                OR: [
                    { internal: { tanggal: dateCond, isDeleted: false } },
                    { internal: null },
                ],
            });
        }
        if (req.query.pending === "true")
            where.resolvedAt = null;
        const [data, total] = await Promise.all([
            prisma_1.prisma.rekonsiliasi.findMany({
                where,
                skip,
                take: limit,
                orderBy: { createdAt: "desc" },
                include: {
                    internal: {
                        select: {
                            id: true,
                            tanggal: true,
                            namaCustomer: true,
                            dpp: true,
                            ppn: true,
                            dppPpn: true,
                            status: true,
                            notaJual: true,
                        },
                    },
                    coretax: {
                        select: {
                            id: true,
                            tanggal: true,
                            subtotal: true,
                            ppn11: true,
                            totalDppPpn: true,
                            referensi: true,
                        },
                    },
                    flagger: { select: { id: true, nama: true } },
                },
            }),
            prisma_1.prisma.rekonsiliasi.count({ where }),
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
    }
    catch (error) {
        next(error);
    }
});
router.patch("/:id/flag", auth_1.authMiddleware, (0, auth_1.requireRole)("TAX_ADMIN", "TAX_MANAGER", "SYSTEM_ADMIN"), async (req, res, next) => {
    try {
        const { catatan } = req.body;
        const updated = await prisma_1.prisma.rekonsiliasi.update({
            where: { id: req.params.id },
            data: {
                flaggedBy: req.user.id,
                flaggedAt: new Date(),
                catatan: catatan || undefined,
            },
        });
        await prisma_1.prisma.timelineLog.create({
            data: {
                rekonsiliasiId: updated.id,
                noFaktur: updated.noFaktur,
                eventType: "FAKTUR_DIFLAG",
                deskripsi: catatan || "Faktur di-flag",
                metadata: { flaggedBy: req.user.nama },
            },
        });
        res.json(updated);
    }
    catch (error) {
        next(error);
    }
});
router.patch("/:id/resolve", auth_1.authMiddleware, (0, auth_1.requireRole)("TAX_MANAGER", "SYSTEM_ADMIN"), async (req, res, next) => {
    try {
        const { catatan } = req.body;
        const updated = await prisma_1.prisma.rekonsiliasi.update({
            where: { id: req.params.id },
            data: { resolvedAt: new Date(), catatan: catatan || undefined },
        });
        await prisma_1.prisma.timelineLog.create({
            data: {
                rekonsiliasiId: updated.id,
                noFaktur: updated.noFaktur,
                eventType: "REKONSILIASI_DIRESOLVE",
                deskripsi: catatan || "Resolved",
                metadata: { resolvedBy: req.user.nama },
            },
        });
        res.json(updated);
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=rekonsiliasi.js.map