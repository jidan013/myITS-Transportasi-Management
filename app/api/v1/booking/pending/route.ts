import { NextResponse } from "next/server";
import { handle } from "@/server/http";
import { prisma } from "@/server/prisma";
import { optionalAdmin } from "@/server/auth";
import { toPublicBooking } from "@/server/public";
import { clientIp, rateLimit } from "@/server/rate-limit";

// GET /api/v1/booking/pending — admin: data lengkap; publik: disamarkan
export const GET = handle(async (req) => {
  const admin = await optionalAdmin(req);
  if (!admin) rateLimit(`pending:${clientIp(req)}`, 60, 5 * 60 * 1000);

  const rows = await prisma.booking.findMany({
    where: { status: "menunggu" },
    include: { vehicle: true },
    orderBy: { created_at: "asc" },
    ...(admin ? {} : { take: 200 }),
  });
  const data = admin ? rows : rows.map(toPublicBooking);
  return NextResponse.json({ success: true, data, total: data.length });
});