import { Router, Response, NextFunction } from "express";
import { getFakturList, getFakturDetail } from "../services/fakturService";
import { authMiddleware, requireRole, AuthRequest } from "../middleware/auth";
import { prisma } from "../lib/prisma";

const router = Router();

// GET /api/v1/faktur
router.get(
  "/",
  authMiddleware,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const {
        page,
        limit,
        search,
        date_from,
        date_to,
        status,
        rekonsiliasi_status,
      } = req.query;

      const result = await getFakturList({
        page: page ? parseInt(page as string) : undefined,
        limit: limit ? parseInt(limit as string) : undefined,
        search: search as string,
        dateFrom: date_from as string,
        dateTo: date_to as string,
        status: status as string,
        rekonsiliasiStatus: rekonsiliasi_status as string,
      });

      res.json(result);
    } catch (error) {
      next(error);
    }
  },
);

// GET /api/v1/faktur/:no_faktur
router.get(
  "/:no_faktur",
  authMiddleware,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { no_faktur } = req.params;

      const detail = await getFakturDetail(no_faktur as string);

      if (!detail) {
        res.status(404).json({ error: "Faktur tidak ditemukan" });
        return;
      }

      res.json(detail);
    } catch (error) {
      next(error);
    }
  },
);

// DELETE /api/v1/faktur/:no_faktur (soft delete)
router.delete(
  "/:no_faktur",
  authMiddleware,
  requireRole("TAX_ADMIN", "TAX_MANAGER", "SYSTEM_ADMIN"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { no_faktur } = req.params;

      const internal = await prisma.fakturInternal.findUnique({
        where: { noFaktur: no_faktur as string },
      });
      const coretax = await prisma.fakturCoretax.findUnique({
        where: { noFaktur: no_faktur as string },
      });

      if (!internal && !coretax) {
        res.status(404).json({ error: "Faktur tidak ditemukan" });
        return;
      }

      // Soft delete internal & coretax
      const updates: Promise<any>[] = [];
      if (internal)
        updates.push(
          prisma.fakturInternal.update({
            where: { noFaktur: no_faktur as string },
            data: { isDeleted: true },
          }),
        );
      if (coretax)
        updates.push(
          prisma.fakturCoretax.update({
            where: { noFaktur: no_faktur as string },
            data: { isDeleted: true },
          }),
        );
      await Promise.all(updates);

      res.json({
        message: "Faktur berhasil dihapus (soft delete)",
        noFaktur: no_faktur,
      });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
