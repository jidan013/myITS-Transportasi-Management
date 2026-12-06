import { handle, ok } from "@/server/http";
import { prisma } from "@/server/prisma";
import { optionalAdmin } from "@/server/auth";
import { rangeSchema } from "@/server/validators";
import { overlap, toDate } from "@/server/booking";
import { toPublicBooking } from "@/server/public";

export const dynamic = "force-dynamic";

// GET /api/v1/booking/schedule/range?start_date=&end_date=&vehicle_id=
// - admin (Bearer token valid): data lengkap, semua status
// - publik: hanya "disetujui", data disamarkan
export const GET = handle(async (req) => {
  const admin = await optionalAdmin(req);
  const q = rangeSchema.parse(Object.fromEntries(req.nextUrl.searchParams));

  const rows = await prisma.booking.findMany({
    where: {
      ...(admin ? {} : { status: "disetujui" }),
      ...overlap(toDate(q.start_date), toDate(q.end_date)),
      ...(q.vehicle_id ? { vehicle_id: q.vehicle_id } : {}),
    },
    include: { vehicle: true },
    orderBy: { tanggal_pinjam: "asc" },
  });

  const data = admin
    ? rows.map((b) => ({ ...b, full_detail: true }))
    : rows.map((b) => ({ ...toPublicBooking(b), full_detail: false }));

  return ok(data, { total: data.length });
});