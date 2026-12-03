import { NextResponse } from "next/server";
import { handle } from "@/server/http";
import { authenticate, revokeToken } from "@/server/auth";

export const DELETE = handle(async (req) => {
  const { jti, exp } = await authenticate(req);
  await revokeToken(jti, exp);
  return NextResponse.json({ success: true, message: "Logout berhasil" });
});
