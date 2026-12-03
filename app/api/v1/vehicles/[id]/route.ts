import { handle, HttpError, ok, parseId, readJson } from "@/server/http";
import { prisma } from "@/server/prisma";
import { requireAdmin } from "@/server/auth";
import { vehicleUpdateSchema } from "@/server/validators";
import { BLOCKING_STATUSES, getLiveStatus, overlap, todayWIB } from "@/server/booking";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

// GET /api/v1/vehicles/:id (publik)
export const GET = handle(async (_req, { params }: Ctx) => {
  const id = parseId((await params).id);
  const today = todayWIB();

  const row = await prisma.vehicle.findUnique({
    where: { id },
    include: {
      bookings: {
        where: { status: { in: BLOCKING_STATUSES }, ...overlap(today, today) },
        select: { tanggal_kembali: true },
        take: 1,
      },
    },
  });
  if (!row) throw new HttpError(404, "Kendaraan tidak ditemukan");

  const { bookings, ...v } = row;
  return ok({
    ...v,
    live_status: getLiveStatus(v, bookings.length),
    kembali_pada: bookings[0]?.tanggal_kembali ?? null,
  });
});

// PUT /api/v1/vehicles/:id (admin)
export const PUT = handle(async (req, { params }: Ctx) => {
  await requireAdmin(req);
  const id = parseId((await params).id);
  const body = vehicleUpdateSchema.parse(await readJson(req));
  const data = await prisma.vehicle.update({ where: { id }, data: body });
  return ok(data, { message: "Kendaraan berhasil diperbarui" });
});

// DELETE /api/v1/vehicles/:id (admin)
// Perhatian: onDelete Cascade di schema ikut menghapus semua booking kendaraan ini.
// Untuk menjaga riwayat, lebih aman set status_ketersediaan = "tidak tersedia" lewat PUT.
export const DELETE = handle(async (req, { params }: Ctx) => {
  await requireAdmin(req);
  const id = parseId((await params).id);
  await prisma.vehicle.delete({ where: { id } });
  return ok(null, { message: "Kendaraan berhasil dihapus" });
});