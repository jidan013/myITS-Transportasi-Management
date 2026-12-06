import type { VehicleSummary } from "./vehicle";

export type BookingStatus = "menunggu" | "disetujui" | "ditolak";

// "Semua" hanya untuk filter UI (sama dengan VehicleStatusFilter)
export type BookingStatusFilter = BookingStatus | "Semua";

export interface PaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
}

export interface BookingTimeline {
  diajukan: string;
  ditinjau: string | null;
  disetujui: string | null;
  ditolak: string | null;
}

/** Response list / create / update */
export interface Booking {
  id: number;
  nama: string;
  nrp: string;
  unit_kerja: string;
  vehicle_id: number;
  no_hp: string | null;
  tujuan: string | null;
  tanggal_pinjam: string;
  tanggal_kembali: string;
  keperluan: string;
  status: BookingStatus;
  e_surat: string | null;
  download_url: string | null;
  reviewed_at: string | null;
  approved_at: string | null;
  rejected_at: string | null;
  created_at: string;
  updated_at: string;
  vehicle?: VehicleSummary;
  full_detail: boolean;
}

/** Response endpoint /detail (bentuk flat + timeline) */
export interface BookingDetail extends Booking {
  nama_kendaraan: string;
  nomor_polisi: string;
  peminjam: string;
  timeline: BookingTimeline;
}

/** Payload membuat booking (selaras dengan field di Booking) */
export interface BookingPayload {
  nama: string;
  nrp: string;
  unit_kerja: string;
  vehicle_id: number;
  tanggal_pinjam: string;
  tanggal_kembali: string;
  keperluan: string;
  no_hp?: string | null;
  tujuan?: string | null;
}

/** Response endpoint /calendar */
export interface CalendarEvent {
  id: number;
  title: string;
  start: string;
  end: string;
  vehicle_id: number;
}

export interface BookingCalendar extends Omit<CalendarEvent, "title"> {
  title?: string;
  tanggal_pinjam: string;
  tanggal_kembali: string;
  unit_kerja: string;
  vehicle: Omit<VehicleSummary, "jenis_kendaraan">;
}

export interface GetAllBookingsResponse {
  data: Booking[];
  total: number;
  meta?: PaginationMeta;
}

export interface ApproveBookingResponse {
  booking: Booking;
  download_url: string | null;
}

export interface BookingFilters {
  status?: BookingStatusFilter;
  search?: string;
  per_page?: number;
}

export interface ScheduleParams {
  start_date: string;
  end_date: string;
  vehicle_id?: number;
}

export interface AvailableVehiclesParams {
  tanggal_pinjam: string;
  tanggal_kembali: string;
}