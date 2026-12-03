import { handle, ok } from "@/server/http";
import { prisma } from "@/server/prisma";
import { availableSchema } from "@/server/validators";
import { toDate, availableVehicleWhere } from "@/server/booking";

export const dynamic = "force-dynamic";

export const GET = handle(async (req) => {
  const q = availableSchema.parse(Object.fromEntries(req.nextUrl.searchParams));
  const start = toDate(q.tanggal_pinjam);
  const end = toDate(q.tanggal_kembali);

  const data = await prisma.vehicle.findMany({
    where: availableVehicleWhere(start, end),
    orderBy: { id: "asc" },
  });
  return ok(data, { total: data.length });
});