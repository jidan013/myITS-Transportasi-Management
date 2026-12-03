import { handle, ok } from "@/server/http";
import { prisma } from "@/server/prisma";
import { BLOCKING_STATUSES, getLiveStatus, overlap, todayWIB } from "@/server/booking";

export const dynamic = "force-dynamic";

// GET /api/v1/vehicles (publik)
export const GET = handle(async () => {
  const today = todayWIB();

  const rows = await prisma.vehicle.findMany({
    orderBy: { id: "asc" },
    include: {
      bookings: {
        where: { status: { in: BLOCKING_STATUSES }, ...overlap(today, today) },
        select: { tanggal_kembali: true },
        take: 1,
      },
    },
  });

  const data = rows.map(({ bookings, ...v }) => ({
    ...v,
    live_status: getLiveStatus(v, bookings.length),
    kembali_pada: bookings[0]?.tanggal_kembali ?? null,
  }));

  return ok(data, { total: data.length });
});
