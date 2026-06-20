"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireRole = exports.authMiddleware = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const prisma_1 = require("../lib/prisma");
const authMiddleware = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            res.status(401).json({ error: "Token tidak ditemukan" });
            return;
        }
        const token = authHeader.split(" ")[1];
        const secret = process.env.JWT_SECRET || "default-secret";
        const decoded = jsonwebtoken_1.default.verify(token, secret);
        const user = await prisma_1.prisma.user.findUnique({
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
    }
    catch {
        res.status(401).json({ error: "Token tidak valid atau kadaluarsa" });
    }
};
exports.authMiddleware = authMiddleware;
const requireRole = (...roles) => {
    return (req, res, next) => {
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
exports.requireRole = requireRole;
//# sourceMappingURL=auth.js.map