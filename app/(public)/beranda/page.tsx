
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bus,
  CalendarCheck,
  CalendarDays,
  CarFront,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Clock,
  Eye,
  Key,
  LifeBuoy,
  Percent,
  Shield,
  Users,
  Zap,
} from "lucide-react";

import { getVehicles } from "@/lib/services/vehicle";
import { getAllBookings } from "@/lib/services/booking-service";
import {
  getDashboardStats,
  type DashboardStats,
} from "@/lib/services/stats-service";

import type { Vehicle, VehicleStatus } from "@/types/vehicle";
import type { Booking } from "@/types/booking";

// ─── TYPES ───────────────────────────────────────────────────────────────────

interface DashboardData {
  vehicles: Vehicle[];
  bookings: Booking[];
  stats: DashboardStats | null;
  failed: boolean;
}

type BadgeConfig = {
  cls: string;
  label: string;
};

type VehicleBadgeConfig = BadgeConfig & {
  dot: string;
};

// ─── HELPERS ─────────────────────────────────────────────────────────────────

// Validasi array dari API
function safeArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

// Normalisasi status kendaraan.
// VehicleStatus mengikuti tipe yang didefinisikan di types/vehicle.ts.
function normalizeVehicleStatus(value: unknown): VehicleStatus {
  const status = String(value ?? "")
    .toLowerCase()
    .trim()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");

  switch (status) {
    case "tersedia":
    case "available":
    case "ready":
      return "tersedia";

    case "sedang digunakan":
    case "digunakan":
    case "dipinjam":
    case "in use":
    case "in use vehicle":
    case "borrowed":
    case "booked":
      return "sedang digunakan";

    default:
      // Fallback aman: kendaraan tidak dianggap tersedia
      return "sedang digunakan";
  }
}

// Status nyata kendaraan hari ini
function liveOf(v: Vehicle): VehicleStatus {
  const liveStatus = v.live_status;

  if (liveStatus) {
    return normalizeVehicleStatus(liveStatus);
  }

  return normalizeVehicleStatus(v.status_ketersediaan);
}

// Tanggal booking disimpan sebagai tanggal UTC tengah malam.
// Gunakan UTC agar tanggal tidak bergeser.
function formatTanggal(dateStr?: string | null): string {
  if (!dateStr) return "—";

  const date = new Date(dateStr);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatOrderId(id: number, tanggal?: string | null): string {
  const parsedDate = tanggal ? new Date(tanggal) : null;

  const year =
    parsedDate && !Number.isNaN(parsedDate.getTime())
      ? parsedDate.getUTCFullYear()
      : new Date().getFullYear();

  return `#BMA-${year}-${String(id).padStart(3, "0")}`;
}

const isBus = (v: Vehicle): boolean =>
  /bus/i.test(v.jenis_kendaraan ?? "");

// ─── DECORATIVE SHAPES ───────────────────────────────────────────────────────

const SHAPES = [
  "M80 90C80 30 20 30 20 100C20 170 90 180 150 120",
  "M220 60L420 260",
  "M520 40C580 10 650 70 720 150",
  "M760 230C820 300 900 300 960 240",
  "M300 330L420 420",
];

// ─── BOOKING STATUS BADGE ────────────────────────────────────────────────────

const BOOKING_STATUS_CONFIG: Record<string, BadgeConfig> = {
  menunggu: {
    cls: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/30",
    label: "Menunggu",
  },

  disetujui: {
    cls: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/30",
    label: "Disetujui",
  },

  ditolak: {
    cls: "bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-300 dark:border-red-500/30",
    label: "Ditolak",
  },

  berjalan: {
    cls: "bg-blue-50 text-primary border-blue-200 dark:bg-blue-500/10 dark:border-blue-500/30",
    label: "Berjalan",
  },

  selesai: {
    cls: "bg-muted text-muted-foreground border-border",
    label: "Selesai",
  },
};

function BookingStatusBadge({
  status,
}: {
  status?: string | null;
}): React.ReactElement {
  const normalizedStatus = (status ?? "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "_");

  const cfg: BadgeConfig =
    BOOKING_STATUS_CONFIG[normalizedStatus] ?? {
      cls: "bg-muted text-muted-foreground border-border",
      label: status?.trim() || "Tidak diketahui",
    };

  return (
    <span
      className={`inline-block whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-bold ${cfg.cls}`}
    >
      {cfg.label}
    </span>
  );
}

// ─── VEHICLE STATUS BADGE ────────────────────────────────────────────────────

const VEHICLE_STATUS_CONFIG: Record<string, VehicleBadgeConfig> = {
  tersedia: {
    dot: "bg-emerald-500",
    cls: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
    label: "Tersedia",
  },

  "sedang digunakan": {
    dot: "bg-amber-500",
    cls: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
    label: "Sedang digunakan",
  },
};

function VehicleStatusBadge({
  status,
}: {
  status?: VehicleStatus | string | null;
}): React.ReactElement {
  const normalizedStatus = normalizeVehicleStatus(status);

  // Selalu ada fallback sehingga cfg tidak pernah undefined
  const cfg: VehicleBadgeConfig =
    VEHICLE_STATUS_CONFIG[normalizedStatus] ?? {
      dot: "bg-slate-500",
      cls: "bg-slate-100 text-slate-600 dark:bg-slate-500/10 dark:text-slate-300",
      label: "Status tidak diketahui",
    };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${cfg.cls}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

// ─── SECTION HEADER ──────────────────────────────────────────────────────────

function SectionHeader({
  id,
  title,
  subtitle,
  action,
}: {
  id?: string;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}): React.ReactElement {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        <h2
          id={id}
          className="text-xl font-bold tracking-tight text-foreground md:text-2xl"
        >
          {title}
        </h2>

        {subtitle && (
          <p className="mt-1 text-sm text-muted-foreground">
            {subtitle}
          </p>
        )}
      </div>

      {action}
    </div>
  );
}

// ─── TEXT LINK ───────────────────────────────────────────────────────────────

function TextLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <Link
      href={href}
      className="flex shrink-0 items-center gap-1 text-sm font-bold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      {children}
    </Link>
  );
}

// ─── WELCOME BANNER ──────────────────────────────────────────────────────────

function WelcomeBanner(): React.ReactElement {
  return (
    <section
      id="beranda"
      className="relative overflow-hidden rounded-2xl border bg-card px-5 py-10 sm:px-8 md:px-12 md:py-16"
    >
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full text-foreground/[0.04]"
        viewBox="0 0 1000 420"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        stroke="currentColor"
        strokeWidth={60}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {SHAPES.map((d) => (
          <path key={d} d={d} />
        ))}
      </svg>

      <div className="relative z-10 max-w-xl">
        <h1 className="mb-4 text-2xl font-extrabold leading-tight tracking-tight text-foreground md:text-4xl">
          Sistem Peminjaman Kendaraan Dinas{" "}
          <span className="text-primary">BMA ITS</span>
        </h1>

        <p className="mt-6 max-w-md text-base leading-7 text-muted-foreground">
          Ajukan peminjaman kendaraan dinas dengan mudah, cepat, dan
          transparan untuk mendukung mobilitas operasional sivitas
          akademika ITS.
        </p>

        <div className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-4">
          <Link
            href="/form"
            className="inline-flex items-center gap-3 rounded-2xl bg-primary px-10 py-4 text-sm font-bold text-primary-foreground transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            Ajukan peminjaman
            <ArrowRight className="h-4 w-4" />
          </Link>

          <Link
            href="/jadwal"
            className="inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Jadwal Reservasi
            <CalendarDays className="h-[18px] w-[18px]" />
          </Link>
        </div>
      </div>
    </section>
  );
}

// ─── STATISTICS ──────────────────────────────────────────────────────────────

function StatsSection({
  vehicles,
  serverStats,
  loading,
}: {
  vehicles: Vehicle[];
  serverStats: DashboardStats | null;
  loading: boolean;
}): React.ReactElement {
  const show = (
    value: number | undefined | null,
    suffix = ""
  ): string => {
    return loading || value == null ? "—" : `${value}${suffix}`;
  };

  const items = [
    {
      label: "Total armada",
      value: show(vehicles.length),
      icon: Bus,
    },
    {
      label: "Tersedia",
      value: show(
        vehicles.filter((v) => liveOf(v) === "tersedia").length
      ),
      icon: CheckCircle2,
    },
    {
      label: "Sedang digunakan",
      value: show(
        vehicles.filter(
          (v) => liveOf(v) === "sedang digunakan"
        ).length
      ),
      icon: CarFront,
    },
    {
      label: "Trip bulan ini",
      value: show(serverStats?.monthly_trips),
      icon: CalendarCheck,
    },
    {
      label: "Pengajuan disetujui",
      value: show(serverStats?.approval_rate, "%"),
      icon: Percent,
    },
  ];

  return (
    <section aria-label="Ringkasan">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {items.map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className="flex items-center gap-3 rounded-xl border bg-card p-4"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Icon className="h-5 w-5" strokeWidth={1.8} />
            </div>

            <div className="min-w-0">
              <p className="text-xl font-extrabold leading-none text-foreground">
                {value}
              </p>

              <p className="mt-1 truncate text-xs text-muted-foreground">
                {label}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// ─── FEATURES ────────────────────────────────────────────────────────────────

const FEATURES = [
  {
    Icon: ClipboardList,
    title: "Mudah",
    desc: "Ajukan hanya dalam beberapa klik, tanpa birokrasi kertas yang rumit.",
  },
  {
    Icon: Zap,
    title: "Cepat",
    desc: "Persetujuan dan pelacakan status menjaga jadwal perjalanan Anda tetap lancar.",
  },
  {
    Icon: Eye,
    title: "Transparan",
    desc: "Pantau status pengajuan kapan saja lewat menu Status.",
  },
  {
    Icon: Shield,
    title: "Aman",
    desc: "Persetujuan oleh admin BMA yang akuntabel sesuai standar ITS.",
  },
];

function FeaturesSection(): React.ReactElement {
  return (
    <section aria-label="Keunggulan layanan">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {FEATURES.map(({ Icon, title, desc }) => (
          <div key={title} className="rounded-xl border bg-card p-5">
            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
            </div>

            <h3 className="mb-1 text-sm font-bold text-foreground">
              {title}
            </h3>

            <p className="text-xs leading-relaxed text-muted-foreground">
              {desc}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

// ─── FLEET ───────────────────────────────────────────────────────────────────


// ─── BOOKING HISTORY ─────────────────────────────────────────────────────────

function BookingHistorySection({
  bookings,
  loading,
}: {
  bookings: Booking[];
  loading: boolean;
}): React.ReactElement {
  return (
    <section id="booking" className="scroll-mt-24">
      <SectionHeader
        title="Riwayat pemesanan terkini"
        subtitle="Nama peminjam disamarkan demi privasi"
        action={
          <TextLink href="/status">
            Cek status <ChevronRight className="h-4 w-4" />
          </TextLink>
        }
      />

      <div className="overflow-hidden rounded-2xl border bg-card">
        {loading ? (
          <div className="space-y-3 p-6">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className="h-8 animate-pulse rounded bg-muted"
              />
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <p className="py-16 text-center text-sm text-muted-foreground">
            Belum ada data pemesanan.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left">
              <thead>
                <tr className="border-b bg-muted/50">
                  {[
                    "ID pesanan",
                    "Kendaraan",
                    "Pemesan",
                    "Tanggal pinjam",
                    "Tanggal kembali",
                    "Status",
                  ].map((h) => (
                    <th
                      key={h}
                      scope="col"
                      className="whitespace-nowrap px-5 py-3 text-xs font-bold text-muted-foreground"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {bookings.slice(0, 8).map((b) => (
                  <tr
                    key={b.id}
                    className="border-b transition-colors last:border-0 hover:bg-muted/40"
                  >
                    <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs text-muted-foreground">
                      {formatOrderId(b.id, b.tanggal_pinjam)}
                    </td>

                    <td className="whitespace-nowrap px-5 py-3.5 text-xs font-semibold text-foreground">
                      {b.vehicle?.nama_kendaraan ?? "—"}
                    </td>

                    <td className="whitespace-nowrap px-5 py-3.5 text-xs text-foreground/80">
                      {b.nama ?? "—"}
                    </td>

                    <td className="whitespace-nowrap px-5 py-3.5 text-xs text-muted-foreground">
                      {formatTanggal(b.tanggal_pinjam)}
                    </td>

                    <td className="whitespace-nowrap px-5 py-3.5 text-xs text-muted-foreground">
                      {formatTanggal(b.tanggal_kembali)}
                    </td>

                    <td className="px-5 py-3.5">
                      <BookingStatusBadge status={b.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

// ─── HOW IT WORKS ────────────────────────────────────────────────────────────

const STEPS = [
  {
    Icon: CalendarDays,
    title: "Cek jadwal",
    desc: "Lihat ketersediaan kendaraan",
  },
  {
    Icon: CarFront,
    title: "Pilih kendaraan",
    desc: "Sesuai kebutuhan dinas",
  },
  {
    Icon: ClipboardList,
    title: "Isi form",
    desc: "Detail jadwal dan tujuan",
  },
  {
    Icon: Clock,
    title: "Tunggu persetujuan",
    desc: "Ditinjau oleh admin BMA",
  },
  {
    Icon: Key,
    title: "Ambil kendaraan",
    desc: "Kunci di area parkir BMA",
  },
];

function HowItWorksSection(): React.ReactElement {
  return (
    <section aria-labelledby="alur-title">
      <SectionHeader
        id="alur-title"
        title="Alur peminjaman"
        subtitle="Lima langkah dari cek jadwal sampai kendaraan siap dipakai"
      />

      <ol className="grid grid-cols-1 gap-5 rounded-2xl border bg-card p-5 sm:grid-cols-2 sm:p-6 xl:grid-cols-5">
        {STEPS.map(({ Icon, title, desc }, i) => (
          <li
            key={title}
            className="flex items-start gap-3 xl:flex-col xl:items-center xl:text-center"
          >
            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Icon className="h-5 w-5" strokeWidth={1.8} />

              <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                {i + 1}
              </span>
            </div>

            <div>
              <h3 className="text-sm font-bold text-foreground">
                {title}
              </h3>

              <p className="text-xs text-muted-foreground">
                {desc}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

// ─── FAQ ─────────────────────────────────────────────────────────────────────

const FAQS = [
  {
    q: "Siapa yang bisa meminjam kendaraan dinas?",
    a: "Sivitas akademika ITS untuk keperluan dinas resmi. Cukup isi formulir peminjaman dengan NRP dan data diri; tidak perlu membuat akun atau login.",
  },
  {
    q: "Berapa lama proses persetujuan pengajuan?",
    a: "Persetujuan maksimal 1×24 jam kerja setelah pengajuan diterima. Pantau statusnya kapan saja di menu Status dengan memasukkan NRP Anda.",
  },
  {
    q: "Apakah termasuk pengemudi?",
    a: "Ya, setiap peminjaman kendaraan dinas BMA ITS sudah termasuk pengemudi resmi yang tersertifikasi.",
  },
  {
    q: "Apa yang harus dilakukan jika terlambat mengembalikan?",
    a: "Segera hubungi admin BMA. Keterlambatan tanpa konfirmasi dapat mempengaruhi prioritas peminjaman berikutnya.",
  },
  {
    q: "Apakah ada biaya peminjaman?",
    a: "Peminjaman untuk kegiatan resmi institusi tidak dikenakan biaya. Untuk kegiatan non-dinas, silakan hubungi admin BMA.",
  },
  {
    q: "Bagaimana jika kendaraan mengalami masalah?",
    a: "Segera hubungi pengemudi dan laporkan ke admin BMA melalui hotline yang tertera di kartu peminjaman Anda.",
  },
];

function FAQSection(): React.ReactElement {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section>
      <SectionHeader
        title="Pertanyaan umum"
        subtitle="Informasi tambahan seputar peminjaman kendaraan"
      />

      <div className="space-y-2">
        {FAQS.map((faq, i) => {
          const open = openIndex === i;

          return (
            <div
              key={faq.q}
              className={`overflow-hidden rounded-xl border bg-card ${
                open ? "border-primary/40" : ""
              }`}
            >
              <button
                type="button"
                aria-expanded={open}
                aria-controls={`faq-panel-${i}`}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
                onClick={() => setOpenIndex(open ? null : i)}
              >
                <span className="text-sm font-bold text-foreground">
                  {faq.q}
                </span>

                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-primary transition-transform duration-300 ${
                    open ? "rotate-180" : ""
                  }`}
                />
              </button>

              <div
                id={`faq-panel-${i}`}
                role="region"
                className="grid transition-[grid-template-rows] duration-300 ease-in-out"
                style={{
                  gridTemplateRows: open ? "1fr" : "0fr",
                }}
              >
                <div className="overflow-hidden">
                  <p className="px-5 pb-4 text-sm leading-relaxed text-muted-foreground">
                    {faq.a}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

// ─── HELP CARD ───────────────────────────────────────────────────────────────

function HelpCard(): React.ReactElement {
  return (
    <section className="flex flex-col items-start gap-4 rounded-2xl bg-primary p-6 text-primary-foreground sm:flex-row sm:items-center sm:justify-between md:p-8">
      <div className="flex items-start gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15">
          <LifeBuoy className="h-5 w-5" />
        </div>

        <div>
          <h2 className="text-base font-bold md:text-lg">
            Butuh bantuan dengan peminjaman?
          </h2>

          <p className="mt-1 text-sm opacity-80">
            Hubungi admin fleet BMA untuk pertanyaan seputar jadwal,
            kendaraan, dan prosedur.
          </p>
        </div>
      </div>

      <Link
        href="/kontak"
        className="shrink-0 rounded-2xl bg-white px-8 py-3 text-sm font-bold text-primary transition hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
      >
        Hubungi admin
      </Link>
    </section>
  );
}

// ─── FETCH DASHBOARD DATA ────────────────────────────────────────────────────

// Mengambil data tanpa memanggil setState.
// Setiap endpoint ditangani secara independen agar kegagalan satu API
// tidak menyebabkan seluruh dashboard gagal ditampilkan.

async function fetchDashboardData(): Promise<DashboardData> {
  const [vehicleResult, bookingResult, statsResult] =
    await Promise.allSettled([
      getVehicles(),
      getAllBookings(),
      getDashboardStats(),
    ]);

  const vehicles =
    vehicleResult.status === "fulfilled"
      ? safeArray<Vehicle>(vehicleResult.value)
      : [];

  const bookings =
    bookingResult.status === "fulfilled"
      ? safeArray<Booking>(bookingResult.value?.data)
      : [];

  const stats =
    statsResult.status === "fulfilled"
      ? statsResult.value
      : null;

  return {
    vehicles,
    bookings,
    stats,
    failed:
      vehicleResult.status === "rejected" ||
      bookingResult.status === "rejected" ||
      statsResult.status === "rejected",
  };
}

// ─── PAGE ────────────────────────────────────────────────────────────────────

export default function DashboardPage(): React.ReactElement {
  const [data, setData] = useState<DashboardData | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    // Mengambil data dashboard
    const refresh = async (): Promise<void> => {
      try {
        const result = await fetchDashboardData();

        if (!cancelled) {
          setData(result);
        }
      } catch (error) {
        console.error("Dashboard fetch error:", error);

        if (!cancelled) {
          setData({
            vehicles: [],
            bookings: [],
            stats: null,
            failed: true,
          });
        }
      }
    };

    // Refresh otomatis setiap tengah malam
    const scheduleNextRefresh = (): void => {
      const now = new Date();
      const midnight = new Date(now);

      midnight.setHours(24, 0, 0, 0);

      const delay = Math.max(
        1000,
        midnight.getTime() - now.getTime()
      );

      timer = setTimeout(async () => {
        await refresh();

        if (!cancelled) {
          scheduleNextRefresh();
        }
      }, delay);
    };

    void refresh();
    scheduleNextRefresh();

    return () => {
      cancelled = true;

      if (timer) {
        clearTimeout(timer);
      }
    };
  }, [reloadKey]);

  const loading = data === null;

  const vehicles = data?.vehicles ?? [];
  const bookings = data?.bookings ?? [];

  const handleRetry = (): void => {
    setData(null);
    setReloadKey((current) => current + 1);
  };

  return (
    <div className="w-full min-w-0 max-w-[1600px] space-y-8 px-4 pb-12 pt-4 sm:px-6 sm:space-y-10 lg:px-8 lg:pt-8">

      {/* WELCOME */}
      <WelcomeBanner />

      {/* ERROR STATE */}
      {data?.failed && (
        <div
          role="alert"
          className="flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
        >
          <span>
            Sebagian data gagal dimuat. Data yang berhasil diterima
            tetap ditampilkan.
          </span>

          <button
            type="button"
            onClick={handleRetry}
            className="shrink-0 font-bold underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
          >
            Coba lagi
          </button>
        </div>
      )}

      {/* STATISTICS */}
      <StatsSection
        vehicles={vehicles}
        serverStats={data?.stats ?? null}
        loading={loading}
      />

      {/* FEATURES */}
      <FeaturesSection />


      {/* BOOKING HISTORY */}
      <BookingHistorySection
        bookings={bookings}
        loading={loading}
      />

      {/* HOW IT WORKS */}
      <HowItWorksSection />

      {/* FAQ */}
      <FAQSection />

      {/* HELP */}
      <HelpCard />

    </div>
  );
}
