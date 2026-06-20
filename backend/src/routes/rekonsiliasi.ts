import { Router, Response, NextFunction } from "express";
import { authMiddleware, requireRole, AuthRequest } from "../middleware/auth";
import { prisma } from "../lib/prisma";

const router = Router();

router.get(
  "/",
  authMiddleware,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = Math.min(parseInt(req.query.limit as string) || 25, 100);
      const skip = (page - 1) * limit;
      const where: any = {
        AND: [{ OR: [{ internal: { isDeleted: false } }, { internal: null }] }],
      };
      if (req.query.rekonsiliasi_status)
        where.statusRekonsiliasi = {
          in: (req.query.rekonsiliasi_status as string).split(","),
        };
      if (req.query.flagged === "true") where.flaggedBy = { not: null };
      if (req.query.selisih_min || req.query.selisih_max) {
        where.selisihTotal = {};
        if (req.query.selisih_min)
          where.selisihTotal.gte = parseFloat(req.query.selisih_min as string);
        if (req.query.selisih_max)
          where.selisihTotal.lte = parseFloat(req.query.selisih_max as string);
      }
      if (req.query.date_from || req.query.date_to) {
        const dateCond: any = {};
        if (req.query.date_from)
          dateCond.gte = new Date(req.query.date_from as string);
        if (req.query.date_to)
          dateCond.lte = new Date(
            (req.query.date_to as string) + "T23:59:59.999Z",
          );
        where.AND.push({
          OR: [
            { internal: { tanggal: dateCond, isDeleted: false } },
            { internal: null },
          ],
        });
      }
      if (req.query.pending === "true") where.resolvedAt = null;

      const [data, total] = await Promise.all([
        prisma.rekonsiliasi.findMany({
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
        prisma.rekonsiliasi.count({ where }),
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

router.patch(
  "/:id/flag",
  authMiddleware,
  requireRole("TAX_ADMIN", "TAX_MANAGER", "SYSTEM_ADMIN"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { catatan } = req.body;
      const updated = await prisma.rekonsiliasi.update({
        where: { id: req.params.id as string },
        data: {
          flaggedBy: req.user!.id,
          flaggedAt: new Date(),
          catatan: catatan || undefined,
        },
      });
      await prisma.timelineLog.create({
        data: {
          rekonsiliasiId: updated.id,
          noFaktur: updated.noFaktur,
          eventType: "FAKTUR_DIFLAG",
          deskripsi: catatan || "Faktur di-flag",
          metadata: { flaggedBy: req.user!.nama },
        },
      });
      res.json(updated);
    } catch (error) {
      next(error);
    }
  },
);

router.patch(
  "/:id/resolve",
  authMiddleware,
  requireRole("TAX_MANAGER", "SYSTEM_ADMIN"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { catatan } = req.body;
      const updated = await prisma.rekonsiliasi.update({
        where: { id: req.params.id as string },
        data: { resolvedAt: new Date(), catatan: catatan || undefined },
      });
      await prisma.timelineLog.create({
        data: {
          rekonsiliasiId: updated.id,
          noFaktur: updated.noFaktur,
          eventType: "REKONSILIASI_DIRESOLVE",
          deskripsi: catatan || "Resolved",
          metadata: { resolvedBy: req.user!.nama },
        },
      });
      res.json(updated);
    } catch (error) {
      next(error);
    }
  },
);

export default router;
