"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  CarFront,
  ChevronRight,
  ChevronDown,
  Bus,
  Users,
  CheckCircle2,
  LogIn,
  ClipboardList,
  Clock,
  Key,
  Shield,
  Zap,
  Eye,
  CalendarCheck,
  Percent,
  LifeBuoy,
} from "lucide-react";
import { getVehicles } from "@/lib/services/vehicle";
import { getAllBookings } from "@/lib/services/booking-service";
import type { Vehicle } from "@/types/vehicle";
import type { Booking } from "@/types/booking";

// ─── Scroll-reveal hook ──────────────────────────────────────────────────────

function useReveal<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const frame = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(frame);
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, visible };
}

function revealStyle(visible: boolean, index = 0): React.CSSProperties {
  return {
    transitionProperty: "opacity, transform",
    transitionDuration: "600ms",
    transitionDelay: `${index * 70}ms`,
    opacity: visible ? 1 : 0,
    transform: visible ? "translateY(0)" : "translateY(20px)",
  };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

interface DashboardStatsData {
  totalVehicles: number;
  activeVehicles: number;
  bookedVehicles: number;
  approvalRate: number;
  monthlyTrips: number;
}

const EMPTY_STATS: DashboardStatsData = {
  totalVehicles: 0,
  activeVehicles: 0,
  bookedVehicles: 0,
  approvalRate: 0,
  monthlyTrips: 0,
};

function computeStats(vehicles: Vehicle[], bookings: Booking[]): DashboardStatsData {
  const activeVehicles = vehicles.filter((v) => v.status_ketersediaan === "tersedia").length;
  const bookedVehicles = vehicles.filter((v) => v.status_ketersediaan === "dipinjam").length;
  const approved = bookings.filter((b) => b.status_booking === "disetujui").length;
  const approvalRate = bookings.length > 0 ? Math.round((approved / bookings.length) * 100) : 0;
  const now = new Date();
  const monthlyTrips = bookings.filter((b) => {
    const d = new Date(b.tanggal_pinjam);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;
  return { totalVehicles: vehicles.length, activeVehicles, bookedVehicles, approvalRate, monthlyTrips };
}

function formatTanggal(dateStr?: string): string {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
}

function formatOrderId(id: number, tanggal?: string): string {
  const year = tanggal ? new Date(tanggal).getFullYear() : new Date().getFullYear();
  return `#BMA-${year}-${String(id).padStart(3, "0")}`;
}

// ─── Badges ──────────────────────────────────────────────────────────────────

function BookingStatusBadge({ status }: { status: string }): React.ReactElement {
  const map: Record<string, { cls: string; label: string }> = {
    menunggu:  { cls: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/30",         label: "Menunggu"  },
    disetujui: { cls: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/30", label: "Disetujui" },
    ditolak:   { cls: "bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-300 dark:border-red-500/30",                     label: "Ditolak"   },
    berjalan:  { cls: "bg-blue-50 text-primary border-blue-200 dark:bg-blue-500/10 dark:border-blue-500/30",                                   label: "Berjalan"  },
    selesai:   { cls: "bg-muted text-muted-foreground border-border",                                                                           label: "Selesai"   },
  };
  const cfg = map[status] ?? { cls: "bg-muted text-muted-foreground border-border", label: status };
  return (
    <span className={`inline-block whitespace-nowrap rounded-md border px-2.5 py-1 text-[11px] font-semibold ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
}

function VehicleStatusBadge({ status }: { status: string }): React.ReactElement {
  const map: Record<string, { dot: string; cls: string; label: string }> = {
    tersedia:     { dot: "bg-emerald-500", cls: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300", label: "Tersedia"    },
    dipinjam:     { dot: "bg-red-500",     cls: "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300",                 label: "Dipinjam"    },
    pemeliharaan: { dot: "bg-amber-500",   cls: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",         label: "Maintenance" },
  };
  const cfg = map[status] ?? { dot: "bg-slate-400", cls: "bg-muted text-muted-foreground", label: status };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${cfg.cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

// ─── Section header ──────────────────────────────────────────────────────────

function SectionHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}): React.ReactElement {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        <h2 className="text-lg font-bold tracking-tight text-foreground md:text-xl">{title}</h2>
        {subtitle && <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

// ─── Welcome banner ──────────────────────────────────────────────────────────

function WelcomeBanner(): React.ReactElement {
  return (
    <section
      id="beranda"
      className="relative overflow-hidden rounded-2xl border bg-card px-6 py-10 shadow-sm md:px-10 md:py-14"
    >
      {/* <div className="pointer-events-none absolute inset-0 opacity-70 dark:opacity-20" aria-hidden="true">
        <HeroBackground />
      </div> */}

      <div className="relative z-10 max-w-xl">
        <p className="mb-3 text-xs font-semibold text-primary">Biro Manajemen Aset · ITS Surabaya</p>

        <h1 className="mb-4 text-2xl font-extrabold leading-tight tracking-tight text-foreground md:text-4xl">
          Sistem Peminjaman Kendaraan Dinas <span className="text-primary">BMA ITS</span>
        </h1>

        <p className="mb-7 max-w-md text-sm leading-relaxed text-muted-foreground">
          Ajukan peminjaman kendaraan dinas dengan mudah, cepat, dan transparan untuk mendukung
          mobilitas operasional sivitas akademika ITS.
        </p>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/form"
            className="inline-flex items-center rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-md transition hover:brightness-110 active:scale-[0.98]"
          >
            Ajukan peminjaman
          </Link>
          <Link
            href="/jenis-kendaraan"
            className="inline-flex items-center rounded-lg border bg-card/80 px-6 py-3 text-sm font-semibold text-foreground transition hover:bg-muted"
          >
            Lihat kendaraan
          </Link>
        </div>
      </div>
    </section>
  );
}

// ─── Stats ───────────────────────────────────────────────────────────────────

function StatsSection({
  stats,
  loading,
}: {
  stats: DashboardStatsData;
  loading: boolean;
}): React.ReactElement {
  const { ref, visible } = useReveal();

  const items = [
    { label: "Total armada",     value: stats.totalVehicles,  icon: Bus,           suffix: ""  },
    { label: "Tersedia",         value: stats.activeVehicles, icon: CheckCircle2,  suffix: ""  },
    { label: "Sedang dipinjam",  value: stats.bookedVehicles, icon: CarFront,      suffix: ""  },
    { label: "Trip bulan ini",   value: stats.monthlyTrips,   icon: CalendarCheck, suffix: ""  },
    { label: "Pengajuan disetujui", value: stats.approvalRate, icon: Percent,      suffix: "%" },
  ];

  return (
    <section ref={ref} aria-label="Ringkasan">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {items.map(({ label, value, icon: Icon, suffix }, i) => (
          <div
            key={label}
            className="flex items-center gap-3 rounded-xl border bg-card p-4"
            style={revealStyle(visible, i)}
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted text-primary">
              <Icon className="h-5 w-5" strokeWidth={1.8} />
            </div>
            <div className="min-w-0">
              <p className="text-xl font-extrabold leading-none text-foreground">
                {loading ? "—" : `${value}${suffix}`}
              </p>
              <p className="mt-1 truncate text-xs text-muted-foreground">{label}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// ─── Features ────────────────────────────────────────────────────────────────

function FeaturesSection(): React.ReactElement {
  const { ref, visible } = useReveal();

  const features = [
    { Icon: ClipboardList, title: "Mudah",      desc: "Ajukan hanya dalam beberapa klik, tanpa birokrasi kertas yang rumit." },
    { Icon: Zap,           title: "Cepat",      desc: "Approval dan pelacakan realtime menjaga jadwal perjalanan Anda tetap lancar." },
    { Icon: Eye,           title: "Transparan", desc: "Pantau status pengajuan kapan saja dari dashboard pengguna." },
    { Icon: Shield,        title: "Aman",       desc: "Approval berjenjang yang akuntabel sesuai standar ITS." },
  ];

  return (
    <section aria-label="Keunggulan layanan">
      <div ref={ref} className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {features.map(({ Icon, title, desc }, i) => (
          <div
            key={title}
            className="rounded-xl border bg-card p-5"
            style={revealStyle(visible, i)}
          >
            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-muted text-primary">
              <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
            </div>
            <h3 className="mb-1 text-sm font-bold text-foreground">{title}</h3>
            <p className="text-xs leading-relaxed text-muted-foreground">{desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

// ─── How it works ────────────────────────────────────────────────────────────

function HowItWorksSection(): React.ReactElement {
  const { ref, visible } = useReveal<HTMLOListElement>();

  const steps = [
    { Icon: LogIn,         title: "Login",           desc: "Gunakan akun myITS" },
    { Icon: CarFront,      title: "Pilih kendaraan", desc: "Sesuai kebutuhan dinas" },
    { Icon: ClipboardList, title: "Isi form",        desc: "Detail jadwal dan tujuan" },
    { Icon: Clock,         title: "Tunggu approval", desc: "Review oleh unit terkait" },
    { Icon: Key,           title: "Ambil kendaraan", desc: "Kunci di area parkir BMA" },
  ];

  return (
    <section aria-labelledby="alur-title">
      <SectionHeader title="Alur peminjaman" subtitle="Lima langkah dari login sampai kendaraan siap dipakai" />

      <ol ref={ref} className="grid grid-cols-1 gap-3 rounded-2xl border bg-card p-5 sm:grid-cols-2 lg:grid-cols-5">
        {steps.map(({ Icon, title, desc }, i) => (
          <li
            key={title}
            className="flex items-start gap-3 lg:flex-col lg:items-center lg:text-center"
            style={revealStyle(visible, i)}
          >
            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full border bg-muted text-primary">
              <Icon className="h-5 w-5" strokeWidth={1.8} />
              <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                {i + 1}
              </span>
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground">{title}</h3>
              <p className="text-xs text-muted-foreground">{desc}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

// ─── Fleet ───────────────────────────────────────────────────────────────────

function FleetStatusSection({
  vehicles,
  loading,
}: {
  vehicles: Vehicle[];
  loading: boolean;
}): React.ReactElement {
  const { ref, visible } = useReveal();
  const displayed = vehicles.slice(0, 6);

  return (
    <section id="armada" className="scroll-mt-24">
      <SectionHeader
        title="Ketersediaan kendaraan"
        subtitle="Pilih armada yang paling sesuai untuk perjalanan Anda"
        action={
          <Link
            href="/jenis-kendaraan"
            className="flex shrink-0 items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            Lihat semua <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-72 animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
      ) : displayed.length === 0 ? (
        <p className="rounded-2xl border bg-card py-16 text-center text-sm text-muted-foreground">
          Belum ada data kendaraan.
        </p>
      ) : (
        <div ref={ref} className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {displayed.map((v, i) => (
            <article
              key={v.id}
              className="flex flex-col overflow-hidden rounded-2xl border bg-card shadow-sm transition-shadow hover:shadow-md"
              style={revealStyle(visible, i)}
            >
              <div className="relative flex h-40 items-center justify-center bg-muted/60">
                <div className="absolute left-3 top-3 z-10">
                  <VehicleStatusBadge status={v.status_ketersediaan} />
                </div>
                <Image
                  src="/SPS-nobg.png"
                  alt={v.nama_kendaraan}
                  width={220}
                  height={120}
                  className={`h-28 w-auto object-contain ${
                    v.status_ketersediaan === "dipinjam" ? "opacity-40 grayscale" : ""
                  }`}
                />
              </div>

              <div className="flex flex-1 flex-col p-5">
                <p className="mb-0.5 text-xs text-muted-foreground">{v.jenis_kendaraan ?? "Kendaraan"}</p>
                <h3 className="mb-3 text-sm font-bold leading-tight text-foreground">{v.nama_kendaraan}</h3>

                <div className="mb-4 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Kapasitas</span>
                    <span className="flex items-center gap-1 font-semibold text-foreground">
                      <Users className="h-3 w-3 text-muted-foreground" />
                      {v.kapasitas_penumpang} orang
                    </span>
                  </div>
                  {v.nomor_polisi && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Nomor polisi</span>
                      <span className="font-mono font-semibold text-foreground">{v.nomor_polisi}</span>
                    </div>
                  )}
                </div>

                <Link
                  href="/form"
                  className="mt-auto w-full rounded-xl border border-primary py-2.5 text-center text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                >
                  Pilih kendaraan
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

// ─── Booking history ─────────────────────────────────────────────────────────

function BookingHistorySection({
  bookings,
  loading,
}: {
  bookings: Booking[];
  loading: boolean;
}): React.ReactElement {
  const { ref, visible } = useReveal();

  return (
    <section id="booking" className="scroll-mt-24">
      <SectionHeader
        title="Riwayat pemesanan terkini"
        action={
          <Link
            href="/status"
            className="flex shrink-0 items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            Cek status <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      <div ref={ref} className="overflow-hidden rounded-2xl border bg-card shadow-sm" style={revealStyle(visible)}>
        {loading ? (
          <div className="space-y-3 p-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-8 animate-pulse rounded bg-muted" />
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <p className="py-16 text-center text-sm text-muted-foreground">Belum ada data pemesanan.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left">
              <thead>
                <tr className="border-b bg-muted/50">
                  {["ID pesanan", "Kendaraan", "Pemesan", "Tanggal pinjam", "Tanggal kembali", "Status"].map((h) => (
                    <th key={h} className="whitespace-nowrap px-5 py-3 text-xs font-semibold text-muted-foreground">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {bookings.slice(0, 8).map((b) => (
                  <tr key={b.id} className="border-b last:border-0 transition-colors hover:bg-muted/40">
                    <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs text-muted-foreground">
                      {formatOrderId(b.id, b.tanggal_pinjam)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-xs font-semibold text-foreground">
                      {b.vehicle?.nama_kendaraan ?? "—"}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-xs text-foreground/80">{b.nama ?? "—"}</td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-xs text-muted-foreground">
                      {formatTanggal(b.tanggal_pinjam)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-xs text-muted-foreground">
                      {formatTanggal(b.tanggal_kembali)}
                    </td>
                    <td className="px-5 py-3.5">
                      <BookingStatusBadge status={b.status_booking} />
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

// ─── FAQ ─────────────────────────────────────────────────────────────────────

const FAQS = [
  {
    q: "Siapa yang bisa meminjam kendaraan dinas?",
    a: "Seluruh civitas akademika ITS yang memiliki akun myITS aktif dapat mengajukan peminjaman kendaraan dinas untuk keperluan dinas resmi.",
  },
  {
    q: "Berapa lama proses approval pengajuan?",
    a: "Approval maksimal 1×24 jam kerja setelah pengajuan diterima. Anda akan mendapat notifikasi melalui email dan sistem.",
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
  const { ref, visible } = useReveal();
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section>
      <SectionHeader title="Pertanyaan umum" subtitle="Informasi tambahan seputar peminjaman kendaraan" />

      <div ref={ref} className="space-y-2">
        {FAQS.map((faq, i) => {
          const open = openIndex === i;
          return (
            <div
              key={faq.q}
              className={`overflow-hidden rounded-xl border bg-card transition-shadow ${
                open ? "border-primary/30 shadow-md" : ""
              }`}
              style={revealStyle(visible, i)}
            >
              <button
                type="button"
                aria-expanded={open}
                aria-controls={`faq-panel-${i}`}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                onClick={() => setOpenIndex(open ? null : i)}
              >
                <span className="text-sm font-semibold text-foreground">{faq.q}</span>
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
                style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
              >
                <div className="overflow-hidden">
                  <p className="px-5 pb-4 text-sm leading-relaxed text-muted-foreground">{faq.a}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

// ─── Help card (menggantikan CTA + footer besar) ─────────────────────────────

function HelpCard(): React.ReactElement {
  return (
    <section className="flex flex-col items-start gap-4 rounded-2xl bg-primary p-6 text-primary-foreground sm:flex-row sm:items-center sm:justify-between md:p-8">
      <div className="flex items-start gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15">
          <LifeBuoy className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-base font-bold md:text-lg">Butuh bantuan dengan peminjaman?</h2>
          <p className="mt-1 text-sm opacity-80">
            Hubungi admin fleet BMA untuk pertanyaan seputar jadwal, kendaraan, dan prosedur.
          </p>
        </div>
      </div>
      <Link
        href="/kontak"
        className="shrink-0 rounded-lg bg-white px-6 py-3 text-sm font-semibold text-[#003F88] shadow-lg transition hover:bg-blue-50"
      >
        Hubungi admin
      </Link>
    </section>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function ITSFleetManagerPage(): React.ReactElement {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [stats, setStats] = useState<DashboardStatsData>(EMPTY_STATS);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function load(): Promise<void> {
      try {
        const [vehiclesData, bookingsResponse] = await Promise.all([
          getVehicles().catch(() => [] as Vehicle[]),
          getAllBookings().catch(() => ({
            data: [],
            total: 0,
            meta: { current_page: 1, last_page: 1, per_page: 15 },
          })),
        ]);
        const bookingsData = bookingsResponse.data || [];
        setVehicles(vehiclesData);
        setBookings(bookingsData);
        setStats(computeStats(vehiclesData, bookingsData));
      } catch (err) {
        console.error("Gagal memuat data:", err);
      } finally {
        setLoading(false);
      }
    }

    // Muat ulang tiap tengah malam (timer selalu diganti, jadi cleanup menghapus yang terbaru)
    const scheduleNextRefresh = (): void => {
      const now = new Date();
      const midnight = new Date(now);
      midnight.setHours(24, 0, 0, 0);
      timer = setTimeout(() => {
        void load();
        scheduleNextRefresh();
      }, midnight.getTime() - now.getTime());
    };

    void load();
    scheduleNextRefresh();

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, []);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 pb-12 pt-2 sm:px-6 lg:px-10 lg:pt-10">
      <WelcomeBanner />
      <StatsSection stats={stats} loading={loading} />
      <FeaturesSection />
      <FleetStatusSection vehicles={vehicles} loading={loading} />
      <BookingHistorySection bookings={bookings} loading={loading} />
      <HowItWorksSection />
      <FAQSection />
      <HelpCard />
    </div>
  );
}