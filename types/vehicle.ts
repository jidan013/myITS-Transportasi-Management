// Nilai kolom status_ketersediaan di database (status permanen)
export type VehicleStatus = "tersedia" | "tidak tersedia";

// Status nyata hari ini, dihitung server dari booking yang disetujui
export type VehicleLiveStatus = "available" | "borrowed" | "maintenance";

export type VehicleStatusFilter = VehicleStatus | "Semua";

export interface Vehicle {
  id: number;
  nama_kendaraan: string;
  jenis_kendaraan: string;
  warna_kendaraan: string;
  nomor_polisi: string;
  bahan_bakar: string;
  kapasitas_penumpang: number;
  status_ketersediaan: VehicleStatus;
  created_at: string;
  updated_at: string;
  live_status?: VehicleLiveStatus;
  kembali_pada?: string | null;
}

// Ringkasan kendaraan yang dipakai di Booking & Calendar
export type VehicleSummary = Pick<
  Vehicle,
  "id" | "nama_kendaraan" | "nomor_polisi"
> &
  Partial<Pick<Vehicle, "jenis_kendaraan">>;