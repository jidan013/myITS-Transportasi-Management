"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Bus,
  CheckCircle2,
  CarFront,
  Clock,
  Percent,
  AlertTriangle,
  ChevronRight,
  RefreshCw,
  ClipboardList,
} from "lucide-react";
import { getVehicles } from "@/lib/services/vehicle";
import { getAllBookings } from "@/lib/services/booking-service";
import { getAdminMe } from "@/lib/services/auth-service";
import type { Vehicle, VehicleLiveStatus } from "@/types/vehicle";
import type { Booking, BookingStatus } from "@/types/booking";
import type { Admin } from "@/types/auth";
import { cn } from "@/lib/utils";

// Samakan dengan link di sidebar.
const PERMINTAAN_HREF = "/adminbma/permintaan";

// Jumlah permintaan terbaru yang ditampilkan di tabel.
const RECENT_LIMIT = 8;

// ─── Animation ────────────────────────────────────────────────────────────────
const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35 } },
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.07, delayChildren: 0.05 },
  },
};

const scaleIn = {
  hidden: { opacity: 0, scale: 0.98 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.3 } },
};

// ─── Types ────────────────────────────────────────────────────────────────────
interface DashboardData {
  vehicles: Vehicle[];
  bookings: Booking[];
  admin: Admin | null;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatTanggal(dateStr?: string | null): string {
  if (!dateStr) return "—";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatOrderId(id: number, tanggal?: string | null): string {
  const parsed = tanggal ? new Date(tanggal) : new Date();
  const year = Number.isNaN(parsed.getTime()) ? new Date().getFullYear() : parsed.getFullYear();
  return `#BMA-${year}-${String(id).padStart(3, "0")}`;
}

// Status nyata kendaraan hari ini: live_status (dihitung server) diutamakan.
// Jika tidak ada, "tidak tersedia" (status permanen) dianggap perawatan.
function getVehicleStatus(v: Vehicle): VehicleLiveStatus {
  return (
    v.live_status ??
    (v.status_ketersediaan === "tersedia" ? "available" : "maintenance")
  );
}

// ─── Badge ────────────────────────────────────────────────────────────────────
const BOOKING_BADGE: Record<BookingStatus, { cls: string; label: string }> = {
  menunggu: { cls: "bg-amber-50 text-amber-700 border-amber-200", label: "Menunggu" },
  disetujui: { cls: "bg-emerald-50 text-emerald-700 border-emerald-200", label: "Disetujui" },
  ditolak: { cls: "bg-red-50 text-red-700 border-red-200", label: "Ditolak" },
};

function BookingBadge({ status }: { status: BookingStatus }) {
  const cfg = BOOKING_BADGE[status] ?? {
    cls: "bg-slate-50 text-slate-600 border-slate-200",
    label: status,
  };
  return (
    <span
      className={cn(
        "inline-block whitespace-nowrap rounded-md border px-2.5 py-1 text-[11px] font-semibold",
        cfg.cls
      )}
    >
      {cfg.label}
    </span>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData>({ vehicles: [], bookings: [], admin: null });
  const [loading, setLoading] = useState(true);

  // Murni async: hanya mengambil data, tanpa setState.
  const fetchData = useCallback(async (): Promise<DashboardData> => {
    const [vehicles, bookingsResponse, admin] = await Promise.all([
      getVehicles().catch(() => [] as Vehicle[]),
      getAllBookings().catch(() => ({ data: [] as Booking[], total: 0 })),
      getAdminMe().catch(() => null),
    ]);
    return {
      vehicles: vehicles ?? [],
      bookings: bookingsResponse?.data ?? [],
      admin,
    };
  }, []);

  // Tombol Refresh: event handler, aman memanggil setState.
  const handleRefresh = useCallback(() => {
    setLoading(true);
    fetchData()
      .then(setData)
      .catch((error) => console.error("Gagal memuat dashboard:", error))
      .finally(() => setLoading(false));
  }, [fetchData]);

  // Load awal: setState hanya di dalam callback async.
  useEffect(() => {
    let cancelled = false;
    fetchData()
      .then((d) => {
        if (!cancelled) setData(d);
      })
      .catch((error) => console.error("Gagal memuat dashboard:", error))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchData]);

  const { vehicles, bookings, admin } = data;

  const pendingCount = useMemo(
    () => bookings.filter((b) => b.status === "menunggu").length,
    [bookings]
  );

  const stats = useMemo(() => {
    const count = (s: BookingStatus) => bookings.filter((b) => b.status === s).length;
    const disetujui = count("disetujui");
    const resolved = disetujui + count("ditolak");

    return [
      { label: "Total armada", value: String(vehicles.length), icon: Bus },
      {
        label: "Tersedia",
        value: String(vehicles.filter((v) => getVehicleStatus(v) === "available").length),
        icon: CheckCircle2,
      },
      {
        label: "Sedang dipinjam",
        value: String(vehicles.filter((v) => getVehicleStatus(v) === "borrowed").length),
        icon: CarFront,
      },
      { label: "Menunggu", value: String(pendingCount), icon: Clock },
      {
        label: "Approval rate",
        value: `${resolved > 0 ? Math.round((disetujui / resolved) * 100) : 0}%`,
        icon: Percent,
      },
    ];
  }, [vehicles, bookings, pendingCount]);

  const recentBookings = useMemo(
    () =>
      [...bookings]
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, RECENT_LIMIT),
    [bookings]
  );

  const displayName = admin?.name || admin?.email?.split("@")[0];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen bg-[#F5F7FB] px-2 py-6 sm:px-6 lg:px-8 lg:py-8"
    >
      <div className="mx-auto max-w-7xl space-y-7">
        {/* ================================================== */}
        {/* PAGE HEADER */}
        {/* ================================================== */}
        <motion.div
          initial="hidden"
          animate="visible"
          variants={fadeUp}
          className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end"
        >
          <div className="min-w-0">
            <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#013C9E]">
              <span>Dashboard</span>
              <ChevronRight className="h-3 w-3 text-slate-300" />
              <span>Admin</span>
              <ChevronRight className="h-3 w-3 text-slate-300" />
              <span>Ringkasan</span>
            </div>

            <h1 className="truncate text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {loading || !displayName ? (
                <>
                  Dashboard <span className="text-[#013C9E]">Admin</span>
                </>
              ) : (
                <>
                  Halo, <span className="text-[#013C9E]">{displayName}</span>
                </>
              )}
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-500">
              Pantau ketersediaan armada dan permintaan peminjaman kendaraan di Biro Manajemen Aset
              ITS.
            </p>
          </div>

          <div className="flex w-fit items-center gap-3">
            <div className="inline-flex items-center gap-2 rounded-xl border border-[#013C9E]/10 bg-white px-4 py-2.5 shadow-sm">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
              </span>
              <span className="text-xs font-semibold text-slate-600">Panel Admin BMA</span>
            </div>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                className={cn("h-3.5 w-3.5", loading && "animate-spin")}
                aria-hidden="true"
              />
              Refresh
            </button>
          </div>
        </motion.div>

        {/* ================================================== */}
        {/* ALERT */}
        {/* ================================================== */}
        {!loading && pendingCount > 0 && (
          <motion.div initial="hidden" animate="visible" variants={scaleIn}>
            <Link
              href={PERMINTAAN_HREF}
              className="group flex items-center gap-3 rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-5 shadow-sm transition-shadow duration-300 hover:shadow-md"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100">
                <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h4 className="text-sm font-extrabold text-slate-900">Perlu tindakan</h4>
                <p className="mt-0.5 text-xs text-slate-500">
                  <span className="font-bold text-amber-700">{pendingCount} permintaan</span>{" "}
                  menunggu persetujuan.
                </p>
              </div>
              <ChevronRight
                className="ml-auto h-4 w-4 shrink-0 text-amber-500 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </motion.div>
        )}

        {/* ================================================== */}
        {/* STATS */}
        {/* ================================================== */}
        <motion.section
          initial="hidden"
          animate="visible"
          variants={staggerContainer}
          aria-label="Ringkasan"
        >
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
            {stats.map(({ label, value, icon: Icon }) => (
              <motion.div
                key={label}
                variants={scaleIn}
                className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow duration-300 hover:shadow-md"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#013C9E]/10">
                  <Icon className="h-5 w-5 text-[#013C9E]" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-xl font-extrabold leading-none tabular-nums text-slate-900">
                    {loading ? "—" : value}
                  </p>
                  <p className="mt-1 truncate text-xs text-slate-500">{label}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* ================================================== */}
        {/* PERMINTAAN TERKINI */}
        {/* ================================================== */}
        <motion.section initial="hidden" animate="visible" variants={staggerContainer}>
          <motion.div
            variants={scaleIn}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow duration-300 hover:shadow-md"
          >
            {/* CARD HEADER */}
            <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-7">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#013C9E]/10">
                  <ClipboardList className="h-5 w-5 text-[#013C9E]" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
                    Permintaan Terkini
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                    {RECENT_LIMIT} permintaan peminjaman terbaru.
                  </p>
                </div>
              </div>

              <Link
                href={PERMINTAAN_HREF}
                className="group flex shrink-0 items-center gap-1 text-xs font-bold text-[#013C9E] hover:underline"
              >
                Lihat semua
                <ChevronRight
                  className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </div>

            {/* CARD BODY */}
            {loading ? (
              <div className="space-y-3 p-5 sm:p-7">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-8 animate-pulse rounded-lg bg-slate-100" />
                ))}
              </div>
            ) : recentBookings.length === 0 ? (
              <p className="py-16 text-center text-sm text-slate-400">
                Belum ada data permintaan.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70">
                      {["ID pesanan", "Pemesan", "Kendaraan", "Tanggal pinjam", "Status"].map(
                        (h) => (
                          <th
                            key={h}
                            className="whitespace-nowrap px-5 py-3 text-xs font-semibold text-slate-500 sm:first:pl-7 sm:last:pr-7"
                          >
                            {h}
                          </th>
                        )
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {recentBookings.map((b) => (
                      <tr
                        key={b.id}
                        className="border-b border-slate-100 transition-colors last:border-0 hover:bg-slate-50/70"
                      >
                        <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs text-slate-500 sm:pl-7">
                          {formatOrderId(b.id, b.tanggal_pinjam)}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-xs font-semibold text-slate-900">
                          {b.nama || "—"}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-700">
                          {b.vehicle?.nama_kendaraan ?? "—"}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-500">
                          {formatTanggal(b.tanggal_pinjam)}
                        </td>
                        <td className="px-5 py-3.5 sm:pr-7">
                          <BookingBadge status={b.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* CARD FOOTER */}
            <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-3 sm:px-7">
              <p className="text-center text-[11px] text-slate-400">
                Data diperbarui saat halaman dibuka atau saat tombol Refresh ditekan.
              </p>
            </div>
          </motion.div>
        </motion.section>

        {/* ================================================== */}
        {/* FOOTER */}
        {/* ================================================== */}
        <motion.footer
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="border-t border-slate-200 pt-6 text-center"
        >
          <p className="text-xs font-medium text-slate-400">
            © {new Date().getFullYear()} MyTransportasi BMA ITS
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Sistem Peminjaman Kendaraan Dinas
            <span className="mx-1.5">•</span>
            Institut Teknologi Sepuluh Nopember Surabaya
          </p>
        </motion.footer>
      </div>
    </motion.div>
  );
}