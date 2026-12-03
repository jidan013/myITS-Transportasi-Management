import { handle, ok } from "@/server/http";
import { prisma } from "@/server/prisma";
import { availableSchema } from "@/server/validators";
import { overlap, toDate } from "@/server/booking";

// GET /api/v1/booking/available-vehicles?tanggal_pinjam=&tanggal_kembali=
export const GET = handle(async (req) => {
  const q = availableSchema.parse(Object.fromEntries(req.nextUrl.searchParams));
  const start = toDate(q.tanggal_pinjam);
  const end = toDate(q.tanggal_kembali);

  const data = await prisma.vehicle.findMany({
    where: { bookings: { none: { status: "disetujui", ...overlap(start, end) } } },
    orderBy: { id: "asc" },
  });
  return ok(data, { total: data.length });
});
