import api from "@/lib/axios";
import type { Booking, BookingPayload } from "@/types/booking";
import type { Vehicle } from "@/types/vehicle";
import type { AxiosError } from "axios";
import axios from "axios";

/* ===============================
   INTERFACES
================================ */

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  total?: number;
  download_url?: string;
}

interface CalendarEvent {
  id: number;
  title: string;
  start: string;
  end: string;
  vehicle_id: number;
}

interface ErrorResponse {
  message?: string;
  success?: boolean;
}

interface GetAllBookingsParams {
  status?: string;
  search?: string;
}

interface GetAllBookingsResponse {
  data: Booking[];
  total: number;
}

interface ApproveBookingResponse {
  booking: Booking;
  downloadUrl: string | null;
}

interface AvailableVehiclesParams {
  tanggal_pinjam: string;
  tanggal_kembali: string;
}

interface BookingScheduleParams {
  start_date: string;
  end_date: string;
  vehicle_id?: number;
}

/**
 * Shape khusus dari BE show($id)
 * Berbeda dari model Booking biasa — BE return data yang sudah di-format
 */
export interface BookingDetail {
  id: number;
  nama_kendaraan: string;
  nomor_polisi: string;
  peminjam: string;
  status: string;
  timeline: {
    diajukan: string;
    ditinjau: string;
    disetujui: string | null;
    ditolak: string | null;
  };
  download_url: string | null;
}

/* ===============================
   PUBLIC (NO AUTH)
================================ */

/**
 * POST /v1/booking
 * Submit form peminjaman kendaraan
 * Catatan: BE return 409 jika kendaraan sudah dibooking pada tanggal tersebut
 */
export const submitBooking = async (
  payload: BookingPayload,
): Promise<Booking> => {
  try {
    const res = await api.post<ApiResponse<Booking>>("/v1/booking", payload);

    if (!res.data.success) {
      throw new Error(res.data.message || "Gagal mengajukan peminjaman");
    }

    return res.data.data;
  } catch (err: unknown) {
    if (axios.isAxiosError(err)) {
      const axiosError = err as AxiosError<ErrorResponse>;
      throw new Error(
        axiosError.response?.data?.message || "Gagal mengajukan peminjaman",
      );
    }
    throw err;
  }
};

/**
 * GET /v1/booking/check/:nrp
 * Cek status booking berdasarkan NRP
 * Catatan: BE return 404 jika tidak ada booking untuk NRP tersebut — dienggap array kosong
 */
export const checkBookingByNRP = async (nrp: string): Promise<Booking[]> => {
  try {
    const res = await api.get<ApiResponse<Booking[]>>(
      `/v1/booking/check/${nrp}`,
    );
    return res.data.data ?? [];
  } catch (err: unknown) {
    if (axios.isAxiosError(err)) {
      const axiosError = err as AxiosError<ErrorResponse>;
      if (axiosError.response?.status === 404) {
        return [];
      }
      throw new Error(
        axiosError.response?.data?.message || "Terjadi kesalahan pada server",
      );
    }
    throw new Error("Unexpected error");
  }
};

/**
 * GET /v1/booking/available-vehicles?tanggal_pinjam=&tanggal_kembali=
 * Ambil kendaraan yang tersedia pada rentang tanggal tertentu
 * Catatan: kedua params wajib diisi, BE akan return 422 jika tidak ada
 */
export const getAvailableVehicles = async (
  params: AvailableVehiclesParams,
): Promise<Vehicle[]> => {
  try {
    const res = await api.get<ApiResponse<Vehicle[]>>(
      "/v1/booking/available-vehicles",
      { params },
    );

    if (!res.data.success) {
      throw new Error(res.data.message || "Gagal memuat kendaraan");
    }

    return res.data.data;
  } catch (err: unknown) {
    if (axios.isAxiosError(err)) {
      const axiosError = err as AxiosError<ErrorResponse>;
      throw new Error(
        axiosError.response?.data?.message || "Gagal memuat kendaraan",
      );
    }
    throw err;
  }
};

/**
 * GET /v1/booking/approved-list
 * Ambil semua booking berstatus 'disetujui' (untuk kalender publik)
 */
export const getApprovedBookings = async (): Promise<Booking[]> => {
  const res = await api.get<ApiResponse<Booking[]>>(
    "/v1/booking/approved-list",
  );

  if (!res.data.success) {
    throw new Error(res.data.message || "Gagal memuat data booking");
  }

  return res.data.data;
};

/**
 * GET /v1/booking/schedule/range?start_date=&end_date=&vehicle_id=
 * Ambil jadwal booking berstatus 'disetujui' berdasarkan rentang tanggal
 * vehicle_id bersifat opsional
 */
export const getBookingSchedule = async (
  params: BookingScheduleParams,
): Promise<Booking[]> => {
  const res = await api.get<ApiResponse<Booking[]>>(
    "/v1/booking/schedule/range",
    { params },
  );

  if (!res.data.success) {
    throw new Error(res.data.message || "Gagal memuat jadwal");
  }

  return res.data.data;
};

/**
 * GET /v1/booking/schedule/vehicle/:vehicleId
 * Ambil jadwal booking berdasarkan kendaraan (status 'disetujui' & 'menunggu')
 */
export const getBookingByVehicle = async (
  vehicleId: number,
): Promise<Booking[]> => {
  const res = await api.get<ApiResponse<Booking[]>>(
    `/v1/booking/schedule/vehicle/${vehicleId}`,
  );

  if (!res.data.success) {
    throw new Error(res.data.message || "Gagal memuat jadwal kendaraan");
  }

  return res.data.data;
};

/**
 * GET /v1/calendar
 * Ambil semua event untuk kalender (format FullCalendar)
 * Catatan: BE langsung return array — tidak pakai ApiResponse wrapper
 */
export const getCalendarEvents = async (): Promise<CalendarEvent[]> => {
  const res = await api.get<CalendarEvent[]>("/v1/calendar");
  return res.data;
};

/* ===============================
   ADMIN
================================ */

/**
 * GET /v1/booking
 * Ambil semua booking (bisa filter by status & search nama/nrp/unit_kerja)
 */
export const getAllBookings = async (
  params?: GetAllBookingsParams,
): Promise<GetAllBookingsResponse> => {
  const res = await api.get<ApiResponse<Booking[]>>(
    "/v1/booking",
    { params },
  );

  if (!res.data.success) {
    throw new Error(res.data.message || "Gagal memuat data booking");
  }

  return {
    data: res.data.data,
    total: res.data.total ?? 0,
  };
};

/**
 * GET /v1/booking/pending
 * Ambil booking dengan status 'menunggu'
 */
export const getPendingBookings = async (): Promise<Booking[]> => {
  const res = await api.get<ApiResponse<Booking[]>>(
    "/v1/booking/pending",
  );

  if (!res.data.success) {
    throw new Error(res.data.message || "Gagal memuat pending bookings");
  }

  return res.data.data;
};

/**
 * GET /v1/booking/:id
 * Ambil detail booking berdasarkan ID
 * Catatan: BE return shape khusus (BookingDetail), bukan raw Booking model
 * Fields: id, nama_kendaraan, nomor_polisi, peminjam, status, timeline, download_url
 */
export const getBookingDetail = async (id: number): Promise<BookingDetail> => {
  try {
    const res = await api.get<ApiResponse<BookingDetail>>(
      `/v1/booking/detail/${id}`,
    );

    if (!res.data.success) {
      throw new Error(res.data.message || "Data tidak ditemukan");
    }

    return res.data.data;
  } catch (err: unknown) {
    if (axios.isAxiosError(err)) {
      throw new Error(err.response?.data?.message || "Data tidak ditemukan");
    }
    throw err;
  }
};

/**
 * PATCH /v1/booking/:id/approve
 * Setujui booking — BE update status ke 'disetujui', set approved_at, dan generate PDF
 * Catatan: response data tidak include relasi vehicle (BE tidak load() setelah update)
 */
export const approveBooking = async (
  id: number,
): Promise<ApproveBookingResponse> => {
  try {
    const res = await api.patch<ApiResponse<Booking>>(
      `/v1/booking/${id}/approve`,
    );

    if (!res.data.success) {
      throw new Error(res.data.message || "Gagal menyetujui peminjaman");
    }

    return {
      booking: res.data.data,
      downloadUrl: res.data.download_url ?? null,
    };
  } catch (err: unknown) {
    if (axios.isAxiosError(err)) {
      const axiosError = err as AxiosError<ErrorResponse>;
      throw new Error(
        axiosError.response?.data?.message || "Gagal menyetujui peminjaman",
      );
    }
    throw err;
  }
};

/**
 * PATCH /v1/booking/:id/reject
 * Tolak booking — BE update status ke 'ditolak'
 * Catatan: response data include relasi vehicle (BE memanggil load('vehicle'))
 */
export const rejectBooking = async (id: number): Promise<Booking> => {
  try {
    const res = await api.patch<ApiResponse<Booking>>(
      `/v1/booking/${id}/reject`,
    );

    if (!res.data.success) {
      throw new Error(res.data.message || "Gagal menolak peminjaman");
    }

    return res.data.data;
  } catch (err: unknown) {
    if (axios.isAxiosError(err)) {
      const axiosError = err as AxiosError<ErrorResponse>;
      throw new Error(
        axiosError.response?.data?.message || "Gagal menolak peminjaman",
      );
    }
    throw err;
  }
};

/* ===============================
   DOWNLOAD E-SURAT
   GET /v1/booking/:id/download/:nrp
   Catatan: Endpoint ini belum aktif di BE sampai generateBookingPdf() selesai diimplementasi
================================ */

/**
 * Buka PDF e-surat di tab baru browser
 */
export const downloadESurat = (id: number, nrp: string): void => {
  const baseURL = api.defaults.baseURL || "";
  const url = `${baseURL}/v1/booking/${id}/download/${nrp}`;
  window.open(url, "_blank");
};

/**
 * Download e-surat otomatis (trigger save dialog browser)
 */
export const downloadESuratAuto = async (
  id: number,
  nrp: string,
  fileName?: string,
): Promise<void> => {
  const baseURL = api.defaults.baseURL || "";
  const url = `${baseURL}/v1/booking/${id}/download/${nrp}`;
  const token = (api.defaults.headers.common["Authorization"] as string) || "";

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "application/pdf",
      Authorization: token,
    },
  });

  if (!response.ok) {
    let errorMessage = `Gagal download: HTTP ${response.status}`;

    try {
      const errorData = await response.json();
      errorMessage = errorData.message || errorMessage;
    } catch {
      if (response.status === 404) {
        errorMessage = "Data booking tidak ditemukan";
      } else if (response.status === 403) {
        errorMessage =
          "E-Surat hanya tersedia untuk booking yang sudah disetujui";
      }
    }

    throw new Error(errorMessage);
  }

  const blob = await response.blob();
  const blobUrl = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = fileName || `e-surat_${id}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(blobUrl);
};

/**
 * Dapatkan URL download e-surat (untuk ditampilkan sebagai link/button)
 */
export const getESuratUrl = (id: number, nrp: string): string => {
  const baseURL = api.defaults.baseURL || "";
  return `${baseURL}/v1/booking/${id}/download/${nrp}`;
};