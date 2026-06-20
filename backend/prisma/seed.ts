import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/prisma";

async function main() {
  console.log("🌱 Seeding users...\n");

  const passwordHash = await bcrypt.hash("Password123!", 10);

  const users = [
    {
      username: "admin",
      email: "admin@tims.local",
      nama: "System Admin",
      role: "SYSTEM_ADMIN" as const,
    },
    {
      username: "tax_manager",
      email: "manager@tims.local",
      nama: "Tax Manager",
      role: "TAX_MANAGER" as const,
    },
    {
      username: "tax_admin",
      email: "admin_tax@tims.local",
      nama: "Tax Admin",
      role: "TAX_ADMIN" as const,
    },
    {
      username: "controller",
      email: "controller@tims.local",
      nama: "Finance Controller",
      role: "CONTROLLER" as const,
    },
    {
      username: "viewer",
      email: "viewer@tims.local",
      nama: "Tax Viewer",
      role: "VIEWER" as const,
    },
  ];

  for (const user of users) {
    await prisma.user.upsert({
      where: { username: user.username },
      update: {},
      create: { ...user, password: passwordHash },
    });
    console.log(`  ✅ ${user.username} (${user.role})`);
  }

  console.log("\n🌱 Users selesai!");
  console.log(
    "📥 Jalankan: npx tsx prisma/import-real-data.ts untuk import data Excel",
  );
}

main()
  .catch((e) => {
    console.error("❌", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
