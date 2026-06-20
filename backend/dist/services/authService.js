"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.login = login;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const errorHandler_1 = require("../middleware/errorHandler");
const prisma_1 = require("../lib/prisma");
const JWT_SECRET = process.env.JWT_SECRET || "default-secret";
const JWT_EXPIRES_IN = "4h";
async function login(input) {
    const user = await prisma_1.prisma.user.findUnique({
        where: { username: input.username },
    });
    if (!user || !user.is_active) {
        throw new errorHandler_1.ApiError(401, "Username atau password salah");
    }
    const isValidPassword = await bcryptjs_1.default.compare(input.password, user.password);
    if (!isValidPassword) {
        throw new errorHandler_1.ApiError(401, "Username atau password salah");
    }
    const tokenPayload = {
        id: user.id,
        username: user.username,
        role: user.role,
        nama: user.nama,
    };
    const token = jsonwebtoken_1.default.sign(tokenPayload, JWT_SECRET, {
        expiresIn: JWT_EXPIRES_IN,
    });
    return {
        token,
        user: {
            id: user.id,
            username: user.username,
            nama: user.nama,
            role: user.role,
        },
    };
}
//# sourceMappingURL=authService.js.map