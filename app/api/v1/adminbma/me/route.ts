import { NextResponse } from "next/server";
import { handle } from "@/server/http";
import { requireAdmin } from "@/server/auth";

export const GET = handle(async (req) => {
  const admin = await requireAdmin(req);
  return NextResponse.json({
    success: true,
    user: { id: admin.id, name: admin.name, email: admin.email },
  });
});