import { handle, HttpError, ok, parseId } from "@/server/http";
import { prisma } from "@/server/prisma";
import { requireAdmin } from "@/server/auth";

// PATCH /api/v1/booking/:id/reject (admin) — response DENGAN relasi vehicle
export const PATCH = handle(async (req, { params }: { params: Promise<{ id: string }> }) => {
  await requireAdmin(req);
  const id = parseId((await params).id);

  const booking = await prisma.booking.findUnique({ where: { id } });
  if (!booking) throw new HttpError(404, "Booking tidak ditemukan");
  if (booking.status !== "menunggu") {
    throw new HttpError(422, "Hanya booking berstatus menunggu yang dapat ditolak");
  }

  const now = new Date();
  const data = await prisma.booking.update({
    where: { id },
    data: { status: "ditolak", rejected_at: now, reviewed_at: now },
    include: { vehicle: true },
  });
  return ok(data, { message: "Peminjaman ditolak" });
});
