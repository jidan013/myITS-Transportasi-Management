import { NextResponse } from "next/server";
import { handle } from "@/server/http";
import { prisma } from "@/server/prisma";
import { nrpSchema } from "@/server/validators";
import { clientIp, rateLimit } from "@/server/rate-limit";
import { toOwnBooking } from "@/server/public";

const notFound = () =>
  NextResponse.json(
    { success: false, message: "Tidak ada booking untuk NRP tersebut" },
    { status: 404 },
  );

// GET /api/v1/booking/check/:nrp (publik, dibatasi) — 404 jika kosong
export const GET = handle(async (req, { params }: { params: Promise<{ nrp: string }> }) => {
  rateLimit(`check:${clientIp(req)}`, 30, 5 * 60 * 1000);

  const parsed = nrpSchema.safeParse((await params).nrp);
  if (!parsed.success) return notFound();

  const rows = await prisma.booking.findMany({
    where: { nrp: parsed.data },
    include: { vehicle: true },
    orderBy: { created_at: "desc" },
  });
  if (rows.length === 0) return notFound();
  return NextResponse.json({ success: true, data: rows.map(toOwnBooking) });
});
