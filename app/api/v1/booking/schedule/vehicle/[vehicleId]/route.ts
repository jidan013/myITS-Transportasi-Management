import { handle, ok, parseId } from "@/server/http";
import { prisma } from "@/server/prisma";
import { toPublicBooking } from "@/server/public";

// GET /api/v1/booking/schedule/vehicle/:vehicleId (publik, data disamarkan)
export const GET = handle(
  async (_req, { params }: { params: Promise<{ vehicleId: string }> }) => {
    const vehicleId = parseId((await params).vehicleId);
    const rows = await prisma.booking.findMany({
      where: { vehicle_id: vehicleId, status: { in: ["disetujui", "menunggu"] } },
      include: { vehicle: true },
      orderBy: { tanggal_pinjam: "asc" },
    });
    return ok(rows.map(toPublicBooking), { total: rows.length });
  },
);
