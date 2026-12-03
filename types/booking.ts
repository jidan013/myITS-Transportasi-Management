export type BookingStatus = "menunggu" | "disetujui" | "ditolak";

export type Booking = {
  id: number;
  nama: string;
  nrp: string;
  unit_kerja: string;
  vehicle_id: number;
  no_hp?: string | null;
  tujuan?: string | null;
  tanggal_pinjam: string;
  tanggal_kembali: string;
  keperluan: string;
  status: BookingStatus;
  e_surat?: string;
  reviewed_at?: string | null;
  approved_at?: string | null;
  rejected_at?: string | null;
  created_at: string;
  updated_at: string;
  vehicle?: {
    id: number;
    nama_kendaraan: string;
    nomor_polisi: string;
    jenis_kendaraan?: string;
  };
  // Untuk response dari endpoint /detail
  nama_kendaraan?: string;
  nomor_polisi?: string;
  peminjam?: string;
  timeline?: {
    diajukan: string;
    ditinjau?: string;
    disetujui: string | null;
    ditolak: string | null;
  };
  download_url?: string | null;
};

export interface BookingPayload {
  nama: string;
  nrp: string;
  unit_kerja: string;
  vehicle_id: number;
  tanggal_pinjam: string;
  tanggal_kembali: string;
  keperluan: string;
}

export interface BookingCalendar {
  id: number;
  title?: string;
  start: string;
  end: string;
  vehicle_id: number;
  tanggal_pinjam: string;
  tanggal_kembali: string;
  vehicle: {
    id: number;
    nama_kendaraan: string;
    nomor_polisi: string;
  };
  unit_kerja: string;
}

// Untuk response dari endpoint /calendar
export interface CalendarEvent {
  id: number;
  title: string;
  start: string;
  end: string;
  vehicle_id: number;
}

// Untuk response getAllBookings
export interface GetAllBookingsResponse {
  data: Booking[];
  total: number;
  meta?: {
    current_page: number;
    last_page: number;
    per_page: number;
  };
}

// Untuk response approve booking
export interface ApproveBookingResponse {
  booking: Booking;
  downloadUrl: string | null;
}

// Filter params untuk getAllBookings
export interface BookingFilters {
  status?: string;
  search?: string;
  per_page?: number;
}

// Schedule params
export interface ScheduleParams {
  start_date: string;
  end_date: string;
  vehicle_id?: number;
}

// Available vehicles params
export interface AvailableVehiclesParams {
  tanggal_pinjam: string;
  tanggal_kembali: string;
}