import { handle, ok } from "@/server/http";
import { prisma } from "@/server/prisma";
import { rangeSchema } from "@/server/validators";
import { overlap, toDate } from "@/server/booking";
import { toPublicBooking } from "@/server/public";

// GET /api/v1/booking/schedule/range?start_date=&end_date=&vehicle_id= (publik, data disamarkan)
export const GET = handle(async (req) => {
  const q = rangeSchema.parse(Object.fromEntries(req.nextUrl.searchParams));
  const rows = await prisma.booking.findMany({
    where: {
      status: "disetujui",
      ...overlap(toDate(q.start_date), toDate(q.end_date)),
      ...(q.vehicle_id ? { vehicle_id: q.vehicle_id } : {}),
    },
    include: { vehicle: true },
    orderBy: { tanggal_pinjam: "asc" },
  });
  return ok(rows.map(toPublicBooking), { total: rows.length });
});
