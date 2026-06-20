"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const reconciliationService_1 = require("../services/reconciliationService");
const prisma_1 = require("../lib/prisma");
const router = (0, express_1.Router)();
// GET /api/v1/rekap/customer
router.get("/customer", auth_1.authMiddleware, async (req, res, next) => {
    try {
        const { date_from, date_to } = req.query;
        const data = await (0, reconciliationService_1.getRekapCustomer)(date_from, date_to);
        res.json(data);
    }
    catch (error) {
        next(error);
    }
});
// GET /api/v1/rekap/supplier
router.get("/supplier", auth_1.authMiddleware, async (req, res, next) => {
    try {
        const { date_from, date_to } = req.query;
        const data = await (0, reconciliationService_1.getRekapSupplier)(date_from, date_to);
        res.json(data);
    }
    catch (error) {
        next(error);
    }
});
// GET /rekap/detail/:npwp — Detail faktur per customer/supplier
router.get("/detail/:npwp", auth_1.authMiddleware, async (req, res, next) => {
    try {
        const { npwp } = req.params;
        const { date_from, date_to } = req.query;
        const dateFilter = {};
        if (date_from || date_to) {
            dateFilter.tanggal = {};
            if (date_from)
                dateFilter.tanggal.gte = new Date(date_from);
            if (date_to)
                dateFilter.tanggal.lte = new Date(date_to + "T23:59:59.999Z");
        }
        const faktur = await prisma_1.prisma.fakturInternal.findMany({
            where: { npwp, isDeleted: false, ...dateFilter },
            include: {
                rekonsiliasi: {
                    select: {
                        statusRekonsiliasi: true,
                        selisihDpp: true,
                        selisihPpn: true,
                        selisihTotal: true,
                    },
                },
            },
            orderBy: { tanggal: "desc" },
        });
        const result = faktur.map((f) => ({
            noFaktur: f.noFaktur,
            tanggal: f.tanggal,
            namaCustomer: f.namaCustomer,
            npwp: f.npwp,
            dpp: Number(f.dpp || 0),
            ppn: Number(f.ppn || 0),
            dppPpn: Number(f.dppPpn || 0),
            notaJual: f.notaJual,
            status: f.status,
            statusRekonsiliasi: f.rekonsiliasi?.[0]?.statusRekonsiliasi || null,
            selisihDpp: Number(f.rekonsiliasi?.[0]?.selisihDpp || 0),
            selisihPpn: Number(f.rekonsiliasi?.[0]?.selisihPpn || 0),
            selisihTotal: Number(f.rekonsiliasi?.[0]?.selisihTotal || 0),
        }));
        res.json(result);
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=rekap.js.map