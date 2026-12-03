import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || password.length < 12) {
    throw new Error("Set ADMIN_EMAIL dan ADMIN_PASSWORD (min 12 karakter) sebelum seed.");
  }
  await prisma.admin.upsert({
    where: { email },
    update: {},
    create: { name: "Admin", email, password: await bcrypt.hash(password, 12) },
  });
}

main().finally(() => prisma.$disconnect());
