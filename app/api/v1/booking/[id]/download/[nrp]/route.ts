import { NextResponse } from "next/server";
import { handle, HttpError, parseId } from "@/server/http";
import { prisma } from "@/server/prisma";
import { clientIp, rateLimit } from "@/server/rate-limit";
import { generateESurat } from "@/server/esurat";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string; nrp: string }> };

// GET /api/v1/booking/:id/download/:nrp
export const GET = handle(async (req, { params }: Ctx) => {
  rateLimit(`esurat:${clientIp(req)}`, 30, 5 * 60 * 1000);

  const p = await params;
  const id = parseId(p.id);
  const nrp = decodeURIComponent(p.nrp).trim();

  const booking = await prisma.booking.findUnique({
    where: { id },
    include: { vehicle: true },
  });

  // NRP harus cocok; pesan sama agar tidak membocorkan keberadaan data
  if (!booking || booking.nrp !== nrp) {
    throw new HttpError(404, "Data booking tidak ditemukan");
  }
  if (booking.status !== "disetujui") {
    throw new HttpError(403, "E-Surat hanya tersedia untuk booking yang sudah disetujui");
  }

  const pdf = await generateESurat({
    nama: booking.nama,
    nrp: booking.nrp,
    unitKerja: booking.unit_kerja,
    keperluan: booking.keperluan,
    kendaraan: booking.vehicle.nama_kendaraan,
    nomorPolisi: booking.vehicle.nomor_polisi,
    tanggalPinjam: booking.tanggal_pinjam,
    tanggalKembali: booking.tanggal_kembali,
    tanggalSurat: booking.approved_at ?? new Date(),
  });

  return new NextResponse(new Uint8Array(pdf), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="e-surat_${booking.nrp}_${booking.id}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
});