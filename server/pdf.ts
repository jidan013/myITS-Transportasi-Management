import { PDFDocument, StandardFonts } from "pdf-lib";
import type { Prisma } from "@prisma/client";

type BookingWithVehicle = Prisma.BookingGetPayload<{ include: { vehicle: true } }>;

const safe = (s: string) => s.replace(/[^\x20-\x7E\u00A0-\u00FF]/g, "?").slice(0, 90);
const d = (x: Date | null) => (x ? x.toISOString().slice(0, 10) : "-");

export async function generateBookingPdf(b: BookingWithVehicle) {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595, 842]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  page.drawText("E-SURAT PEMINJAMAN KENDARAAN", { x: 50, y: 780, size: 16, font: bold });
  page.drawText(`No. Booking: ${b.id}`, { x: 50, y: 758, size: 10, font });

  const rows: [string, string][] = [
    ["Nama Peminjam", b.nama],
    ["NRP", b.nrp],
    ["Unit Kerja", b.unit_kerja],
    ["No. HP", b.no_hp ?? "-"],
    ["Kendaraan", b.vehicle.nama_kendaraan],
    ["Nomor Polisi", b.vehicle.nomor_polisi],
    ["Keperluan", b.keperluan],
    ["Tujuan", b.tujuan ?? "-"],
    ["Tanggal Pinjam", d(b.tanggal_pinjam)],
    ["Tanggal Kembali", d(b.tanggal_kembali)],
    ["Status", b.status.toUpperCase()],
    ["Disetujui Pada", d(b.approved_at)],
  ];

  let y = 715;
  for (const [k, v] of rows) {
    page.drawText(k, { x: 50, y, size: 11, font: bold });
    page.drawText(`: ${safe(v)}`, { x: 190, y, size: 11, font });
    y -= 22;
  }

  return pdf.save();
}
