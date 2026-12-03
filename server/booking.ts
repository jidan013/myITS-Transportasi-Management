import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";

export const toDate = (s: string) => new Date(`${s.slice(0, 10)}T00:00:00.000Z`);

/** Rentang [pinjam, kembali] yang beririsan dengan [start, end] */
export const overlap = (start: Date, end: Date) => ({
  tanggal_pinjam: { lte: end },
  tanggal_kembali: { gte: start },
});

/** SATU sumber aturan: status booking yang memblokir kendaraan */
export const BLOCKING_STATUSES = ["disetujui"];

type Db = Prisma.TransactionClient | typeof prisma;

export async function isVehicleBooked(
  vehicleId: number,
  start: Date,
  end: Date,
  excludeId?: number,
  db: Db = prisma,
) {
  const count = await db.booking.count({
    where: {
      vehicle_id: vehicleId,
      status: { in: BLOCKING_STATUSES },
      ...overlap(start, end),
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
  });
  return count > 0;
}

/** Filter Prisma: kendaraan yang bebas & tersedia pada rentang tanggal */
export const availableVehicleWhere = (
  start: Date,
  end: Date,
): Prisma.VehicleWhereInput => ({
  status_ketersediaan: "tersedia",
  bookings: { none: { status: { in: BLOCKING_STATUSES }, ...overlap(start, end) } },
});

/** Tanggal hari ini (WIB, UTC+7) sebagai Date UTC tengah malam */
export const todayWIB = () =>
  toDate(new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10));

export type VehicleLiveStatus = "available" | "borrowed" | "maintenance";

export function getLiveStatus(
  vehicle: { status_ketersediaan: string },
  activeBookingsToday: number,
): VehicleLiveStatus {
  if (vehicle.status_ketersediaan !== "tersedia") return "maintenance";
  return activeBookingsToday > 0 ? "borrowed" : "available";
}