import { NextResponse } from "next/server";
import { handle, HttpError, parseId } from "@/server/http";
import { prisma } from "@/server/prisma";
import { requireAdmin } from "@/server/auth";
import { isVehicleBooked } from "@/server/booking";

export const PATCH = handle(async (req, { params }: { params: Promise<{ id: string }> }) => {
  await requireAdmin(req);
  const id = parseId((await params).id);

  const data = await prisma.$transaction(
    async (tx) => {
      const booking = await tx.booking.findUnique({ where: { id } });
      if (!booking) throw new HttpError(404, "Booking tidak ditemukan");
      if (booking.status !== "menunggu") {
        throw new HttpError(422, "Hanya booking berstatus menunggu yang dapat disetujui");
      }
      if (
        await isVehicleBooked(
          booking.vehicle_id,
          booking.tanggal_pinjam,
          booking.tanggal_kembali,
          id,
          tx,
        )
      ) {
        throw new HttpError(409, "Kendaraan sudah dibooking pada tanggal tersebut");
      }

      const now = new Date();
      return tx.booking.update({
        where: { id },
        data: { status: "disetujui", approved_at: now, reviewed_at: now },
      });
    },
    { isolationLevel: "Serializable" },
  );

  return NextResponse.json({
    success: true,
    message: "Peminjaman disetujui",
    data,
    download_url: `/api/v1/booking/${id}/download/${data.nrp}`,
  });
});