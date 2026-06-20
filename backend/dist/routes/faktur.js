"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const fakturService_1 = require("../services/fakturService");
const auth_1 = require("../middleware/auth");
const prisma_1 = require("../lib/prisma");
const router = (0, express_1.Router)();
// GET /api/v1/faktur
router.get("/", auth_1.authMiddleware, async (req, res, next) => {
    try {
        const { page, limit, search, date_from, date_to, status, rekonsiliasi_status, } = req.query;
        const result = await (0, fakturService_1.getFakturList)({
            page: page ? parseInt(page) : undefined,
            limit: limit ? parseInt(limit) : undefined,
            search: search,
            dateFrom: date_from,
            dateTo: date_to,
            status: status,
            rekonsiliasiStatus: rekonsiliasi_status,
        });
        res.json(result);
    }
    catch (error) {
        next(error);
    }
});
// GET /api/v1/faktur/:no_faktur
router.get("/:no_faktur", auth_1.authMiddleware, async (req, res, next) => {
    try {
        const { no_faktur } = req.params;
        const detail = await (0, fakturService_1.getFakturDetail)(no_faktur);
        if (!detail) {
            res.status(404).json({ error: "Faktur tidak ditemukan" });
            return;
        }
        res.json(detail);
    }
    catch (error) {
        next(error);
    }
});
// DELETE /api/v1/faktur/:no_faktur (soft delete)
router.delete("/:no_faktur", auth_1.authMiddleware, (0, auth_1.requireRole)("TAX_ADMIN", "TAX_MANAGER", "SYSTEM_ADMIN"), async (req, res, next) => {
    try {
        const { no_faktur } = req.params;
        const internal = await prisma_1.prisma.fakturInternal.findUnique({
            where: { noFaktur: no_faktur },
        });
        const coretax = await prisma_1.prisma.fakturCoretax.findUnique({
            where: { noFaktur: no_faktur },
        });
        if (!internal && !coretax) {
            res.status(404).json({ error: "Faktur tidak ditemukan" });
            return;
        }
        // Soft delete internal & coretax
        const updates = [];
        if (internal)
            updates.push(prisma_1.prisma.fakturInternal.update({
                where: { noFaktur: no_faktur },
                data: { isDeleted: true },
            }));
        if (coretax)
            updates.push(prisma_1.prisma.fakturCoretax.update({
                where: { noFaktur: no_faktur },
                data: { isDeleted: true },
            }));
        await Promise.all(updates);
        res.json({
            message: "Faktur berhasil dihapus (soft delete)",
            noFaktur: no_faktur,
        });
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=faktur.js.map