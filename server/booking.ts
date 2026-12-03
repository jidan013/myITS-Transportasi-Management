import { prisma } from "./prisma";

export const toDate = (s: string) => new Date(`${s.slice(0, 10)}T00:00:00.000Z`);

/** Rentang [pinjam, kembali] yang beririsan dengan [start, end] */
export const overlap = (start: Date, end: Date) => ({
  tanggal_pinjam: { lte: end },
  tanggal_kembali: { gte: start },
});

export async function isVehicleBooked(
  vehicleId: number,
  start: Date,
  end: Date,
  excludeId?: number,
) {
  const count = await prisma.booking.count({
    where: {
      vehicle_id: vehicleId,
      status: "disetujui",
      ...overlap(start, end),
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
  });
  return count > 0;
}

/** Tanggal hari ini (WIB, UTC+7) sebagai Date UTC tengah malam */
export const todayWIB = () =>
  toDate(new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10));
