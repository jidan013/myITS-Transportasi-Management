import { NextResponse } from "next/server";
import { handle } from "@/server/http";
import { prisma } from "@/server/prisma";
import { maskName } from "@/server/public";

// GET /api/v1/calendar — array langsung (format FullCalendar), tanpa wrapper
export const GET = handle(async () => {
  const rows = await prisma.booking.findMany({
    where: { status: "disetujui" },
    include: { vehicle: true },
  });

  const events = rows.map((b) => {
    // FullCalendar all-day: end bersifat eksklusif -> +1 hari
    const end = new Date(b.tanggal_kembali);
    end.setUTCDate(end.getUTCDate() + 1);
    return {
      id: b.id,
      title: `${b.vehicle.nama_kendaraan} - ${maskName(b.nama)}`,
      start: b.tanggal_pinjam.toISOString().slice(0, 10),
      end: end.toISOString().slice(0, 10),
      vehicle_id: b.vehicle_id,
    };
  });

  return NextResponse.json(events);
});
