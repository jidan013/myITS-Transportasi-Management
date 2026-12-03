import type { Prisma } from "@prisma/client";

type B = Prisma.BookingGetPayload<{ include: { vehicle: true } }>;

export const maskName = (n: string) => {
  const [first = "", ...rest] = n.trim().split(/\s+/);
  const initials = rest.map((r) => `${r[0]?.toUpperCase() ?? ""}.`).join(" ");
  return initials ? `${first} ${initials}` : first;
};

/** Untuk endpoint publik (kalender/jadwal): tanpa NRP, no. HP, keperluan, tujuan; nama disamarkan */
export const toPublicBooking = (b: B) => ({
  id: b.id,
  vehicle_id: b.vehicle_id,
  nama: maskName(b.nama),
  unit_kerja: b.unit_kerja,
  tanggal_pinjam: b.tanggal_pinjam,
  tanggal_kembali: b.tanggal_kembali,
  status: b.status,
  vehicle: b.vehicle,
});

/** Untuk pemilik booking (cek by NRP): tanpa no. HP */
export const toOwnBooking = (b: B) => {
  const { no_hp: _omit, ...rest } = b;
  void _omit;
  return rest;
};
