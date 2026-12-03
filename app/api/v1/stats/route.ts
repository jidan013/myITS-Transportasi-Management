import { handle, ok } from "@/server/http";
import { prisma } from "@/server/prisma";
import { todayWIB } from "@/server/booking";
import { clientIp, rateLimit } from "@/server/rate-limit";

// GET /api/v1/stats (publik) — angka ringkasan untuk dashboard, dihitung di server
export const GET = handle(async (req) => {
  rateLimit(`stats:${clientIp(req)}`, 60, 5 * 60 * 1000);

  const today = todayWIB();
  const monthStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
  const nextMonth = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 1));

  const [total, approved, monthly] = await Promise.all([
    prisma.booking.count(),
    prisma.booking.count({ where: { status: "disetujui" } }),
    prisma.booking.count({
      where: { status: "disetujui", tanggal_pinjam: { gte: monthStart, lt: nextMonth } },
    }),
  ]);

  return ok({
    approval_rate: total > 0 ? Math.round((approved / total) * 100) : 0,
    monthly_trips: monthly,
  });
});