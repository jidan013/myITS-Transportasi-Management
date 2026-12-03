"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import {
  CheckCircle,
  XCircle,
  Clock,
  Car,
  RefreshCw,
  MapPin,
  Users,
  CalendarDays,
  AlertCircle,
  FileText,
  ShieldCheck,
  ChevronRight,
  Inbox,
  ClipboardCheck,
  ArrowUpRight,
} from "lucide-react";

import {
  getAllBookings,
  approveBooking,
  rejectBooking,
} from "@/lib/services/booking-service";

import type { Booking, BookingStatus } from "@/types/booking";
import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

// ─────────────────────────────────────────────────────────────
// ITS BRAND
// ─────────────────────────────────────────────────────────────

const ITS = {
  primary: "#005BAC",
  secondary: "#0D47A1",
  accent: "#00AEEF",
  background: "#F8FAFC",
  tint: "#EEF4FB",
};

const HISTORY_LIMIT = 8;

// ─────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────

const formatDate = (dateStr?: string | null): string => {
  if (!dateStr) return "-";

  const date = new Date(dateStr);

  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatDateTime = (dateStr?: string | null): string => {
  if (!dateStr) return "-";

  const date = new Date(dateStr);

  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-lg bg-slate-200",
        className
      )}
    />
  );
}

// ─────────────────────────────────────────────────────────────
// STATUS BADGE
// ─────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<
  BookingStatus,
  { label: string; icon: React.ElementType; className: string }
> = {
  disetujui: {
    label: "Disetujui",
    icon: CheckCircle,
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  ditolak: {
    label: "Ditolak",
    icon: XCircle,
    className: "border-red-200 bg-red-50 text-red-700",
  },
  menunggu: {
    label: "Menunggu",
    icon: Clock,
    className: "border-amber-200 bg-amber-50 text-amber-700",
  },
};

function StatusBadge({ status }: { status: BookingStatus }) {
  const item = STATUS_CONFIG[status] ?? STATUS_CONFIG.menunggu;
  const Icon = item.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold",
        item.className
      )}
    >
      <Icon className="h-3 w-3" aria-hidden="true" />
      {item.label}
    </span>
  );
}

// ─────────────────────────────────────────────────────────────
// STAT CARD
// ─────────────────────────────────────────────────────────────

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  color,
}: {
  title: string;
  value: number;
  description: string;
  icon: React.ElementType;
  color: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            {value}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            {description}
          </p>
        </div>

        <div
          className="flex h-11 w-11 items-center justify-center rounded-xl"
          style={{
            backgroundColor: `${color}15`,
            color,
          }}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// REQUEST CARD
// ─────────────────────────────────────────────────────────────

interface RequestCardProps {
  booking: Booking;
  selected: boolean;
  actionLoading: number | null;
  onSelect: (booking: Booking) => void;
  onApprove: (id: number) => void;
  onReject: (id: number) => void;
}

function RequestCard({
  booking,
  selected,
  actionLoading,
  onSelect,
  onApprove,
  onReject,
}: RequestCardProps) {
  const isPending = booking.status === "menunggu";
  const isLoading = actionLoading === booking.id;

  return (
    <article
      onClick={() => isPending && onSelect(booking)}
      onKeyDown={(event) => {
        if (
          isPending &&
          (event.key === "Enter" || event.key === " ")
        ) {
          event.preventDefault();
          onSelect(booking);
        }
      }}
      role={isPending ? "button" : undefined}
      tabIndex={isPending ? 0 : undefined}
      aria-pressed={isPending ? selected : undefined}
      className={cn(
        "group rounded-xl border bg-white p-4 transition-all duration-200",
        isPending && "cursor-pointer",
        selected
          ? "border-[#005BAC] bg-blue-50/50 shadow-md ring-1 ring-[#005BAC]/20"
          : "border-slate-200 hover:border-slate-300 hover:shadow-sm"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-slate-900">
            {booking.nama}
          </p>
          <p className="mt-1 truncate text-xs text-slate-500">
            {booking.unit_kerja}
          </p>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <StatusBadge status={booking.status} />
          <span className="text-[10px] text-slate-400">
            {formatDateTime(booking.tanggal_pinjam)}
          </span>
        </div>
      </div>

      <div className="my-3 border-t border-slate-100" />

      <div className="space-y-2">
        <div className="flex items-start gap-2 text-xs text-slate-600">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span className="line-clamp-2">{booking.keperluan}</span>
        </div>

        {booking.vehicle && (
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <Car className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span>
              {booking.vehicle.nama_kendaraan}
              <span className="text-slate-400">
                {" "}· {booking.vehicle.nomor_polisi}
              </span>
            </span>
          </div>
        )}

        <div className="flex items-center gap-2 text-xs text-slate-600">
          <CalendarDays className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span>
            {formatDate(booking.tanggal_pinjam)}
            {" → "}
            {formatDate(booking.tanggal_kembali)}
          </span>
        </div>
      </div>

      {isPending && (
        <div className="mt-4 flex gap-2">
          <Button
            onClick={(event) => {
              event.stopPropagation();
              onApprove(booking.id);
            }}
            disabled={isLoading || actionLoading !== null}
            size="sm"
            className="flex-1 gap-1.5 text-xs font-semibold text-white"
            style={{ backgroundColor: ITS.primary }}
          >
            {isLoading ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CheckCircle className="h-3.5 w-3.5" />
            )}
            Setujui
          </Button>

          <Button
            onClick={(event) => {
              event.stopPropagation();
              onReject(booking.id);
            }}
            disabled={isLoading || actionLoading !== null}
            size="sm"
            variant="outline"
            className="flex-1 gap-1.5 text-xs font-semibold text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
          >
            <XCircle className="h-3.5 w-3.5" />
            Tolak
          </Button>
        </div>
      )}
    </article>
  );
}

// ─────────────────────────────────────────────────────────────
// FINALIZE PANEL
// ─────────────────────────────────────────────────────────────

interface FinalizePanelProps {
  booking: Booking;
  actionLoading: number | null;
  onConfirm: (id: number) => void;
  onCancel: () => void;
}

function FinalizePanel({
  booking,
  actionLoading,
  onConfirm,
  onCancel,
}: FinalizePanelProps) {
  const isLoading = actionLoading === booking.id;

  return (
    <div className="relative overflow-hidden rounded-2xl shadow-lg">
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(135deg, ${ITS.secondary} 0%, ${ITS.primary} 65%, #087BC4 100%)`,
        }}
      />

      <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full border-[35px] border-white/5" />
      <div className="pointer-events-none absolute -bottom-24 -left-12 h-56 w-56 rounded-full border-[30px] border-white/5" />

      <div className="relative flex min-h-[420px] flex-col gap-6 p-6 sm:p-7">
        <div className="flex items-start gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/15">
            <ShieldCheck className="h-6 w-6 text-white" />
          </div>

          <div>
            <p className="text-lg font-bold text-white">
              Finalisasi Persetujuan
            </p>
            <p className="mt-1 text-sm text-blue-100">
              Periksa kembali informasi sebelum menyetujui permintaan.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/10 p-4">
          <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.16em] text-blue-100/80">
            Informasi Peminjaman
          </p>

          <div className="space-y-3">
            <div className="flex items-center gap-3 text-sm text-white">
              <Users className="h-4 w-4 shrink-0 text-blue-200" />
              <div>
                <p className="font-semibold">{booking.nama}</p>
                <p className="text-xs text-blue-100/80">
                  NRP: {booking.nrp}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 text-sm text-white">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-200" />
              <span>{booking.keperluan}</span>
            </div>

            <div className="flex items-center gap-3 text-sm text-white">
              <CalendarDays className="h-4 w-4 shrink-0 text-blue-200" />
              <span>
                {formatDate(booking.tanggal_pinjam)}
                {" → "}
                {formatDate(booking.tanggal_kembali)}
              </span>
            </div>
          </div>
        </div>

        {booking.vehicle && (
          <div>
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-blue-100/80">
              Kendaraan Ditugaskan
            </p>

            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/10 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/15">
                <Car className="h-5 w-5 text-white" />
              </div>

              <div>
                <p className="text-sm font-semibold text-white">
                  {booking.vehicle.nama_kendaraan}
                </p>
                <p className="text-xs text-blue-100">
                  {booking.vehicle.nomor_polisi}
                </p>
              </div>

              <Badge className="ml-auto border-0 bg-emerald-400/20 text-emerald-100">
                Ditugaskan
              </Badge>
            </div>
          </div>
        )}

        <div className="mt-auto flex flex-col gap-2 sm:flex-row">
          <Button
            onClick={() => onConfirm(booking.id)}
            disabled={isLoading || actionLoading !== null}
            className="flex-1 gap-2 border-0 py-5 font-bold text-white hover:opacity-90"
            style={{ backgroundColor: ITS.accent }}
          >
            {isLoading ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle className="h-4 w-4" />
            )}
            Konfirmasi Penugasan
          </Button>

          <Button
            onClick={onCancel}
            disabled={isLoading}
            variant="ghost"
            className="py-5 text-white/80 hover:bg-white/10 hover:text-white"
          >
            Batal
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// REJECT DIALOG
// ─────────────────────────────────────────────────────────────

interface RejectDialogProps {
  id: number;
  open: boolean;
  loading: boolean;
  error: string | null;
  onConfirm: (alasan: string) => void;
  onClose: () => void;
}

function RejectDialog({
  id,
  open,
  loading,
  error,
  onConfirm,
  onClose,
}: RejectDialogProps) {
  const [alasan, setAlasan] = useState("");

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!value && !loading) onClose();
      }}
    >
      <DialogContent className="rounded-2xl sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50">
              <XCircle className="h-5 w-5 text-red-600" />
            </div>

            <div>
              <DialogTitle className="text-base">
                Tolak Permintaan
              </DialogTitle>
              <DialogDescription>
                Peminjaman #{id}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <div>
          <label
            htmlFor="alasan-tolak"
            className="mb-2 block text-xs font-semibold text-slate-700"
          >
            Alasan Penolakan
            <span className="ml-1 text-red-500">*</span>
          </label>

          <textarea
            id="alasan-tolak"
            value={alasan}
            onChange={(event) => setAlasan(event.target.value)}
            placeholder="Tuliskan alasan penolakan permintaan..."
            rows={4}
            disabled={loading}
            className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none transition focus:border-red-300 focus:ring-2 focus:ring-red-100 disabled:opacity-60"
          />
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={loading}
          >
            Batal
          </Button>

          <Button
            onClick={() => onConfirm(alasan)}
            disabled={loading || !alasan.trim()}
            className="gap-2 bg-red-600 text-white hover:bg-red-700"
          >
            {loading ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <XCircle className="h-4 w-4" />
            )}
            Konfirmasi Tolak
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─────────────────────────────────────────────────────────────
// MAIN PAGE
// ─────────────────────────────────────────────────────────────

export default function PermintaanClient() {
  const [data, setData] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  const [selectedBooking, setSelectedBooking] =
    useState<Booking | null>(null);

  const [rejectModal, setRejectModal] = useState<{
    open: boolean;
    id: number | null;
  }>({
    open: false,
    id: null,
  });

  const [rejectError, setRejectError] = useState<string | null>(null);

  // ───────────────────────────────────────────────────────────
  // FETCH DATA
  // ───────────────────────────────────────────────────────────

  const fetchData = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);

      setError(null);

      const response = await getAllBookings();
      setData(response.data || []);
    } catch (err) {
      console.error("Error fetching bookings:", err);
      setError("Gagal memuat data permintaan.");
    } finally {
      if (showLoading) setLoading(false);
    }
  }, []);

  // Initial fetch.
  // Tidak memanggil setLoading(true) atau setError(null) secara sinkron
  // di dalam effect karena loading awal sudah bernilai true.
  useEffect(() => {
    let active = true;

    const loadInitialData = async () => {
      try {
        const response = await getAllBookings();

        if (active) {
          setData(response.data || []);
          setError(null);
        }
      } catch (err) {
        console.error("Error fetching bookings:", err);

        if (active) {
          setError("Gagal memuat data permintaan.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadInitialData();

    return () => {
      active = false;
    };
  }, []);

  // ───────────────────────────────────────────────────────────
  // FILTER DATA
  // ───────────────────────────────────────────────────────────

  const { pendingBookings, processedBookings, approvedCount, rejectedCount } =
    useMemo(() => {
      const pending: Booking[] = [];
      const processed: Booking[] = [];
      let approved = 0;
      let rejected = 0;

      for (const booking of data) {
        if (booking.status === "menunggu") {
          pending.push(booking);
          continue;
        }
        processed.push(booking);
        if (booking.status === "disetujui") approved += 1;
        if (booking.status === "ditolak") rejected += 1;
      }

      return {
        pendingBookings: pending,
        processedBookings: processed,
        approvedCount: approved,
        rejectedCount: rejected,
      };
    }, [data]);

  // ───────────────────────────────────────────────────────────
  // APPROVE
  // ───────────────────────────────────────────────────────────

  const handleApprove = async (id: number) => {
    try {
      setActionLoading(id);
      setSuccessMsg(null);
      setError(null);

      // Validasi status terbaru dari server.
      const freshResponse = await getAllBookings();
      const freshData = freshResponse.data || [];
      const current = freshData.find((booking) => booking.id === id);

      if (!current) {
        throw new Error("Data booking tidak ditemukan.");
      }

      if (current.status !== "menunggu") {
        throw new Error(
          "Status permintaan sudah berubah. Silakan refresh data."
        );
      }

      const result = await approveBooking(id);

      // ApproveBookingResponse.download_url (snake_case, sesuai type).
      setDownloadUrl(result.downloadUrl ?? null);

      setSuccessMsg(`Peminjaman #${id} berhasil disetujui.`);
      setSelectedBooking(null);

      await fetchData(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal menyetujui peminjaman."
      );
    } finally {
      setActionLoading(null);
    }
  };

  // ───────────────────────────────────────────────────────────
  // REJECT
  // ───────────────────────────────────────────────────────────

  const openRejectModal = (id: number) => {
    setRejectModal({
      open: true,
      id,
    });

    setRejectError(null);
    setSuccessMsg(null);
  };

  const closeRejectModal = () => {
    setRejectModal({
      open: false,
      id: null,
    });
    setRejectError(null);
  };

  const handleReject = async (alasan: string) => {
    const id = rejectModal.id;

    if (id === null) return;

    if (!alasan.trim()) {
      setRejectError("Alasan penolakan wajib diisi.");
      return;
    }

    try {
      setActionLoading(id);
      setRejectError(null);

      // Catatan: type yang ada belum punya field alasan penolakan,
      // jadi service dipanggil hanya dengan id seperti implementasi awal.
      await rejectBooking(id);

      setSuccessMsg(`Peminjaman #${id} berhasil ditolak.`);
      setDownloadUrl(null);
      closeRejectModal();
      setSelectedBooking(null);

      await fetchData(false);
    } catch (err) {
      setRejectError(
        err instanceof Error
          ? err.message
          : "Gagal menolak peminjaman."
      );
    } finally {
      setActionLoading(null);
    }
  };

  // ───────────────────────────────────────────────────────────
  // REFRESH
  // ───────────────────────────────────────────────────────────

  const handleRefresh = () => {
    void fetchData(true);
  };

  // ───────────────────────────────────────────────────────────
  // RENDER
  // ───────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen w-full bg-[#F8FAFC] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-[1440px] space-y-6">

        {/* REJECT DIALOG */}
        {rejectModal.id !== null && (
          <RejectDialog
            id={rejectModal.id}
            open={rejectModal.open}
            loading={actionLoading !== null}
            error={rejectError}
            onConfirm={handleReject}
            onClose={closeRejectModal}
          />
        )}

        {/* HEADER */}
        <section className="space-y-4">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs text-slate-400"
          >
            <span>Dashboard</span>
            <ChevronRight className="h-3 w-3" />
            <span
              className="font-semibold"
              style={{ color: ITS.primary }}
            >
              Permintaan
            </span>
          </nav>

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Persetujuan Peminjaman
                </h1>

                {!loading && pendingBookings.length > 0 && (
                  <Badge
                    className="border-0 px-2.5 py-1 text-[10px] font-bold text-white"
                    style={{ backgroundColor: ITS.primary }}
                  >
                    {pendingBookings.length} MENUNGGU
                  </Badge>
                )}
              </div>

              <p className="mt-1.5 max-w-2xl text-sm text-slate-500">
                Kelola dan tinjau permintaan peminjaman kendaraan
                sebelum memberikan persetujuan.
              </p>
            </div>

            <Button
              variant="outline"
              onClick={handleRefresh}
              disabled={loading}
              className="h-10 gap-2 rounded-xl border-slate-200 bg-white px-4 text-xs font-semibold shadow-sm"
            >
              <RefreshCw
                className={cn(
                  "h-3.5 w-3.5",
                  loading && "animate-spin"
                )}
              />
              Refresh Data
            </Button>
          </div>
        </section>

        {/* ALERT ERROR */}
        {error && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            <span className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </span>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => setError(null)}
              className="h-7 text-red-700 hover:bg-red-100"
              aria-label="Tutup peringatan"
            >
              ✕
            </Button>
          </div>
        )}

        {/* ALERT SUCCESS */}
        {successMsg && (
          <div
            role="status"
            className="flex flex-col justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 sm:flex-row sm:items-center"
          >
            <div className="flex items-center gap-2 text-sm text-emerald-700">
              <CheckCircle className="h-4 w-4 shrink-0" />
              {successMsg}
            </div>

            <div className="flex items-center gap-3">
              {downloadUrl && (
                <a
                  href={downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 underline underline-offset-2"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Unduh Surat PDF
                  <ArrowUpRight className="h-3 w-3" />
                </a>
              )}

              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSuccessMsg(null);
                  setDownloadUrl(null);
                }}
                className="h-7 text-emerald-700 hover:bg-emerald-100"
                aria-label="Tutup notifikasi"
              >
                ✕
              </Button>
            </div>
          </div>
        )}

        {/* STATISTICS */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Permintaan"
            value={data.length}
            description="Seluruh pengajuan peminjaman"
            icon={ClipboardCheck}
            color={ITS.primary}
          />

          <StatCard
            title="Menunggu Persetujuan"
            value={pendingBookings.length}
            description="Permintaan yang perlu ditinjau"
            icon={Clock}
            color="#D97706"
          />

          <StatCard
            title="Disetujui"
            value={approvedCount}
            description="Peminjaman telah disetujui"
            icon={CheckCircle}
            color="#059669"
          />

          <StatCard
            title="Ditolak"
            value={rejectedCount}
            description="Permintaan tidak disetujui"
            icon={XCircle}
            color="#DC2626"
          />
        </section>

        {/* MAIN CONTENT */}
        <section className="grid grid-cols-1 items-start gap-5 lg:grid-cols-5">

          {/* LEFT: PENDING LIST */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-2">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div
                  className="flex h-9 w-9 items-center justify-center rounded-lg"
                  style={{
                    backgroundColor: ITS.tint,
                    color: ITS.primary,
                  }}
                >
                  <Clock className="h-4 w-4" />
                </div>

                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Permintaan Menunggu
                  </h2>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    Daftar pengajuan terbaru
                  </p>
                </div>
              </div>

              <Badge
                className="border-0 text-white"
                style={{ backgroundColor: ITS.primary }}
              >
                {pendingBookings.length}
              </Badge>
            </div>

            <div className="max-h-[700px] space-y-3 overflow-y-auto p-4">
              {loading ? (
                Array.from({ length: 3 }).map((_, index) => (
                  <div
                    key={index}
                    className="space-y-3 rounded-xl border border-slate-200 p-4"
                  >
                    <div className="flex justify-between">
                      <div className="space-y-2">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-3 w-24" />
                      </div>
                      <Skeleton className="h-5 w-20 rounded-full" />
                    </div>

                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-3 w-3/4" />

                    <div className="flex gap-2 pt-2">
                      <Skeleton className="h-8 flex-1" />
                      <Skeleton className="h-8 flex-1" />
                    </div>
                  </div>
                ))
              ) : pendingBookings.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
                  <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100">
                    <Inbox className="h-7 w-7 text-slate-400" />
                  </div>

                  <p className="text-sm font-semibold text-slate-700">
                    Tidak Ada Permintaan Baru
                  </p>

                  <p className="mt-1 max-w-[230px] text-xs leading-relaxed text-slate-400">
                    Semua permintaan peminjaman sudah diproses.
                  </p>
                </div>
              ) : (
                pendingBookings.map((booking) => (
                  <RequestCard
                    key={booking.id}
                    booking={booking}
                    selected={selectedBooking?.id === booking.id}
                    actionLoading={actionLoading}
                    onSelect={setSelectedBooking}
                    onApprove={handleApprove}
                    onReject={openRejectModal}
                  />
                ))
              )}
            </div>
          </div>

          {/* RIGHT CONTENT */}
          <div className="flex flex-col gap-5 lg:col-span-3">

            {/* FINALIZE PANEL */}
            {selectedBooking ? (
              <FinalizePanel
                booking={selectedBooking}
                actionLoading={actionLoading}
                onConfirm={handleApprove}
                onCancel={() => setSelectedBooking(null)}
              />
            ) : (
              <div className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                <div
                  className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl"
                  style={{
                    backgroundColor: ITS.tint,
                    color: ITS.primary,
                  }}
                >
                  <ShieldCheck className="h-8 w-8" />
                </div>

                <h3 className="text-base font-bold text-slate-800">
                  Panel Persetujuan
                </h3>

                <p className="mt-2 max-w-sm text-xs leading-relaxed text-slate-400">
                  Pilih salah satu permintaan di sebelah kiri untuk
                  melihat informasi peminjaman dan melakukan proses
                  persetujuan.
                </p>

                <div className="mt-5 flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1.5 text-[11px] font-medium text-blue-700">
                  <ClipboardCheck className="h-3.5 w-3.5" />
                  Menunggu tindakan admin
                </div>
              </div>
            )}

            {/* PROCESSED HISTORY */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <div className="flex items-center gap-2.5">
                  <div
                    className="flex h-9 w-9 items-center justify-center rounded-lg"
                    style={{
                      backgroundColor: ITS.tint,
                      color: ITS.primary,
                    }}
                  >
                    <FileText className="h-4 w-4" />
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Riwayat Pemrosesan
                    </h3>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      Daftar permintaan yang telah diproses
                    </p>
                  </div>
                </div>

                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                  {processedBookings.length} Entri
                </span>
              </div>

              {loading ? (
                <div className="space-y-3 p-5">
                  {Array.from({ length: 3 }).map((_, index) => (
                    <Skeleton key={index} className="h-12 w-full" />
                  ))}
                </div>
              ) : processedBookings.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Inbox className="mb-2 h-8 w-8 text-slate-300" />
                  <p className="text-sm font-medium text-slate-600">
                    Belum Ada Riwayat
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Riwayat akan muncul setelah permintaan diproses.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] text-left">
                    <thead>
                      <tr
                        className="text-[10px] font-bold uppercase tracking-wider"
                        style={{
                          backgroundColor: ITS.tint,
                          color: ITS.primary,
                        }}
                      >
                        <th className="px-5 py-3">Peminjam</th>
                        <th className="px-5 py-3">Kendaraan</th>
                        <th className="px-5 py-3">Tanggal Pinjam</th>
                        <th className="px-5 py-3">Status</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {processedBookings.slice(0, HISTORY_LIMIT).map((booking) => (
                        <tr
                          key={booking.id}
                          className="transition-colors hover:bg-slate-50"
                        >
                          <td className="px-5 py-3.5">
                            <p className="text-xs font-semibold text-slate-800">
                              {booking.nama}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-400">
                              {booking.unit_kerja}
                            </p>
                          </td>

                          <td className="px-5 py-3.5">
                            {booking.vehicle ? (
                              <>
                                <p className="text-xs font-medium text-slate-700">
                                  {booking.vehicle.nama_kendaraan}
                                </p>
                                <p className="mt-0.5 text-[11px] text-slate-400">
                                  {booking.vehicle.nomor_polisi}
                                </p>
                              </>
                            ) : (
                              <span className="text-xs text-slate-400">
                                —
                              </span>
                            )}
                          </td>

                          <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-500">
                            {formatDate(booking.tanggal_pinjam)}
                          </td>

                          <td className="px-5 py-3.5">
                            <StatusBadge status={booking.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {processedBookings.length > HISTORY_LIMIT && (
                <div className="border-t border-slate-100 px-5 py-3 text-center">
                  <p className="text-[11px] text-slate-400">
                    Menampilkan {HISTORY_LIMIT} dari {processedBookings.length} riwayat
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* FOOTER */}
        <div className="flex flex-col justify-between gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:items-center">
          <p className="text-[11px] text-slate-400">
            myITS Transportasi Management
          </p>

          <p className="text-[11px] text-slate-400">
            Institut Teknologi Sepuluh Nopember
          </p>
        </div>
      </div>
    </div>
  );
}