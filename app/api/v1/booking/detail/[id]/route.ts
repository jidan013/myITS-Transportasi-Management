import { handle, HttpError, ok, parseId } from "@/server/http";
import { prisma } from "@/server/prisma";
import { requireAdmin } from "@/server/auth";

// GET /api/v1/booking/detail/:id (admin) -> shape BookingDetail
export const GET = handle(async (req, { params }: { params: Promise<{ id: string }> }) => {
  await requireAdmin(req);
  const id = parseId((await params).id);
  const b = await prisma.booking.findUnique({ where: { id }, include: { vehicle: true } });
  if (!b) throw new HttpError(404, "Data tidak ditemukan");

  return ok({
    id: b.id,
    nama_kendaraan: b.vehicle.nama_kendaraan,
    nomor_polisi: b.vehicle.nomor_polisi,
    peminjam: b.nama,
    status: b.status,
    timeline: {
      diajukan: b.created_at.toISOString(),
      ditinjau: (b.reviewed_at ?? b.created_at).toISOString(),
      disetujui: b.approved_at?.toISOString() ?? null,
      ditolak: b.rejected_at?.toISOString() ?? null,
    },
    download_url:
      b.status === "disetujui" ? `/api/v1/booking/${b.id}/download/${b.nrp}` : null,
  });
});
