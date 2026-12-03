import { NextRequest } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs"; // cek: Select-String -Path package.json -Pattern "bcrypt|argon"
import { prisma } from "@/server/prisma";
import { HttpError, ok, readJson } from "@/server/http";
import { signToken, authenticate, requireAdmin, revokeToken } from "@/server/auth";

const loginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid"),
  password: z.string().min(1, "Password wajib diisi"),
});

// ─── Auth ────────────────────────────────────────────────────────────────────
export async function login(req: NextRequest): Promise<Response> {
  const { email, password } = loginSchema.parse(await readJson(req));

  const admin = await prisma.admin.findUnique({ where: { email } });
  if (!admin || !(await bcrypt.compare(password, admin.password))) {
    throw new HttpError(401, "Email atau password salah");
  }

  const token = await signToken(admin.id);
  return ok({ id: admin.id, name: admin.name, email: admin.email }, { token });
}

export async function account(req: NextRequest, logout: boolean): Promise<Response> {
  if (!logout) {
    const admin = await requireAdmin(req);
    return ok(admin);
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const auth: any = await authenticate(req); // cocokkan dengan nilai kembalian authenticate()
  await revokeToken(auth.jti, auth.exp);
  return ok(null, { message: "Berhasil logout" });
}

// ─── Belum diimplementasikan (stub 501) ──────────────────────────────────────
const todo = (name: string): never => {
  throw new HttpError(501, `${name} belum diimplementasikan`);
};

export async function vehicles(_req: NextRequest, _id?: number): Promise<Response> {
  return todo("vehicles");
}
export async function sop(
  _req: NextRequest,
  _id?: number,
  _download = false
): Promise<Response> {
  return todo("sop");
}
export async function createBooking(_req: NextRequest): Promise<Response> {
  return todo("createBooking");
}
export async function readBookings(
  _kind: string,
  _id?: number | null,
  _params?: URLSearchParams
): Promise<Response> {
  return todo("readBookings");
}
export async function review(
  _req: NextRequest,
  _id: number,
  _approve: boolean
): Promise<Response> {
  return todo("review");
}
export async function letter(_id: number, _nrp: string): Promise<Response> {
  return todo("letter");
}