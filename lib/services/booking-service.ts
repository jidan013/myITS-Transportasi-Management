import api from "@/lib/axios";
import type { Booking, BookingPayload } from "@/types/booking";
import type { Vehicle } from "@/types/vehicle";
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
  errors?: Record<string, string[]>;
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
 * Shape khusus dari endpoint detail booking (sudah diformat server)
 */
export interface BookingDetail {
  id: number;
  nama_kendaraan: string;
  nomor_polisi: string;
  peminjam: string;
  status: string;
  timeline: {
    diajukan: string;
    ditinjau?: string | null;
    disetujui: string | null;
    ditolak: string | null;
  };
  download_url: string | null;
}

/* ===============================
   ERROR HELPER
================================ */

/**
 * Error dengan status HTTP dan error per field, supaya UI bisa membedakan
 * konflik (409), validasi (422), dan rate limit (429).
 */
export class ApiError extends Error {
  status?: number;
  errors?: Record<string, string[]>;

  constructor(message: string, status?: number, errors?: Record<string, string[]>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

/** Ubah error apa pun (Axios / Error / lainnya) menjadi ApiError. */
function toApiError(err: unknown, fallback: string): ApiError {
  if (err instanceof ApiError) return err;
  if (axios.isAxiosError<ErrorResponse>(err)) {
    return new ApiError(
      err.response?.data?.message || fallback,
      err.response?.status,
      err.response?.data?.errors,
    );
  }
  if (err instanceof Error) return new ApiError(err.message || fallback);
  return new ApiError(fallback);
}

/* ===============================
   PUBLIC (NO AUTH)
================================ */

/**
 * POST /v1/booking
 * Submit form peminjaman kendaraan.
 * 409 = kendaraan sudah dibooking, 422 = validasi, 429 = terlalu banyak permintaan.
 */
export const submitBooking = async (payload: BookingPayload): Promise<Booking> => {
  try {
    const res = await api.post<ApiResponse<Booking>>("/v1/booking", payload);

    if (!res.data.success) {
      throw new ApiError(res.data.message || "Gagal mengajukan peminjaman");
    }

    return res.data.data;
  } catch (err: unknown) {
    throw toApiError(err, "Gagal mengajukan peminjaman");
  }
};

/**
 * GET /v1/booking/check/:nrp
 * Cek status booking berdasarkan NRP.
 * 404 dianggap tidak ada data (array kosong).
 */
export const checkBookingByNRP = async (nrp: string): Promise<Booking[]> => {
  try {
    const res = await api.get<ApiResponse<Booking[]>>(
      `/v1/booking/check/${encodeURIComponent(nrp)}`,
    );
    return res.data.data ?? [];
  } catch (err: unknown) {
    const apiErr = toApiError(err, "Terjadi kesalahan pada server");
    if (apiErr.status === 404) return [];
    throw apiErr;
  }
};

/**
 * GET /v1/booking/available-vehicles?tanggal_pinjam=&tanggal_kembali=
 * Kendaraan yang tersedia (tidak dalam perawatan dan tidak bentrok dengan
 * booking disetujui) pada rentang tanggal tertentu.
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
      throw new ApiError(res.data.message || "Gagal memuat kendaraan");
    }

    return res.data.data ?? [];
  } catch (err: unknown) {
    throw toApiError(err, "Gagal memuat kendaraan");
  }
};

/**
 * GET /v1/booking/approved-list
 * Semua booking berstatus 'disetujui' (kalender publik).
 */
export const getApprovedBookings = async (): Promise<Booking[]> => {
  try {
    const res = await api.get<ApiResponse<Booking[]>>("/v1/booking/approved-list");

    if (!res.data.success) {
      throw new ApiError(res.data.message || "Gagal memuat data booking");
    }

    return res.data.data ?? [];
  } catch (err: unknown) {
    throw toApiError(err, "Gagal memuat data booking");
  }
};

/**
 * GET /v1/booking/schedule/range?start_date=&end_date=&vehicle_id=
 * Jadwal booking pada rentang tanggal.
 * Publik: hanya 'disetujui', data disamarkan.
 * Admin (token terkirim): semua status, data lengkap (full_detail = true).
 */
export const getBookingSchedule = async (
  params: BookingScheduleParams,
): Promise<Booking[]> => {
  try {
    const res = await api.get<ApiResponse<Booking[]>>("/v1/booking/schedule/range", {
      params,
    });

    if (!res.data.success) {
      throw new ApiError(res.data.message || "Gagal memuat jadwal");
    }

    return res.data.data ?? [];
  } catch (err: unknown) {
    throw toApiError(err, "Gagal memuat jadwal");
  }
};

/**
 * GET /v1/booking/schedule/vehicle/:vehicleId
 * Jadwal booking berdasarkan kendaraan.
 */
export const getBookingByVehicle = async (vehicleId: number): Promise<Booking[]> => {
  try {
    const res = await api.get<ApiResponse<Booking[]>>(
      `/v1/booking/schedule/vehicle/${vehicleId}`,
    );

    if (!res.data.success) {
      throw new ApiError(res.data.message || "Gagal memuat jadwal kendaraan");
    }

    return res.data.data ?? [];
  } catch (err: unknown) {
    throw toApiError(err, "Gagal memuat jadwal kendaraan");
  }
};

/**
 * GET /v1/calendar
 * Semua event kalender (format FullCalendar). Server langsung mengirim array.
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
 * Semua booking (filter status dan pencarian nama/nrp/unit_kerja).
 * Publik hanya menerima 'disetujui' dan 'menunggu' dengan data disamarkan.
 */
export const getAllBookings = async (
  params?: GetAllBookingsParams,
): Promise<GetAllBookingsResponse> => {
  try {
    const res = await api.get<ApiResponse<Booking[]>>("/v1/booking", { params });

    if (!res.data.success) {
      throw new ApiError(res.data.message || "Gagal memuat data booking");
    }

    return {
      data: res.data.data ?? [],
      total: res.data.total ?? 0,
    };
  } catch (err: unknown) {
    throw toApiError(err, "Gagal memuat data booking");
  }
};

/**
 * GET /v1/booking/pending
 * Booking berstatus 'menunggu'.
 */
export const getPendingBookings = async (): Promise<Booking[]> => {
  try {
    const res = await api.get<ApiResponse<Booking[]>>("/v1/booking/pending");

    if (!res.data.success) {
      throw new ApiError(res.data.message || "Gagal memuat pending bookings");
    }

    return res.data.data ?? [];
  } catch (err: unknown) {
    throw toApiError(err, "Gagal memuat pending bookings");
  }
};

/**
 * GET /v1/booking/detail/:id
 * Detail booking (shape khusus BookingDetail, bukan model Booking mentah).
 */
export const getBookingDetail = async (id: number): Promise<BookingDetail> => {
  try {
    const res = await api.get<ApiResponse<BookingDetail>>(`/v1/booking/detail/${id}`);

    if (!res.data.success) {
      throw new ApiError(res.data.message || "Data tidak ditemukan");
    }

    return res.data.data;
  } catch (err: unknown) {
    throw toApiError(err, "Data tidak ditemukan");
  }
};

/**
 * PATCH /v1/booking/:id/approve
 * Setujui booking. 409 jika kendaraan sudah disetujui untuk pengajuan lain
 * pada tanggal yang sama.
 */
export const approveBooking = async (id: number): Promise<ApproveBookingResponse> => {
  try {
    const res = await api.patch<ApiResponse<Booking>>(`/v1/booking/${id}/approve`);

    if (!res.data.success) {
      throw new ApiError(res.data.message || "Gagal menyetujui peminjaman");
    }

    return {
      booking: res.data.data,
      downloadUrl: res.data.download_url ?? null,
    };
  } catch (err: unknown) {
    throw toApiError(err, "Gagal menyetujui peminjaman");
  }
};

/**
 * PATCH /v1/booking/:id/reject
 * Tolak booking.
 */
export const rejectBooking = async (id: number): Promise<Booking> => {
  try {
    const res = await api.patch<ApiResponse<Booking>>(`/v1/booking/${id}/reject`);

    if (!res.data.success) {
      throw new ApiError(res.data.message || "Gagal menolak peminjaman");
    }

    return res.data.data;
  } catch (err: unknown) {
    throw toApiError(err, "Gagal menolak peminjaman");
  }
};

/* ===============================
   DOWNLOAD E-SURAT
   GET /v1/booking/:id/download/:nrp
   Hanya untuk booking berstatus 'disetujui' dengan NRP yang cocok.
================================ */

function eSuratUrl(id: number, nrp: string): string {
  const baseURL = api.defaults.baseURL || "";
  return `${baseURL}/v1/booking/${id}/download/${encodeURIComponent(nrp)}`;
}

/** Buka PDF e-surat di tab baru browser. */
export const downloadESurat = (id: number, nrp: string): void => {
  window.open(eSuratUrl(id, nrp), "_blank", "noopener,noreferrer");
};

/** Download e-surat otomatis (memicu dialog simpan browser). */
export const downloadESuratAuto = async (
  id: number,
  nrp: string,
  fileName?: string,
): Promise<void> => {
  const headers: Record<string, string> = { Accept: "application/pdf" };
  const token = api.defaults.headers.common["Authorization"];
  if (typeof token === "string" && token) headers.Authorization = token;

  const response = await fetch(eSuratUrl(id, nrp), { method: "GET", headers });

  if (!response.ok) {
    let errorMessage = `Gagal download: HTTP ${response.status}`;

    try {
      const errorData = await response.json();
      errorMessage = errorData.message || errorMessage;
    } catch {
      if (response.status === 404) {
        errorMessage = "Data booking tidak ditemukan";
      } else if (response.status === 403) {
        errorMessage = "E-Surat hanya tersedia untuk booking yang sudah disetujui";
      }
    }

    throw new ApiError(errorMessage, response.status);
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

/** URL download e-surat (untuk link atau tombol). */
export const getESuratUrl = (id: number, nrp: string): string => eSuratUrl(id, nrp);