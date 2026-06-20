import { Router, Response, NextFunction } from "express";
import { authMiddleware, AuthRequest } from "../middleware/auth";
import {
  getRekapCustomer,
  getRekapSupplier,
} from "../services/reconciliationService";
import { prisma } from "../lib/prisma";

const router = Router();

// GET /api/v1/rekap/customer
router.get(
  "/customer",
  authMiddleware,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { date_from, date_to } = req.query;
      const data = await getRekapCustomer(
        date_from as string,
        date_to as string,
      );
      res.json(data);
    } catch (error) {
      next(error);
    }
  },
);

// GET /api/v1/rekap/supplier
router.get(
  "/supplier",
  authMiddleware,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { date_from, date_to } = req.query;
      const data = await getRekapSupplier(
        date_from as string,
        date_to as string,
      );
      res.json(data);
    } catch (error) {
      next(error);
    }
  },
);

// GET /rekap/detail/:npwp — Detail faktur per customer/supplier
router.get(
  "/detail/:npwp",
  authMiddleware,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { npwp } = req.params;
      const { date_from, date_to } = req.query;

      const dateFilter: any = {};
      if (date_from || date_to) {
        dateFilter.tanggal = {};
        if (date_from) dateFilter.tanggal.gte = new Date(date_from as string);
        if (date_to)
          dateFilter.tanggal.lte = new Date(
            (date_to as string) + "T23:59:59.999Z",
          );
      }

      const faktur = await prisma.fakturInternal.findMany({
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

      const result = faktur.map((f: any) => ({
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
    } catch (error) {
      next(error);
    }
  },
);

export default router;
