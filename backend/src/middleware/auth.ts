import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { Role } from "@prisma/client";
import { prisma } from "../lib/prisma";

export interface AuthRequest extends Request {
  user?: { id: string; username: string; role: Role; nama: string };
}

export const authMiddleware = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({ error: "Token tidak ditemukan" });
      return;
    }
    const token = authHeader.split(" ")[1];
    const secret = process.env.JWT_SECRET || "default-secret";
    const decoded = jwt.verify(token, secret) as {
      id: string;
      username: string;
      role: Role;
      nama: string;
    };

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        username: true,
        role: true,
        nama: true,
        is_active: true,
      },
    });
    if (!user || !user.is_active) {
      res.status(401).json({ error: "User tidak aktif atau tidak ditemukan" });
      return;
    }
    req.user = {
      id: user.id,
      username: user.username,
      role: user.role,
      nama: user.nama,
    };
    next();
  } catch {
    res.status(401).json({ error: "Token tidak valid atau kadaluarsa" });
  }
};

export const requireRole = (...roles: Role[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: "Autentikasi diperlukan" });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: "Akses ditolak" });
      return;
    }
    next();
  };
};
