"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import type { ChangeEvent, ElementType, FormEvent, ReactNode } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { isAxiosError } from "axios";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Calendar,
  Car,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Clock,
  FileText,
  Fuel,
  GraduationCap,
  Hash,
  LifeBuoy,
  Search,
  Send,
  ShieldCheck,
  User,
  X,
} from "lucide-react";

import type { BookingPayload } from "@/types/booking";
import type { Vehicle } from "@/types/vehicle";
import { submitBooking, getAvailableVehicles } from "@/lib/services/booking-service";

// ─────────────────────────────────────────────────────────────────────────────
// SECURITY CONSTANTS
// ─────────────────────────────────────────────────────────────────────────────

const RATE_LIMIT_MAX = 10;
const RATE_LIMIT_WINDOW = 5 * 60 * 1000;
const MIN_SUBMIT_INTERVAL = 2000;
const MAX_NAMA = 100;
const MAX_KEPERLUAN = 500;
const NRP_REGEX = /^\d{8,18}$/;
const NAMA_REGEX = /^[a-zA-Z\s.,'’\-]+$/;
const HONEYPOT_FIELD = "website";
const TOAST_DURATION = 5000;
const DAY_MS = 86_400_000;

// ─────────────────────────────────────────────────────────────────────────────
// UNIT KERJA DATA
// ─────────────────────────────────────────────────────────────────────────────

const UNIT_KERJA_ITS = {
  direktorat: [
    "Direktorat Pendidikan Sarjana dan Pascasarjana",
    "Direktorat Kemahasiswaan",
    "Direktorat Pengembangan Akademik dan Inovasi Pembelajaran",
    "Direktorat Perencanaan dan Pengembangan Strategis",
    "Direktorat Sumber Daya Manusia dan Organisasi",
    "Direktorat Teknologi dan Pengembangan Sistem Informasi",
    "Direktorat Riset dan Pengabdian kepada Masyarakat",
    "Direktorat Inovasi dan Science Techno Park",
    "Direktorat Kerja Sama dan Pengelolaan Usaha",
    "Direktorat Kemitraan Global",
    "Biro Manajemen Aset",
    "Biro Keuangan",
  ],
  fakultas: [
    "Fakultas Sains dan Analitika Data",
    "Fakultas Teknologi Industri dan Sistem Rekayasa",
    "Fakultas Teknik Sipil, Perencanaan, dan Kebumian",
    "Fakultas Teknologi Kelautan",
    "Fakultas Teknologi Elektro dan Informatika Cerdas",
    "Fakultas Desain Kreatif dan Bisnis Digital",
    "Fakultas Vokasi",
    "Fakultas Kedokteran dan Kesehatan",
  ],
};

interface UnitGroup {
  group: string;
  items: string[];
}

const ALL_UNIT_GROUPS: UnitGroup[] = [
  { group: "Direktorat", items: UNIT_KERJA_ITS.direktorat },
  { group: "Fakultas", items: UNIT_KERJA_ITS.fakultas },
];

// Bentuk dekoratif yang sama dengan landing & dashboard
const SHAPES = [
  "M80 90C80 30 20 30 20 100C20 170 90 180 150 120",
  "M220 60L420 260",
  "M520 40C580 10 650 70 720 150",
  "M760 230C820 300 900 300 960 240",
  "M300 330L420 420",
];

// ─────────────────────────────────────────────────────────────────────────────
// SECURITY & VALIDATION HELPERS
// ─────────────────────────────────────────────────────────────────────────────

function sanitize(value: string): string {
  return value
    .replace(/<[^>]*>/g, "")
    .replace(/[<>"`]/g, "")
    .replace(/javascript:/gi, "")
    .replace(/on\w+\s*=/gi, "")
    .trimStart();
}

function sanitizeName(value: string): string {
  return sanitize(value)
    .replace(/[^a-zA-Z\s.,'’\-]/g, "")
    .slice(0, MAX_NAMA);
}

function sanitizeText(value: string): string {
  return sanitize(value).slice(0, MAX_KEPERLUAN);
}

function sanitizeNRP(value: string): string {
  return value.replace(/\D/g, "").slice(0, 18);
}

interface RateLimitData {
  count: number;
  windowStart: number;
}

function checkRateLimit(): { allowed: boolean; remainingMs: number } {
  try {
    const raw = sessionStorage.getItem("rl_booking");
    const now = Date.now();
    const data: RateLimitData = raw ? JSON.parse(raw) : { count: 0, windowStart: now };

    if (now - data.windowStart > RATE_LIMIT_WINDOW) {
      sessionStorage.setItem("rl_booking", JSON.stringify({ count: 1, windowStart: now }));
      return { allowed: true, remainingMs: 0 };
    }

    if (data.count >= RATE_LIMIT_MAX) {
      return { allowed: false, remainingMs: RATE_LIMIT_WINDOW - (now - data.windowStart) };
    }

    sessionStorage.setItem(
      "rl_booking",
      JSON.stringify({ count: data.count + 1, windowStart: data.windowStart })
    );
    return { allowed: true, remainingMs: 0 };
  } catch {
    return { allowed: true, remainingMs: 0 };
  }
}

function formatCountdown(ms: number): string {
  const totalSecs = Math.ceil(ms / 1000);
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  return mins > 0 ? `${mins} menit ${secs} detik` : `${secs} detik`;
}

// "YYYY-MM-DD" -> ms (UTC), null jika tidak valid. Dipakai untuk selisih hari tanpa efek zona waktu.
function dateToUtcMs(value: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const ms = Date.parse(`${value}T00:00:00Z`);
  return Number.isNaN(ms) ? null : ms;
}

// Semua tanggal dibandingkan sebagai teks YYYY-MM-DD (urutan teks = urutan tanggal)
function validateDates(pinjam: string, kembali: string, today: string): string | null {
  if (!pinjam || !kembali) return null;
  const a = dateToUtcMs(pinjam);
  const b = dateToUtcMs(kembali);

  if (a === null || b === null) return "Format tanggal tidak valid.";
  if (pinjam < today) return "Tanggal pinjam tidak boleh di masa lalu.";
  if (kembali < pinjam) return "Tanggal kembali tidak boleh sebelum tanggal pinjam.";
  if ((b - a) / DAY_MS > 30) return "Maksimal durasi peminjaman adalah 30 hari.";
  return null;
}

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState<T>(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

// ─────────────────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────────────────

interface BorrowFormData {
  nama: string;
  nrp: string;
  unit_kerja: string;
  vehicle_id: string;
  tanggal_pinjam: string;
  tanggal_kembali: string;
  keperluan: string;
  [HONEYPOT_FIELD]: string;
}

type ToastType = "success" | "error" | "conflict" | "ratelimit";

interface ToastData {
  id: number;
  type: ToastType;
  message: string;
}

interface FetchedVehicles {
  key: string;
  vehicles: Vehicle[];
  failed: boolean;
}

type FormFieldName = keyof BorrowFormData;
type FieldErrors = Partial<Record<FormFieldName, string>>;
type FieldChange = ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>;

interface ParsedApiError {
  status?: number;
  message?: string;
  fieldErrors?: Record<string, string[]>;
}

// Membaca error dari AxiosError maupun Error biasa (service membungkus error Axios)
function parseApiError(err: unknown): ParsedApiError {
  if (isAxiosError(err)) {
    const data = err.response?.data as
      | { message?: string; errors?: Record<string, string[]> }
      | undefined;
    return { status: err.response?.status, message: data?.message, fieldErrors: data?.errors };
  }
  if (err instanceof Error) {
    const extra = err as Error & { status?: number; errors?: Record<string, string[]> };
    let status = extra.status;
    // Cadangan: service lama hanya meneruskan pesan teks
    if (!status && /dibooking|sudah dipesan|tidak tersedia/i.test(err.message)) status = 409;
    return { status, message: err.message, fieldErrors: extra.errors };
  }
  return {};
}

// ─────────────────────────────────────────────────────────────────────────────
// SHARED STYLES (memakai token tema agar sama dengan dashboard & mode gelap)
// ─────────────────────────────────────────────────────────────────────────────

const fieldBase =
  "w-full rounded-xl border bg-background text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground hover:border-foreground/30 focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground";

const fieldClass = (hasError: boolean) =>
  `${fieldBase} ${hasError ? "border-red-400 focus:border-red-500 focus:ring-red-500/15" : ""}`;

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENTS: FIELD WRAPPER
// ─────────────────────────────────────────────────────────────────────────────

interface FieldProps {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: ReactNode;
  className?: string;
  children: ReactNode;
}

function Field({ label, htmlFor, error, hint, className, children }: FieldProps) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-2 flex items-center text-sm font-bold text-foreground">
        {label} <span className="ml-1 text-red-500">*</span>
        {hint}
      </label>
      {children}
      <AnimatePresence>
        {error && (
          <motion.p
            role="alert"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-red-600 dark:text-red-400"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

function IconInput({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground">
        {icon}
      </span>
      {children}
    </div>
  );
}

function SectionTitle({ icon, title, subtitle }: { icon: ReactNode; title: string; subtitle: string }) {
  return (
    <div className="mb-5 flex items-center gap-3">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        {icon}
      </div>
      <div className="min-w-0">
        <h2 className="text-lg font-bold tracking-tight text-foreground">{title}</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENTS: TOAST
// ─────────────────────────────────────────────────────────────────────────────

const TOAST_CONFIG: Record<ToastType, { box: string; iconBox: string; title: string; icon: ReactNode }> = {
  success: {
    box: "border-emerald-200 bg-emerald-50",
    iconBox: "bg-emerald-100 text-emerald-600",
    title: "Berhasil",
    icon: <CheckCircle2 className="h-5 w-5" aria-hidden="true" />,
  },
  error: {
    box: "border-red-200 bg-red-50",
    iconBox: "bg-red-100 text-red-600",
    title: "Gagal",
    icon: <AlertCircle className="h-5 w-5" aria-hidden="true" />,
  },
  conflict: {
    box: "border-amber-200 bg-amber-50",
    iconBox: "bg-amber-100 text-amber-600",
    title: "Konflik jadwal",
    icon: <AlertTriangle className="h-5 w-5" aria-hidden="true" />,
  },
  ratelimit: {
    box: "border-violet-200 bg-violet-50",
    iconBox: "bg-violet-100 text-violet-600",
    title: "Terlalu cepat",
    icon: <Clock className="h-5 w-5" aria-hidden="true" />,
  },
};

function ToastContainer({
  toasts,
  onRemove,
}: {
  toasts: ToastData[];
  onRemove: (id: number) => void;
}) {
  return (
    <div className="pointer-events-none fixed right-4 top-4 z-[9999] flex w-[calc(100%-2rem)] max-w-[400px] flex-col gap-3 sm:right-6 sm:top-6">
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => {
          const cfg = TOAST_CONFIG[toast.type];
          return (
            <motion.div
              key={toast.id}
              layout
              role="status"
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 40 }}
              transition={{ duration: 0.25 }}
              className={`pointer-events-auto flex items-start gap-3 rounded-2xl border p-4 shadow-lg ${cfg.box}`}
            >
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${cfg.iconBox}`}>
                {cfg.icon}
              </div>
              <div className="min-w-0 flex-1 pt-0.5">
                <p className="text-sm font-bold text-gray-900">{cfg.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-gray-600">{toast.message}</p>
              </div>
              <button
                type="button"
                onClick={() => onRemove(toast.id)}
                aria-label="Tutup notifikasi"
                className="shrink-0 rounded-lg p-1 text-gray-400 transition-colors hover:bg-white/60 hover:text-gray-600"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENTS: LOADING OVERLAY
// ─────────────────────────────────────────────────────────────────────────────

function LoadingOverlay() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/40 backdrop-blur-sm"
      role="alertdialog"
      aria-busy="true"
      aria-label="Mengirim permohonan"
    >
      <div className="flex w-[300px] flex-col items-center gap-4 rounded-2xl border bg-card px-8 py-8 shadow-xl">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
        <div className="text-center">
          <p className="text-base font-bold text-foreground">Mengirim permohonan</p>
          <p className="mt-1 text-xs text-muted-foreground">Mohon tunggu sebentar...</p>
        </div>
      </div>
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENTS: UNIT KERJA SELECT
// ─────────────────────────────────────────────────────────────────────────────

interface UnitKerjaSelectProps {
  id: string;
  value: string;
  onChange: (val: string) => void;
  hasError: boolean;
  disabled?: boolean;
}

function UnitKerjaSelect({ id, value, onChange, hasError, disabled }: UnitKerjaSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  const close = useCallback(() => {
    setOpen(false);
    setSearch("");
  }, []);

  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [close]);

  const filtered = useMemo(
    () =>
      ALL_UNIT_GROUPS.map((g) => ({
        group: g.group,
        items: g.items.filter((item) => item.toLowerCase().includes(search.toLowerCase())),
      })).filter((g) => g.items.length > 0),
    [search]
  );

  return (
    <div ref={ref} className="relative">
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => (open ? close() : setOpen(true))}
        className={`${fieldClass(hasError)} flex items-center justify-between px-4 py-3 text-left ${
          open ? "border-primary ring-4 ring-primary/10" : ""
        } ${value ? "text-foreground" : "text-muted-foreground"}`}
      >
        <span className="truncate pr-3">{value || "Pilih unit kerja / departemen"}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {open && !disabled && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.15 }}
            className="absolute z-50 mt-2 w-full overflow-hidden rounded-xl border bg-card shadow-xl"
          >
            <div className="border-b p-3">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(sanitize(e.target.value))}
                  placeholder="Cari unit kerja..."
                  aria-label="Cari unit kerja"
                  className="w-full rounded-lg border bg-background py-2.5 pl-10 pr-4 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground focus:border-primary focus:ring-4 focus:ring-primary/10"
                  autoFocus
                />
              </div>
            </div>

            <div className="max-h-72 overflow-y-auto py-1" role="listbox">
              {filtered.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">Unit kerja tidak ditemukan.</p>
              ) : (
                filtered.map((group) => (
                  <div key={group.group}>
                    <div className="bg-muted px-4 py-2 text-xs font-bold text-primary">{group.group}</div>
                    {group.items.map((item) => {
                      const selected = value === item;
                      return (
                        <button
                          key={item}
                          type="button"
                          role="option"
                          aria-selected={selected}
                          onClick={() => {
                            onChange(item);
                            close();
                          }}
                          className={`flex w-full items-center gap-3 px-4 py-3 text-left text-sm transition-colors hover:bg-muted ${
                            selected ? "bg-primary/10 font-bold text-primary" : "text-foreground"
                          }`}
                        >
                          <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                            {selected && <Check className="h-4 w-4" aria-hidden="true" />}
                          </span>
                          <span>{item}</span>
                        </button>
                      );
                    })}
                  </div>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTS: INFO CARDS
// ─────────────────────────────────────────────────────────────────────────────

const INFO_CARDS: { title: string; desc: string; icon: ReactNode; iconBox: string }[] = [
  {
    title: "Prioritas akademik",
    desc: "Penelitian dan kegiatan akademik mendapat persetujuan prioritas (maks. 24 jam).",
    icon: <GraduationCap className="h-5 w-5" aria-hidden="true" />,
    iconBox: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300",
  },
  {
    title: "Perlindungan lengkap",
    desc: "Kendaraan dilengkapi asuransi institusi dan layanan bantuan 24 jam.",
    icon: <ShieldCheck className="h-5 w-5" aria-hidden="true" />,
    iconBox: "bg-primary/10 text-primary",
  },
  {
    title: "Aturan penggunaan",
    desc: "Kembalikan kendaraan dalam keadaan bersih dengan minimal ¼ tangki bahan bakar.",
    icon: <Fuel className="h-5 w-5" aria-hidden="true" />,
    iconBox: "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300",
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENTS: STAT CARD (gaya sama dengan dashboard)
// ─────────────────────────────────────────────────────────────────────────────

function StatCard({
  title,
  value,
  description,
  icon: Icon,
}: {
  title: string;
  value: string | number;
  description: string;
  icon: ElementType;
}) {
  return (
    <div
      className="flex min-w-0 flex-col items-start gap-2 rounded-xl border bg-card p-3 sm:flex-row sm:items-center sm:gap-3 sm:p-4"
      title={description}
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Icon className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <p className="text-xl font-extrabold leading-none tabular-nums text-foreground">{value}</p>
        <p className="mt-1 text-xs text-muted-foreground">{title}</p>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────────────────────────────────────

const EMPTY_FORM: BorrowFormData = {
  nama: "",
  nrp: "",
  unit_kerja: "",
  vehicle_id: "",
  tanggal_pinjam: "",
  tanggal_kembali: "",
  keperluan: "",
  [HONEYPOT_FIELD]: "",
};

export default function BorrowForm() {
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [toasts, setToasts] = useState<ToastData[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState<BorrowFormData>(EMPTY_FORM);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [fetched, setFetched] = useState<FetchedVehicles | null>(null);
  // Naik setiap kali daftar kendaraan harus diambil ulang (setelah konflik / submit)
  const [refreshTick, setRefreshTick] = useState(0);

  const toastCounter = useRef(0);
  const toastTimers = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());
  const lastSubmitRef = useRef(0);

  // Tanggal lokal (bukan UTC) agar tidak mundur sehari pada dini hari WIB.
  const todayStr = useMemo(() => new Date().toLocaleDateString("en-CA"), []);

  const removeToast = useCallback((id: number) => {
    const timer = toastTimers.current.get(id);
    if (timer) clearTimeout(timer);
    toastTimers.current.delete(id);
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (type: ToastType, message: string) => {
      const id = ++toastCounter.current;
      setToasts((prev) => [...prev, { id, type, message }]);
      toastTimers.current.set(
        id,
        setTimeout(() => removeToast(id), TOAST_DURATION)
      );
    },
    [removeToast]
  );

  useEffect(() => {
    const timers = toastTimers.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
    };
  }, []);

  const handleChange = useCallback((e: FieldChange) => {
    const { name, value } = e.target;
    let sanitized = value;
    if (name === "nama") sanitized = sanitizeName(value);
    else if (name === "nrp") sanitized = sanitizeNRP(value);
    else if (name === "keperluan") sanitized = sanitizeText(value);

    // Ganti tanggal -> daftar kendaraan berubah, jadi pilihan kendaraan direset
    const isDate = name === "tanggal_pinjam" || name === "tanggal_kembali";

    setFormData((prev) => ({
      ...prev,
      [name]: sanitized,
      ...(isDate ? { vehicle_id: "" } : {}),
    }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[name as FormFieldName];
      if (isDate) {
        delete next.vehicle_id;
        delete next.tanggal_kembali;
      }
      return next;
    });
    setSubmitSuccess(false);
  }, []);

  // ── Kendaraan tersedia: seluruh nilai diturunkan dari rentang tanggal ──────
  const debouncedPinjam = useDebounce(formData.tanggal_pinjam, 400);
  const debouncedKembali = useDebounce(formData.tanggal_kembali, 400);

  const hasRange = !!(formData.tanggal_pinjam && formData.tanggal_kembali);
  const datesError = hasRange
    ? validateDates(formData.tanggal_pinjam, formData.tanggal_kembali, todayStr)
    : null;
  const rangeReady = hasRange && !datesError;
  const settled =
    formData.tanggal_pinjam === debouncedPinjam && formData.tanggal_kembali === debouncedKembali;
  const rangeKey =
    rangeReady && settled ? `${debouncedPinjam}|${debouncedKembali}|${refreshTick}` : null;

  useEffect(() => {
    if (!rangeKey) return;
    let cancelled = false;

    // setState hanya di dalam callback promise, bukan langsung di body effect
    getAvailableVehicles({ tanggal_pinjam: debouncedPinjam, tanggal_kembali: debouncedKembali })
      .then((vehicles) => {
        if (!cancelled) setFetched({ key: rangeKey, vehicles, failed: false });
      })
      .catch(() => {
        if (!cancelled) setFetched({ key: rangeKey, vehicles: [], failed: true });
      });

    return () => {
      cancelled = true;
    };
  }, [rangeKey, debouncedPinjam, debouncedKembali]);

  const fetchedForRange = rangeKey !== null && fetched?.key === rangeKey ? fetched : null;
  const loadingVehicles = rangeReady && fetchedForRange === null;
  const availableVehicles: Vehicle[] = fetchedForRange?.vehicles ?? [];
  const vehicleFieldError =
    errors.vehicle_id ?? (fetchedForRange?.failed ? "Gagal memuat kendaraan tersedia." : undefined);

  // Error tanggal langsung tampil, tanpa menunggu tombol kirim
  const kembaliError = errors.tanggal_kembali ?? datesError ?? undefined;

  const validate = useCallback((): FieldErrors => {
    const e: FieldErrors = {};

    if (!formData.nama.trim()) e.nama = "Nama wajib diisi.";
    else if (!NAMA_REGEX.test(formData.nama.trim())) {
      e.nama = "Nama hanya boleh huruf, spasi, titik, koma, dan tanda hubung.";
    }

    if (!formData.nrp) e.nrp = "NRP / NIP / NPP wajib diisi.";
    else if (!NRP_REGEX.test(formData.nrp)) e.nrp = "NRP / NIP / NPP harus 8–18 digit angka.";

    if (!formData.unit_kerja) e.unit_kerja = "Unit kerja wajib dipilih.";

    if (!formData.tanggal_pinjam) e.tanggal_pinjam = "Tanggal pinjam wajib diisi.";
    if (!formData.tanggal_kembali) e.tanggal_kembali = "Tanggal kembali wajib diisi.";

    if (formData.tanggal_pinjam && formData.tanggal_kembali) {
      const dateError = validateDates(formData.tanggal_pinjam, formData.tanggal_kembali, todayStr);
      if (dateError) e.tanggal_kembali = dateError;
    }

    if (!formData.vehicle_id || isNaN(Number(formData.vehicle_id))) {
      e.vehicle_id = "Pilih kendaraan yang tersedia.";
    }

    if (!formData.keperluan.trim()) e.keperluan = "Keperluan wajib diisi.";
    else if (formData.keperluan.trim().length < 10) e.keperluan = "Keperluan minimal 10 karakter.";

    return e;
  }, [formData, todayStr]);

  const handleSubmit = useCallback(
    async (event?: FormEvent<HTMLFormElement>) => {
      event?.preventDefault();

      if (formData[HONEYPOT_FIELD]) return;
      if (isSubmitting) return;

      const now = Date.now();
      if (now - lastSubmitRef.current < MIN_SUBMIT_INTERVAL) {
        addToast("ratelimit", "Mohon tunggu sebentar sebelum mencoba lagi.");
        return;
      }

      // Validasi dulu: input yang belum valid tidak menghabiskan jatah percobaan
      const newErrors = validate();
      if (Object.keys(newErrors).length > 0) {
        setErrors(newErrors);
        return;
      }

      const { allowed, remainingMs } = checkRateLimit();
      if (!allowed) {
        addToast("ratelimit", `Terlalu banyak percobaan. Coba lagi dalam ${formatCountdown(remainingMs)}.`);
        return;
      }

      setIsSubmitting(true);
      setLoading(true);
      lastSubmitRef.current = now;

      try {
        const payload: BookingPayload = {
          nama: formData.nama.trim(),
          nrp: formData.nrp.trim(),
          unit_kerja: formData.unit_kerja,
          vehicle_id: parseInt(formData.vehicle_id, 10),
          tanggal_pinjam: formData.tanggal_pinjam,
          tanggal_kembali: formData.tanggal_kembali,
          keperluan: formData.keperluan.trim(),
        };

        await submitBooking(payload);
        setSubmitSuccess(true);
        addToast("success", "Permohonan peminjaman berhasil diajukan.");
        setFormData(EMPTY_FORM);
        setErrors({});
        setRefreshTick((t) => t + 1);
      } catch (err: unknown) {
        const { status, message, fieldErrors: raw } = parseApiError(err);

        if (status === 409) {
          addToast("conflict", message ?? "Kendaraan sudah dipesan pada rentang tanggal tersebut.");
          // Daftar kendaraan sudah usang: ambil ulang dan minta pilih lagi
          setFormData((prev) => ({ ...prev, vehicle_id: "" }));
          setRefreshTick((t) => t + 1);
        } else if (status === 422) {
          if (raw && typeof raw === "object") {
            const fieldErrors: FieldErrors = {};
            Object.entries(raw).forEach(([field, messages]) => {
              if (messages?.[0]) fieldErrors[field as FormFieldName] = messages[0];
            });
            setErrors(fieldErrors);
            addToast("error", "Periksa kembali data yang diisi.");
          } else {
            addToast("error", message ?? "Data tidak valid.");
          }
        } else if (status === 429) {
          addToast("ratelimit", message ?? "Terlalu banyak permintaan. Coba lagi nanti.");
        } else {
          addToast("error", message ?? "Gagal mengajukan peminjaman. Silakan coba lagi.");
        }
      } finally {
        setLoading(false);
        setIsSubmitting(false);
      }
    },
    [formData, isSubmitting, validate, addToast]
  );

  const handleReset = useCallback(() => {
    setFormData(EMPTY_FORM);
    setErrors({});
    setSubmitSuccess(false);
  }, []);

  const busy = loading || isSubmitting;
  const vehiclePlaceholder = loadingVehicles
    ? "Memuat data kendaraan..."
    : !hasRange
    ? "Pilih tanggal terlebih dahulu"
    : datesError
    ? "Perbaiki tanggal terlebih dahulu"
    : availableVehicles.length === 0
    ? "Tidak ada kendaraan tersedia"
    : "Pilih kendaraan";

  const steps = [
    {
      id: "sec-pemohon",
      label: "Informasi Pemohon",
      icon: User,
      done: !!(formData.nama.trim() && formData.nrp && formData.unit_kerja),
    },
    {
      id: "sec-detail",
      label: "Tanggal & Kendaraan",
      icon: Calendar,
      done: !!(formData.tanggal_pinjam && formData.tanggal_kembali && formData.vehicle_id),
    },
    {
      id: "sec-keperluan",
      label: "Keperluan",
      icon: FileText,
      done: formData.keperluan.trim().length >= 10,
    },
  ];
  const doneCount = steps.filter((st) => st.done).length;

  const durationDays = (() => {
    if (!rangeReady) return null;
    const a = dateToUtcMs(formData.tanggal_pinjam);
    const b = dateToUtcMs(formData.tanggal_kembali);
    return a !== null && b !== null ? Math.round((b - a) / DAY_MS) + 1 : null;
  })();

  return (
    <>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <AnimatePresence>{loading && <LoadingOverlay />}</AnimatePresence>

      <div className="w-full min-w-0 space-y-5 sm:space-y-6">
        {/* HEADER */}
        <section className="relative overflow-hidden rounded-2xl border bg-card px-5 py-6 sm:p-8">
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

          <div className="relative z-10 max-w-3xl">
            <h2 className="mb-3 text-2xl font-extrabold leading-tight tracking-tight text-foreground md:text-4xl">
              Formulir <span className="text-primary">Peminjaman Kendaraan Dinas</span>
            </h2>
            <p className="max-w-2xl text-base leading-7 text-muted-foreground">
              Pilih tanggal terlebih dahulu untuk melihat kendaraan yang tersedia, lalu lengkapi data
              pemohon dan keperluan. Kolom bertanda * wajib diisi.
            </p>
          </div>
        </section>

        {/* STATISTICS */}
        <section aria-label="Ringkasan form" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <StatCard
            title="Kendaraan tersedia"
            value={loadingVehicles ? "…" : rangeReady ? availableVehicles.length : "—"}
            description="Pada rentang tanggal terpilih"
            icon={Car}
          />
          <StatCard
            title="Durasi peminjaman"
            value={durationDays ? `${durationDays} hari` : "—"}
            description="Maksimal 30 hari"
            icon={Calendar}
          />
          <StatCard
            title="Kelengkapan form"
            value={`${doneCount}/${steps.length}`}
            description="Bagian yang sudah terisi"
            icon={ClipboardList}
          />
          <StatCard
            title="Estimasi persetujuan"
            value="≤ 24 jam"
            description="Untuk kegiatan akademik"
            icon={Clock}
          />
        </section>

        {/* MAIN CONTENT */}
        <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
          {/* LANGKAH PENGISIAN */}
          <aside className="shrink-0 xl:w-64">
            <div className="rounded-2xl border bg-card p-4 xl:sticky xl:top-6">
              <h2 className="mb-3 px-2 text-base font-bold text-foreground">Langkah pengisian</h2>

              <nav className="grid grid-cols-1 gap-1 sm:grid-cols-3 xl:grid-cols-1" aria-label="Langkah pengisian">
                {steps.map((step) => {
                  const Icon = step.icon;
                  return (
                    <a
                      key={step.id}
                      href={`#${step.id}`}
                      className={`flex items-center gap-3 rounded-xl border px-3 py-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        step.done
                          ? "border-primary/20 bg-primary/10 text-primary"
                          : "border-transparent text-muted-foreground hover:bg-muted"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className={`flex-1 text-xs leading-relaxed ${step.done ? "font-bold" : "font-medium"}`}>
                        {step.label}
                      </span>
                      {step.done && <Check className="h-4 w-4 text-emerald-500" aria-label="Selesai" />}
                    </a>
                  );
                })}
              </nav>

              <div className="mt-5 hidden border-t pt-5 xl:block">
                <div className="rounded-xl bg-primary/10 p-3">
                  <p className="text-2xl font-extrabold tabular-nums text-primary">
                    {doneCount}/{steps.length}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">Bagian form sudah terisi</p>
                </div>

                <div className="mt-4 space-y-3">
                  {steps.map((step) => (
                    <div key={step.id} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${step.done ? "bg-emerald-500" : "bg-muted-foreground/30"}`} />
                        <span className="text-xs text-muted-foreground">{step.label}</span>
                      </div>
                      <span className="text-xs font-bold text-foreground">{step.done ? "Ya" : "Belum"}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </aside>

          {/* FORM */}
          <div className="min-w-0 flex-1">
            <div className="overflow-hidden rounded-2xl border bg-card">
              <form onSubmit={handleSubmit} noValidate className="relative">
                {/* PEMOHON */}
                <div id="sec-pemohon" className="scroll-mt-6 p-5 sm:p-6">
                  <SectionTitle
                    icon={<User className="h-5 w-5" aria-hidden="true" />}
                    title="Informasi Pemohon"
                    subtitle="Data harus sesuai dengan identitas resmi."
                  />

                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <Field label="Nama lengkap" htmlFor="nama" error={errors.nama}>
                      <IconInput icon={<User className="h-4 w-4" aria-hidden="true" />}>
                        <input
                          id="nama"
                          name="nama"
                          value={formData.nama}
                          onChange={handleChange}
                          disabled={busy}
                          maxLength={MAX_NAMA}
                          autoComplete="name"
                          placeholder="Dr. Eng. Heru Santoso, M.T."
                          className={`${fieldClass(!!errors.nama)} py-3 pl-11 pr-4`}
                        />
                      </IconInput>
                    </Field>

                    <Field label="NRP / NIP / NPP" htmlFor="nrp" error={errors.nrp}>
                      <IconInput icon={<Hash className="h-4 w-4" aria-hidden="true" />}>
                        <input
                          id="nrp"
                          name="nrp"
                          value={formData.nrp}
                          onChange={handleChange}
                          disabled={busy}
                          inputMode="numeric"
                          maxLength={18}
                          autoComplete="off"
                          placeholder="198503202010121001"
                          className={`${fieldClass(!!errors.nrp)} py-3 pl-11 pr-4`}
                        />
                      </IconInput>
                    </Field>

                    <Field
                      label="Unit kerja / departemen"
                      htmlFor="unit_kerja"
                      error={errors.unit_kerja}
                      className="md:col-span-2"
                    >
                      <UnitKerjaSelect
                        id="unit_kerja"
                        value={formData.unit_kerja}
                        hasError={!!errors.unit_kerja}
                        disabled={busy}
                        onChange={(val) => {
                          setFormData((prev) => ({ ...prev, unit_kerja: val }));
                          setErrors((prev) => {
                            const next = { ...prev };
                            delete next.unit_kerja;
                            return next;
                          });
                        }}
                      />
                    </Field>
                  </div>
                </div>

                <div className="border-t" />

                {/* TANGGAL & KENDARAAN */}
                <div id="sec-detail" className="scroll-mt-6 p-5 sm:p-6">
                  <SectionTitle
                    icon={<Calendar className="h-5 w-5" aria-hidden="true" />}
                    title="Tanggal & Kendaraan"
                    subtitle="Pilih tanggal untuk melihat kendaraan yang tersedia."
                  />

                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <Field label="Tanggal pinjam" htmlFor="tanggal_pinjam" error={errors.tanggal_pinjam}>
                      <input
                        id="tanggal_pinjam"
                        type="date"
                        name="tanggal_pinjam"
                        value={formData.tanggal_pinjam}
                        onChange={handleChange}
                        disabled={busy}
                        min={todayStr}
                        className={`${fieldClass(!!errors.tanggal_pinjam)} px-4 py-3`}
                      />
                    </Field>

                    <Field label="Tanggal kembali" htmlFor="tanggal_kembali" error={kembaliError}>
                      <input
                        id="tanggal_kembali"
                        type="date"
                        name="tanggal_kembali"
                        value={formData.tanggal_kembali}
                        onChange={handleChange}
                        disabled={busy}
                        min={formData.tanggal_pinjam || todayStr}
                        className={`${fieldClass(!!kembaliError)} px-4 py-3`}
                      />
                    </Field>

                    <Field
                      label="Kendaraan"
                      htmlFor="vehicle_id"
                      error={vehicleFieldError}
                      className="md:col-span-2"
                      hint={
                        loadingVehicles && (
                          <span className="ml-2 inline-flex items-center gap-1.5 text-xs font-normal text-muted-foreground">
                            <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-primary" />
                            Memuat...
                          </span>
                        )
                      }
                    >
                      <div className="relative">
                        <select
                          id="vehicle_id"
                          name="vehicle_id"
                          value={formData.vehicle_id}
                          onChange={handleChange}
                          disabled={loadingVehicles || busy}
                          className={`${fieldClass(!!vehicleFieldError)} appearance-none py-3 pl-4 pr-11`}
                        >
                          <option value="">{vehiclePlaceholder}</option>
                          {availableVehicles.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.nama_kendaraan} — {v.nomor_polisi}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          className={`pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 ${
                            availableVehicles.length > 0 ? "text-primary" : "text-muted-foreground"
                          }`}
                          aria-hidden="true"
                        />
                      </div>
                      {availableVehicles.length > 0 && (
                        <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-primary">
                          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                          {availableVehicles.length} kendaraan tersedia
                        </p>
                      )}
                    </Field>
                  </div>
                </div>

                <div className="border-t" />

                {/* KEPERLUAN */}
                <div id="sec-keperluan" className="scroll-mt-6 p-5 sm:p-6">
                  <SectionTitle
                    icon={<FileText className="h-5 w-5" aria-hidden="true" />}
                    title="Keperluan"
                    subtitle="Jelaskan tujuan peminjaman secara singkat dan jelas."
                  />

                  <Field label="Keperluan peminjaman" htmlFor="keperluan" error={errors.keperluan}>
                    <textarea
                      id="keperluan"
                      name="keperluan"
                      value={formData.keperluan}
                      onChange={handleChange}
                      disabled={busy}
                      rows={5}
                      maxLength={MAX_KEPERLUAN}
                      placeholder="Jelaskan keperluan peminjaman secara singkat dan jelas..."
                      className={`${fieldClass(!!errors.keperluan)} min-h-[120px] resize-y px-4 py-3`}
                    />
                    <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                      <span>Minimal 10 karakter.</span>
                      <span
                        className={`tabular-nums ${
                          formData.keperluan.length > MAX_KEPERLUAN * 0.8 ? "text-amber-500" : ""
                        }`}
                      >
                        {formData.keperluan.length}/{MAX_KEPERLUAN}
                      </span>
                    </div>
                  </Field>

                  {/* Honeypot: tersembunyi dari pengguna, terlihat oleh bot */}
                  <div aria-hidden="true" className="absolute -left-[9999px] top-0 h-0 w-0 overflow-hidden">
                    <label htmlFor={HONEYPOT_FIELD}>Website</label>
                    <input
                      id={HONEYPOT_FIELD}
                      name={HONEYPOT_FIELD}
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={formData[HONEYPOT_FIELD]}
                      onChange={handleChange}
                    />
                  </div>

                  <AnimatePresence>
                    {submitSuccess && (
                      <motion.div
                        role="status"
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        className="mt-6 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>
                          Permohonan berhasil diajukan. Pantau statusnya di menu{" "}
                          <Link href="/status" className="font-bold underline">
                            Status
                          </Link>{" "}
                          dengan memasukkan NRP Anda.
                        </span>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                    <button
                      type="submit"
                      disabled={busy}
                      className="inline-flex items-center justify-center gap-3 rounded-2xl bg-primary px-5 py-4 text-sm font-bold text-primary-foreground transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70 sm:px-10"
                    >
                      <Send className="h-4 w-4" aria-hidden="true" />
                      {busy ? "Mengirim permohonan..." : "Ajukan peminjaman"}
                      {!busy && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                    </button>

                    <button
                      type="button"
                      onClick={handleReset}
                      disabled={busy}
                      className="rounded-2xl border bg-card px-8 py-4 text-sm font-bold text-foreground transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      Reset form
                    </button>
                  </div>
                </div>
              </form>
            </div>

            <p className="mt-3 px-1 text-xs text-muted-foreground">
              Permohonan diproses oleh admin pada jam operasional.
            </p>
          </div>
        </div>

        {/* BOTTOM INFORMATION */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border bg-card p-5 sm:p-6">
            <div className="mb-4">
              <h2 className="text-lg font-bold tracking-tight text-foreground">Ketentuan peminjaman</h2>
              <p className="text-xs text-muted-foreground">Harap dibaca sebelum mengajukan</p>
            </div>

            <ul className="space-y-4">
              {INFO_CARDS.map((card) => (
                <li key={card.title} className="flex items-start gap-3">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${card.iconBox}`}>
                    {card.icon}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-foreground">{card.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{card.desc}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col justify-between gap-5 rounded-2xl bg-primary p-5 text-primary-foreground sm:p-6">
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15">
                <LifeBuoy className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-bold md:text-lg">Butuh bantuan?</h2>
                <p className="mt-1 text-sm opacity-80">
                  Hubungi admin Biro Manajemen Aset jika ada kendala saat mengisi formulir atau jadwal
                  kendaraan tidak tersedia.
                </p>
              </div>
            </div>

            <Link
              href="/kontak"
              className="group inline-flex w-fit items-center gap-2 rounded-2xl bg-white px-8 py-3 text-sm font-bold text-primary transition hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
            >
              Hubungi admin
              <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}