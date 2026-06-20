import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { errorHandler } from "./middleware/errorHandler";
import { requestLogger } from "./middleware/requestLogger";
import { prisma } from "./lib/prisma";

import authRoutes from "./routes/auth";
import fakturRoutes from "./routes/faktur";
import uploadRoutes from "./routes/upload";
import rekonsiliasiRoutes from "./routes/rekonsiliasi";
import rekapRoutes from "./routes/rekap";
import statistikRoutes from "./routes/statistik";
import exportRoutes from "./routes/export";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger);

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/faktur", fakturRoutes);
app.use("/api/v1/faktur", uploadRoutes);
app.use("/api/v1/rekonsiliasi", rekonsiliasiRoutes);
app.use("/api/v1/rekap", rekapRoutes);
app.use("/api/v1/statistik", statistikRoutes);
app.use("/api/v1/export", exportRoutes);

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

app.use(errorHandler);

process.on("SIGTERM", async () => {
  await prisma.$disconnect();
  process.exit(0);
});
process.on("SIGINT", async () => {
  await prisma.$disconnect();
  process.exit(0);
});

app.listen(PORT, () => {
  console.log(`\n🚀 TIMS API Server running on http://localhost:${PORT}`);
  console.log(`📋 Health check: http://localhost:${PORT}/api/health`);
});

export { app, prisma };
