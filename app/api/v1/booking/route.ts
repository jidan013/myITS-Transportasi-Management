import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { handle, HttpError, ok, readJson } from "@/server/http";
import { prisma } from "@/server/prisma";
import { optionalAdmin } from "@/server/auth";
import { bookingSchema } from "@/server/validators";
import { isVehicleBooked, toDate, todayWIB } from "@/server/booking";
import { clientIp, rateLimit } from "@/server/rate-limit";
import { toOwnBooking, toPublicBooking } from "@/server/public";

const PUBLIC_STATUS = ["disetujui", "menunggu"];

// GET /api/v1/booking?status=&search=
// - admin (Bearer token valid): semua data lengkap
// - publik (tanpa token): hanya disetujui/menunggu, data disamarkan
export const GET = handle(async (req) => {
  const admin = await optionalAdmin(req);
  const sp = req.nextUrl.searchParams;
  const status = sp.get("status");
  const search = sp.get("search")?.trim().slice(0, 100);

  if (admin) {
    const where: Prisma.BookingWhereInput = {
      ...(status && status !== "all" ? { status } : {}),
      ...(search
        ? {
            OR: [
              { nama: { contains: search, mode: "insensitive" } },
              { nrp: { contains: search, mode: "insensitive" } },
              { unit_kerja: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    };
    const data = await prisma.booking.findMany({
      where,
      include: { vehicle: true },
      orderBy: { created_at: "desc" },
    });
    return NextResponse.json({ success: true, data, total: data.length });
  }

  // ---- mode publik ----
  rateLimit(`booking-list:${clientIp(req)}`, 60, 5 * 60 * 1000);

  if (status && status !== "all" && !PUBLIC_STATUS.includes(status)) {
    return NextResponse.json({ success: true, data: [], total: 0 });
  }

  const where: Prisma.BookingWhereInput = {
    status: status && status !== "all" ? status : { in: PUBLIC_STATUS },
    // NRP sengaja tidak bisa dicari secara publik
    ...(search
      ? {
          OR: [
            { nama: { contains: search, mode: "insensitive" } },
            { unit_kerja: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  const rows = await prisma.booking.findMany({
    where,
    include: { vehicle: true },
    orderBy: { created_at: "desc" },
    take: 200,
  });
  return NextResponse.json({
    success: true,
    data: rows.map(toPublicBooking),
    total: rows.length,
  });
});

// POST /api/v1/booking (publik, dibatasi)
export const POST = handle(async (req) => {
  rateLimit(`booking:${clientIp(req)}`, 10, 60 * 60 * 1000);

  const body = bookingSchema.parse(await readJson(req));
  const start = toDate(body.tanggal_pinjam);
  const end = toDate(body.tanggal_kembali);

  if (start < todayWIB()) {
    throw new HttpError(422, "Validasi gagal", {
      tanggal_pinjam: ["Tanggal pinjam tidak boleh di masa lalu"],
    });
  }
  if ((end.getTime() - start.getTime()) / 86_400_000 > 30) {
    throw new HttpError(422, "Validasi gagal", {
      tanggal_kembali: ["Maksimal lama peminjaman 30 hari"],
    });
  }

  const vehicle = await prisma.vehicle.findUnique({ where: { id: body.vehicle_id } });
  if (!vehicle) throw new HttpError(404, "Kendaraan tidak ditemukan");
  if (vehicle.status_ketersediaan !== "tersedia") {
    throw new HttpError(409, "Kendaraan sedang tidak tersedia");
  }

  const pending = await prisma.booking.count({ where: { nrp: body.nrp, status: "menunggu" } });
  if (pending >= 5) {
    throw new HttpError(429, "Masih ada terlalu banyak pengajuan yang menunggu untuk NRP ini");
  }

  const data = await prisma.$transaction(
    async (tx) => {
      if (await isVehicleBooked(vehicle.id, start, end, undefined, tx)) {
        throw new HttpError(409, "Kendaraan sudah dibooking pada tanggal tersebut");
      }
      return tx.booking.create({
        data: { ...body, tanggal_pinjam: start, tanggal_kembali: end, status: "menunggu" },
        include: { vehicle: true },
      });
    },
    { isolationLevel: "Serializable" },
  );
  return ok(toOwnBooking(data), { message: "Peminjaman berhasil diajukan" }, 201);
});