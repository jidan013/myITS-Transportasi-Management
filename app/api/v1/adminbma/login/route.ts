import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { handle, HttpError, readJson } from "@/server/http";
import { prisma } from "@/server/prisma";
import { signToken } from "@/server/auth";
import { loginSchema } from "@/server/validators";
import { clientIp, rateLimit } from "@/server/rate-limit";

// hash palsu agar waktu respons sama baik email ada maupun tidak (anti user-enumeration)
const DUMMY_HASH = bcrypt.hashSync("dummy-password", 10);
const WINDOW = 15 * 60 * 1000;

// POST /api/v1/adminbma/login
export const POST = handle(async (req) => {
  rateLimit(`login:ip:${clientIp(req)}`, 20, WINDOW);
  const body = loginSchema.parse(await readJson(req));
  rateLimit(`login:email:${body.email}`, 5, WINDOW);

  const admin = await prisma.admin.findUnique({ where: { email: body.email } });
  const hash = admin ? admin.password.replace(/^\$2y\$/, () => "$2b$") : DUMMY_HASH;
  const valid = await bcrypt.compare(body.password, hash);

  if (!admin || !valid) throw new HttpError(401, "Email atau password salah");

  const token = await signToken(admin.id);
  return NextResponse.json({
    success: true,
    message: "Login berhasil",
    token,
    user: { id: admin.id, name: admin.name, email: admin.email },
  });
});
