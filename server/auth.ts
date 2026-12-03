import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { randomUUID } from "crypto";
import { prisma } from "./prisma";
import { HttpError } from "./http";

const ISSUER = "bma-api";
const AUDIENCE = "bma-admin";

const secret = () => {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 32) {
    throw new Error("JWT_SECRET wajib diset (minimal 32 karakter)");
  }
  return new TextEncoder().encode(s);
};

export async function signToken(adminId: number): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(adminId))
    .setJti(randomUUID())
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(process.env.JWT_EXPIRES_IN ?? "1d")
    .sign(secret());
}

const unauth = () => new HttpError(401, "Unauthenticated.");

/** Verifikasi Bearer token: algoritma dikunci, issuer/audience dicek, cek revokasi, admin harus masih ada */
export async function authenticate(req: Request) {
  const match = /^Bearer (.+)$/i.exec(req.headers.get("authorization") ?? "");
  if (!match) throw unauth();

  const key = secret(); // error konfigurasi tidak disamarkan jadi 401
  let payload: JWTPayload;
  try {
    ({ payload } = await jwtVerify(match[1], key, {
      algorithms: ["HS256"],
      issuer: ISSUER,
      audience: AUDIENCE,
    }));
  } catch {
    throw unauth();
  }

  const adminId = Number(payload.sub);
  if (!payload.jti || !payload.exp || !Number.isInteger(adminId)) throw unauth();

  const revoked = await prisma.revokedToken.findUnique({ where: { jti: payload.jti } });
  if (revoked) throw unauth();

  const admin = await prisma.admin.findUnique({
    where: { id: adminId },
    select: { id: true, name: true, email: true },
  });
  if (!admin) throw unauth();

  return { admin, jti: payload.jti, exp: payload.exp };
}

export async function requireAdmin(req: Request) {
  return (await authenticate(req)).admin;
}

/** Tanpa header Authorization -> null (publik). Token ada tapi tidak valid -> 401. */
export async function optionalAdmin(req: Request) {
  if (!req.headers.get("authorization")) return null;
  return requireAdmin(req);
}

/** Logout sungguhan (setara Sanctum delete token) */
export async function revokeToken(jti: string, exp: number) {
  await prisma.revokedToken.upsert({
    where: { jti },
    update: {},
    create: { jti, expires_at: new Date(exp * 1000) },
  });
  await prisma.revokedToken.deleteMany({ where: { expires_at: { lt: new Date() } } });
}


