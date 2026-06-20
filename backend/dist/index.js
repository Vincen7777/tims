"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.prisma = exports.app = void 0;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const errorHandler_1 = require("./middleware/errorHandler");
const requestLogger_1 = require("./middleware/requestLogger");
const prisma_1 = require("./lib/prisma");
Object.defineProperty(exports, "prisma", { enumerable: true, get: function () { return prisma_1.prisma; } });
const auth_1 = __importDefault(require("./routes/auth"));
const faktur_1 = __importDefault(require("./routes/faktur"));
const upload_1 = __importDefault(require("./routes/upload"));
const rekonsiliasi_1 = __importDefault(require("./routes/rekonsiliasi"));
const rekap_1 = __importDefault(require("./routes/rekap"));
const statistik_1 = __importDefault(require("./routes/statistik"));
const export_1 = __importDefault(require("./routes/export"));
dotenv_1.default.config();
const app = (0, express_1.default)();
exports.app = app;
const PORT = process.env.PORT || 3001;
app.use((0, cors_1.default)());
app.use(express_1.default.json());
app.use(express_1.default.urlencoded({ extended: true }));
app.use(requestLogger_1.requestLogger);
app.use("/api/v1/auth", auth_1.default);
app.use("/api/v1/faktur", faktur_1.default);
app.use("/api/v1/faktur", upload_1.default);
app.use("/api/v1/rekonsiliasi", rekonsiliasi_1.default);
app.use("/api/v1/rekap", rekap_1.default);
app.use("/api/v1/statistik", statistik_1.default);
app.use("/api/v1/export", export_1.default);
app.get("/api/health", (_req, res) => {
    res.json({
        status: "ok",
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
    });
});
app.use(errorHandler_1.errorHandler);
process.on("SIGTERM", async () => {
    await prisma_1.prisma.$disconnect();
    process.exit(0);
});
process.on("SIGINT", async () => {
    await prisma_1.prisma.$disconnect();
    process.exit(0);
});
app.listen(PORT, () => {
    console.log(`\n🚀 TIMS API Server running on http://localhost:${PORT}`);
    console.log(`📋 Health check: http://localhost:${PORT}/api/health`);
});
//# sourceMappingURL=index.js.map