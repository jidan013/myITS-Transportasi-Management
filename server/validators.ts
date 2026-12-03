import { z } from "zod";

const text = (max = 255) => z.string().trim().min(1).max(max);
const optText = (max: number) =>
  z.string().trim().max(max).optional().nullable().transform((v) => v || null);

export const nrpSchema = z.string().regex(/^[A-Za-z0-9]{3,20}$/, "NRP tidak valid");

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Email tidak valid").max(255),
  password: z.string().min(1, "Password wajib diisi").max(128),
});

const vehicleBase = z.object({
  nama_kendaraan: text(100),
  jenis_kendaraan: text(50),
  warna_kendaraan: text(30),
  nomor_polisi: text(15).transform((v) => v.toUpperCase()),
  bahan_bakar: text(30),
  kapasitas_penumpang: z.coerce.number().int().min(1).max(100),
});
const statusEnum = z.enum(["tersedia", "dipinjam"]);

export const vehicleCreateSchema = vehicleBase.extend({
  status_ketersediaan: statusEnum.default("tersedia"),
});
export const vehicleUpdateSchema = vehicleBase
  .partial()
  .extend({ status_ketersediaan: statusEnum.optional() });

const validDate = (s: string) => {
  const d = new Date(`${s.slice(0, 10)}T00:00:00.000Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s.slice(0, 10);
};
const dateStr = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}/, "Format tanggal harus YYYY-MM-DD")
  .refine(validDate, "Tanggal tidak valid");

/** SESUAIKAN dengan BookingPayload di types/booking.ts milikmu */
export const bookingSchema = z
  .object({
    vehicle_id: z.coerce.number().int().positive(),
    nama: text(100),
    nrp: nrpSchema,
    unit_kerja: text(150),
    no_hp: z
      .union([z.literal(""), z.string().trim().regex(/^[0-9+\-\s]{6,20}$/, "No. HP tidak valid")])
      .optional()
      .nullable()
      .transform((v) => v || null),
    keperluan: text(500),
    tujuan: optText(255),
    tanggal_pinjam: dateStr,
    tanggal_kembali: dateStr,
  })
  .refine((d) => d.tanggal_kembali.slice(0, 10) >= d.tanggal_pinjam.slice(0, 10), {
    message: "Tanggal kembali tidak boleh sebelum tanggal pinjam",
    path: ["tanggal_kembali"],
  });

export const rangeSchema = z.object({
  start_date: dateStr,
  end_date: dateStr,
  vehicle_id: z.coerce.number().int().positive().optional(),
});

export const availableSchema = z.object({
  tanggal_pinjam: dateStr,
  tanggal_kembali: dateStr,
});

const sopStatus = z.enum(["AKTIF", "REVIEW", "DIARSIPKAN"]);
const sopBase = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi").max(255),
  description: z.string().trim().max(2000).nullable().optional(),
});
export const sopCreateSchema = sopBase.extend({ status: sopStatus.default("AKTIF") });
export const sopUpdateSchema = sopBase.partial().extend({ status: sopStatus.optional() });
