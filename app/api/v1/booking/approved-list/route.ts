import { handle, ok } from "@/server/http";
import { prisma } from "@/server/prisma";
import { toPublicBooking } from "@/server/public";

// GET /api/v1/booking/approved-list (publik, data disamarkan)
export const GET = handle(async () => {
  const rows = await prisma.booking.findMany({
    where: { status: "disetujui" },
    include: { vehicle: true },
    orderBy: { tanggal_pinjam: "asc" },
  });
  return ok(rows.map(toPublicBooking), { total: rows.length });
});
