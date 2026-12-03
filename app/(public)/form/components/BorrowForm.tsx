"use client";

import {
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
} from "react";
import type { ChangeEvent, ElementType, FormEvent, ReactNode } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { isAxiosError } from "axios";
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  Car,
  Check,
  CheckCircle2,
  ClipboardList,
  ChevronDown,
  ChevronRight,
  Clock,
  FileText,
  Fuel,
  GraduationCap,
  Hash,
  MessageCircle,
  Search,
  Send,
  Shield,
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

// ─────────────────────────────────────────────────────────────────────────────
// SECURITY HELPERS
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
    const data: RateLimitData = raw
      ? JSON.parse(raw)
      : { count: 0, windowStart: now };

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

function validateDates(pinjam: string, kembali: string): string | null {
  if (!pinjam || !kembali) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dPinjam = new Date(pinjam);
  const dKembali = new Date(kembali);

  if (isNaN(dPinjam.getTime()) || isNaN(dKembali.getTime())) {
    return "Format tanggal tidak valid.";
  }
  if (dPinjam < today) return "Tanggal pinjam tidak boleh di masa lalu.";
  if (dKembali < dPinjam) return "Tanggal kembali tidak boleh sebelum tanggal pinjam.";
  if ((dKembali.getTime() - dPinjam.getTime()) / 86_400_000 > 30) {
    return "Maksimal durasi peminjaman adalah 30 hari.";
  }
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

type FormFieldName = keyof BorrowFormData;
type FieldErrors = Partial<Record<FormFieldName, string>>;
type FieldChange = ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>;

// ─────────────────────────────────────────────────────────────────────────────
// ANIMATION (sama dengan halaman kontak)
// ─────────────────────────────────────────────────────────────────────────────

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

// ─────────────────────────────────────────────────────────────────────────────
// SHARED STYLES
// ─────────────────────────────────────────────────────────────────────────────

const fieldBase =
  "w-full rounded-xl border bg-white text-sm text-gray-800 outline-none transition-all placeholder:text-gray-400 hover:border-gray-300 focus:border-[#013C9E] focus:ring-4 focus:ring-[#013C9E]/10 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-400";

const fieldClass = (hasError: boolean) =>
  `${fieldBase} ${hasError ? "border-red-300 focus:border-red-400 focus:ring-red-100" : "border-gray-200"}`;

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
      <label htmlFor={htmlFor} className="mb-2 flex items-center text-sm font-semibold text-gray-700">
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
            className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-red-600"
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
      <span className="pointer-events-none absolute left-4 top-1/2 -trangray-y-1/2 text-gray-400">
        {icon}
      </span>
      {children}
    </div>
  );
}

function SectionTitle({ icon, title, subtitle }: { icon: ReactNode; title: string; subtitle: string }) {
  return (
    <div className="mb-5 flex items-center gap-3">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#013C9E]/10 text-[#013C9E]">
        {icon}
      </div>
      <div className="min-w-0">
        <h3 className="text-base font-extrabold text-gray-900">{title}</h3>
        <p className="mt-0.5 text-xs text-gray-500">{subtitle}</p>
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
                <p className="text-sm font-extrabold text-gray-900">{cfg.title}</p>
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
      className="fixed inset-0 z-[9998] flex items-center justify-center bg-gray-900/40 backdrop-blur-sm"
      role="alertdialog"
      aria-busy="true"
      aria-label="Mengirim permohonan"
    >
      <div className="flex w-[300px] flex-col items-center gap-4 rounded-2xl border border-gray-200 bg-white px-8 py-8 shadow-xl">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-[#013C9E]/20 border-t-[#013C9E]" />
        <div className="text-center">
          <p className="text-base font-extrabold text-gray-900">Mengirim permohonan</p>
          <p className="mt-1 text-xs text-gray-500">Mohon tunggu sebentar...</p>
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
          open ? "border-[#013C9E] ring-4 ring-[#013C9E]/10" : ""
        } ${value ? "text-gray-800" : "text-gray-400"}`}
      >
        <span className="truncate pr-3">{value || "Pilih unit kerja / departemen"}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-gray-400 transition-transform ${open ? "rotate-180" : ""}`}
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
            className="absolute z-50 mt-2 w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl"
          >
            <div className="border-b border-gray-100 p-3">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -trangray-y-1/2 text-gray-400"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(sanitize(e.target.value))}
                  placeholder="Cari unit kerja..."
                  aria-label="Cari unit kerja"
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-4 text-sm outline-none transition-all focus:border-[#013C9E] focus:ring-4 focus:ring-[#013C9E]/10"
                  autoFocus
                />
              </div>
            </div>

            <div className="max-h-72 overflow-y-auto py-1" role="listbox">
              {filtered.length === 0 ? (
                <p className="py-10 text-center text-sm text-gray-400">Unit kerja tidak ditemukan.</p>
              ) : (
                filtered.map((group) => (
                  <div key={group.group}>
                    <div className="bg-gray-50 px-4 py-2 text-xs font-bold text-[#013C9E]">
                      {group.group}
                    </div>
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
                          className={`flex w-full items-center gap-3 px-4 py-3 text-left text-sm transition-colors hover:bg-gray-50 ${
                            selected ? "bg-[#013C9E]/5 font-semibold text-[#013C9E]" : "text-gray-700"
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
    iconBox: "bg-emerald-50 text-emerald-600",
  },
  {
    title: "Perlindungan lengkap",
    desc: "Kendaraan dilengkapi asuransi institusi dan layanan bantuan 24 jam.",
    icon: <ShieldCheck className="h-5 w-5" aria-hidden="true" />,
    iconBox: "bg-[#013C9E]/10 text-[#013C9E]",
  },
  {
    title: "Aturan penggunaan",
    desc: "Kembalikan kendaraan dalam keadaan bersih dengan minimal ¼ tangki bahan bakar.",
    icon: <Fuel className="h-5 w-5" aria-hidden="true" />,
    iconBox: "bg-amber-50 text-amber-600",
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENTS: STAT CARD (pola sama dengan halaman SOP)
// ─────────────────────────────────────────────────────────────────────────────

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  color = "blue",
}: {
  title: string;
  value: string | number;
  description: string;
  icon: ElementType;
  color?: "blue" | "green" | "amber";
}) {
  const styles = {
    blue: "bg-blue-50 text-blue-700",
    green: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-gray-500">{title}</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-gray-900">{value}</p>
          <p className="mt-1 text-xs text-gray-400">{description}</p>
        </div>
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${styles[color]}`}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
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
  const [loadingVehicles, setLoadingVehicles] = useState(false);
  const [availableVehicles, setAvailableVehicles] = useState<Vehicle[]>([]);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [toasts, setToasts] = useState<ToastData[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState<BorrowFormData>(EMPTY_FORM);
  const [submitSuccess, setSubmitSuccess] = useState(false);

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

    setFormData((prev) => ({ ...prev, [name]: sanitized }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[name as FormFieldName];
      return next;
    });
    setSubmitSuccess(false);
  }, []);

  const debouncedPinjam = useDebounce(formData.tanggal_pinjam, 400);
  const debouncedKembali = useDebounce(formData.tanggal_kembali, 400);

  useEffect(() => {
    let cancelled = false;
    const fetchVehicles = async () => {
      if (!debouncedPinjam || !debouncedKembali) {
        if (!cancelled) setAvailableVehicles([]);
        return;
      }
      if (validateDates(debouncedPinjam, debouncedKembali)) {
        if (!cancelled) setAvailableVehicles([]);
        return;
      }
      setLoadingVehicles(true);
      try {
        const vehicles = await getAvailableVehicles({
          tanggal_pinjam: debouncedPinjam,
          tanggal_kembali: debouncedKembali,
        });
        if (!cancelled) setAvailableVehicles(vehicles);
      } catch {
        if (!cancelled) {
          setAvailableVehicles([]);
          setErrors((prev) => ({ ...prev, vehicle_id: "Gagal memuat kendaraan tersedia." }));
        }
      } finally {
        if (!cancelled) setLoadingVehicles(false);
      }
    };
    fetchVehicles();
    return () => {
      cancelled = true;
    };
  }, [debouncedPinjam, debouncedKembali]);

  const validate = useCallback((): FieldErrors => {
    const e: FieldErrors = {};

    if (!formData.nama.trim()) e.nama = "Nama wajib diisi.";
    else if (!NAMA_REGEX.test(formData.nama.trim())) {
      e.nama = "Nama hanya boleh huruf, spasi, titik, koma, dan tanda hubung.";
    }

    if (!formData.nrp) e.nrp = "NRP / NIP wajib diisi.";
    else if (!NRP_REGEX.test(formData.nrp)) e.nrp = "NRP / NIP harus 8–18 digit angka.";

    if (!formData.unit_kerja) e.unit_kerja = "Unit kerja wajib dipilih.";

    if (!formData.tanggal_pinjam) e.tanggal_pinjam = "Tanggal pinjam wajib diisi.";
    if (!formData.tanggal_kembali) e.tanggal_kembali = "Tanggal kembali wajib diisi.";

    if (formData.tanggal_pinjam && formData.tanggal_kembali) {
      const dateError = validateDates(formData.tanggal_pinjam, formData.tanggal_kembali);
      if (dateError) e.tanggal_kembali = dateError;
    }

    if (!formData.vehicle_id || isNaN(Number(formData.vehicle_id))) {
      e.vehicle_id = "Pilih kendaraan yang tersedia.";
    }

    if (!formData.keperluan.trim()) e.keperluan = "Keperluan wajib diisi.";
    else if (formData.keperluan.trim().length < 10) e.keperluan = "Keperluan minimal 10 karakter.";

    return e;
  }, [formData]);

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

      const { allowed, remainingMs } = checkRateLimit();
      if (!allowed) {
        addToast("ratelimit", `Terlalu banyak percobaan. Coba lagi dalam ${formatCountdown(remainingMs)}.`);
        return;
      }

      const newErrors = validate();
      if (Object.keys(newErrors).length > 0) {
        setErrors(newErrors);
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
        setAvailableVehicles([]);
        setErrors({});
      } catch (err: unknown) {
        if (isAxiosError(err)) {
          const status = err.response?.status;
          const data = err.response?.data as Record<string, unknown> | undefined;

          if (status === 409) {
            addToast("conflict", (data?.message as string) ?? "Kendaraan sudah dipesan pada rentang tanggal tersebut.");
          } else if (status === 422) {
            const fieldErrorsRaw = data?.errors as Record<string, string[]> | undefined;
            if (fieldErrorsRaw && typeof fieldErrorsRaw === "object") {
              const fieldErrors: FieldErrors = {};
              Object.entries(fieldErrorsRaw).forEach(([field, messages]) => {
                if (messages?.[0]) fieldErrors[field as FormFieldName] = messages[0];
              });
              setErrors(fieldErrors);
              addToast("error", "Periksa kembali data yang diisi.");
            } else {
              addToast("error", (data?.message as string) ?? "Data tidak valid.");
            }
          } else if (status === 429) {
            addToast("ratelimit", "Terlalu banyak permintaan. Coba lagi nanti.");
          } else {
            addToast("error", (data?.message as string) ?? "Gagal mengajukan peminjaman.");
          }
        } else {
          addToast("error", "Terjadi kesalahan. Silakan coba lagi.");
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
    setAvailableVehicles([]);
    setSubmitSuccess(false);
  }, []);

  const busy = loading || isSubmitting;
  const vehiclePlaceholder = loadingVehicles
    ? "Memuat data kendaraan..."
    : !formData.tanggal_pinjam || !formData.tanggal_kembali
    ? "Pilih tanggal terlebih dahulu"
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

  const hasRange = !!(formData.tanggal_pinjam && formData.tanggal_kembali);
  const durationDays =
    hasRange && !validateDates(formData.tanggal_pinjam, formData.tanggal_kembali)
      ? Math.round(
          (new Date(formData.tanggal_kembali).getTime() - new Date(formData.tanggal_pinjam).getTime()) /
            86_400_000
        ) + 1
      : null;

  return (
    <>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <AnimatePresence>{loading && <LoadingOverlay />}</AnimatePresence>

      <div className="min-h-screen bg-[#F5F7FB] px-2 py-4 font-sans sm:px-3 sm:py-5 lg:px-4 lg:py-6">
        <div className="mx-auto w-full max-w-[1600px]">
          {/* ================================================== */}
          {/* HEADER */}
          {/* ================================================== */}
          <motion.div
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            className="relative mb-7 overflow-hidden rounded-2xl shadow-lg"
            style={{
              background: "linear-gradient(120deg, #002B70 0%, #013C9E 55%, #1766C5 100%)",
            }}
          >
            <div className="absolute -right-16 -top-24 h-80 w-80 rounded-full bg-white/[0.05]" />
            <div className="absolute -bottom-24 right-44 h-64 w-64 rounded-full bg-white/[0.05]" />
            <div className="absolute bottom-0 right-0 h-1 w-full bg-[#FFBD07]" />

            <div className="relative z-10 px-5 py-8 sm:px-7 sm:py-9">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="max-w-2xl">
                  <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-blue-100">
                    <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                    ITS FLEET MANAGEMENT SYSTEM
                  </div>

                  <h1 className="text-2xl font-bold leading-tight text-white sm:text-3xl">
                    Peminjaman Kendaraan Dinas
                  </h1>

                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-blue-100/80">
                    Ajukan peminjaman kendaraan dinas ITS. Pilih tanggal terlebih dahulu untuk melihat
                    kendaraan yang tersedia, lalu lengkapi data pemohon dan keperluan.
                  </p>
                </div>

                <div className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-semibold text-white">
                  <CheckCircle2 className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                  Form Peminjaman
                </div>
              </div>
            </div>
          </motion.div>

          {/* ================================================== */}
          {/* STATISTICS */}
          {/* ================================================== */}
          <motion.div
            initial="hidden"
            animate="visible"
            variants={{
              hidden: { opacity: 0 },
              visible: { opacity: 1, transition: { staggerChildren: 0.07 } },
            }}
            className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <motion.div variants={fadeUp}>
              <StatCard
                title="Kendaraan Tersedia"
                value={loadingVehicles ? "…" : hasRange ? availableVehicles.length : "—"}
                description="Pada rentang tanggal terpilih"
                icon={Car}
                color="blue"
              />
            </motion.div>
            <motion.div variants={fadeUp}>
              <StatCard
                title="Durasi Peminjaman"
                value={durationDays ? `${durationDays} hari` : "—"}
                description="Maksimal 30 hari"
                icon={Calendar}
                color="green"
              />
            </motion.div>
            <motion.div variants={fadeUp}>
              <StatCard
                title="Kelengkapan Form"
                value={`${doneCount}/${steps.length}`}
                description="Bagian yang sudah terisi"
                icon={ClipboardList}
                color="amber"
              />
            </motion.div>
            <motion.div variants={fadeUp}>
              <StatCard
                title="Estimasi Persetujuan"
                value="≤ 24 jam"
                description="Untuk kegiatan akademik"
                icon={Clock}
                color="blue"
              />
            </motion.div>
          </motion.div>

          {/* ================================================== */}
          {/* MAIN CONTENT */}
          {/* ================================================== */}
          <div className="flex flex-col gap-6 lg:flex-row">
            {/* SIDEBAR */}
            <motion.aside
              initial={{ opacity: 0, x: -15 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4 }}
              className="shrink-0 lg:w-64"
            >
              <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm lg:sticky lg:top-6">
                <div className="mb-3 px-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                    Navigasi Form
                  </p>
                  <h2 className="mt-1 text-base font-bold text-gray-900">Langkah pengisian</h2>
                </div>

                <nav className="space-y-1" aria-label="Langkah pengisian">
                  {steps.map((step) => {
                    const Icon = step.icon;
                    return (
                      <a
                        key={step.id}
                        href={`#${step.id}`}
                        className={`flex items-center gap-3 rounded-xl border px-3 py-3 text-left transition ${
                          step.done
                            ? "border-blue-100 bg-blue-50 text-[#013C9E]"
                            : "border-transparent text-gray-600 hover:bg-gray-50"
                        }`}
                      >
                        <Icon
                          className={`h-4 w-4 shrink-0 ${step.done ? "text-[#013C9E]" : "text-gray-400"}`}
                          aria-hidden="true"
                        />
                        <span className={`flex-1 text-xs leading-relaxed ${step.done ? "font-bold" : "font-medium"}`}>
                          {step.label}
                        </span>
                        {step.done && <Check className="h-4 w-4 text-emerald-500" aria-label="Selesai" />}
                      </a>
                    );
                  })}
                </nav>

                <div className="mt-5 border-t border-gray-100 pt-5">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-xs font-bold text-gray-600">Ringkasan Pengajuan</p>
                    <ClipboardList className="h-4 w-4 text-blue-600" aria-hidden="true" />
                  </div>

                  <div className="rounded-xl bg-blue-50 p-3">
                    <p className="text-2xl font-bold tabular-nums text-[#013C9E]">
                      {doneCount}/{steps.length}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">Bagian form sudah terisi</p>
                  </div>

                  <div className="mt-4 space-y-3">
                    {steps.map((step) => (
                      <div key={step.id} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span
                            className={`h-2 w-2 rounded-full ${step.done ? "bg-emerald-500" : "bg-gray-300"}`}
                          />
                          <span className="text-xs text-gray-500">{step.label}</span>
                        </div>
                        <span className="text-xs font-bold text-gray-800">{step.done ? "Ya" : "Belum"}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.aside>

            {/* FORM AREA */}
            <motion.main
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 }}
              className="min-w-0 flex-1"
            >
              <div className="mb-5">
                <p className="text-xs font-bold uppercase tracking-wider text-blue-600">Layanan Peminjaman</p>
                <h2 className="mt-1 text-xl font-bold text-gray-900">Formulir Peminjaman</h2>
                <p className="mt-1 text-xs text-gray-400">
                  Lengkapi data pemohon dan detail peminjaman. Kolom bertanda * wajib diisi.
                </p>
              </div>

              <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                <form onSubmit={handleSubmit} noValidate className="relative">
                  {/* PEMOHON */}
                  <div id="sec-pemohon" className="scroll-mt-6 p-4 sm:p-6">
                    <SectionTitle
                      icon={<User className="h-5 w-5" aria-hidden="true" />}
                      title="Informasi Pemohon"
                      subtitle="Data harus sesuai dengan identitas resmi."
                    />

                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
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

                      <Field label="NRP / NIP" htmlFor="nrp" error={errors.nrp}>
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
                        className="sm:col-span-2"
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

                  <div className="h-px bg-gradient-to-r from-transparent via-gray-200 to-transparent" />

                  {/* TANGGAL & KENDARAAN */}
                  <div id="sec-detail" className="scroll-mt-6 p-4 sm:p-6">
                    <SectionTitle
                      icon={<Calendar className="h-5 w-5" aria-hidden="true" />}
                      title="Tanggal & Kendaraan"
                      subtitle="Pilih tanggal untuk melihat kendaraan yang tersedia."
                    />

                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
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

                      <Field label="Tanggal kembali" htmlFor="tanggal_kembali" error={errors.tanggal_kembali}>
                        <input
                          id="tanggal_kembali"
                          type="date"
                          name="tanggal_kembali"
                          value={formData.tanggal_kembali}
                          onChange={handleChange}
                          disabled={busy}
                          min={formData.tanggal_pinjam || todayStr}
                          className={`${fieldClass(!!errors.tanggal_kembali)} px-4 py-3`}
                        />
                      </Field>

                      <Field
                        label="Kendaraan"
                        htmlFor="vehicle_id"
                        error={errors.vehicle_id}
                        className="sm:col-span-2"
                        hint={
                          loadingVehicles && (
                            <span className="ml-2 inline-flex items-center gap-1.5 text-xs font-normal text-gray-400">
                              <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-gray-300 border-t-[#013C9E]" />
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
                            className={`${fieldClass(!!errors.vehicle_id)} appearance-none py-3 pl-4 pr-11`}
                          >
                            <option value="">{vehiclePlaceholder}</option>
                            {availableVehicles.map((v) => (
                              <option key={v.id} value={v.id}>
                                {v.nama_kendaraan} — {v.nomor_polisi}
                              </option>
                            ))}
                          </select>
                          <ChevronDown
                            className={`pointer-events-none absolute right-4 top-1/2 h-4 w-4 -trangray-y-1/2 ${
                              availableVehicles.length > 0 ? "text-[#013C9E]" : "text-gray-400"
                            }`}
                            aria-hidden="true"
                          />
                        </div>
                        {availableVehicles.length > 0 && (
                          <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-[#013C9E]">
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#013C9E]" />
                            {availableVehicles.length} kendaraan tersedia
                          </p>
                        )}
                      </Field>
                    </div>
                  </div>

                  <div className="h-px bg-gradient-to-r from-transparent via-gray-200 to-transparent" />

                  {/* KEPERLUAN */}
                  <div id="sec-keperluan" className="scroll-mt-6 p-4 sm:p-6">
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
                      <div className="mt-2 flex items-center justify-between text-xs text-gray-400">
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
                          className="mt-6 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
                        >
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>
                            Permohonan berhasil diajukan. Silakan cek status peminjaman Anda di dashboard.
                          </span>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                      <button
                        type="button"
                        onClick={handleReset}
                        disabled={busy}
                        className="flex-1 rounded-xl border border-gray-200 bg-white px-6 py-3.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none sm:px-8"
                      >
                        Reset form
                      </button>

                      <button
                        type="submit"
                        disabled={busy}
                        className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#013C9E] px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-900/15 transition hover:bg-[#002B70] disabled:cursor-not-allowed disabled:opacity-70"
                      >
                        <Send className="h-4 w-4" aria-hidden="true" />
                        {busy ? "Mengirim permohonan..." : "Ajukan peminjaman"}
                      </button>
                    </div>
                  </div>
                </form>
              </div>

              <div className="mt-3 flex flex-col justify-between gap-2 px-1 sm:flex-row sm:items-center">
                <p className="text-xs text-gray-400">
                  Permohonan diproses oleh admin pada jam operasional.
                </p>
                <p className="text-xs text-gray-400">ITS Fleet Management System</p>
              </div>
            </motion.main>
          </div>

          {/* ================================================== */}
          {/* BOTTOM INFORMATION */}
          {/* ================================================== */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
            className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-2"
          >
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50">
                  <ClipboardList className="h-4 w-4 text-[#013C9E]" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-800">Ketentuan Peminjaman</p>
                  <p className="text-xs text-gray-400">Harap dibaca sebelum mengajukan</p>
                </div>
              </div>

              <ul className="space-y-3">
                {INFO_CARDS.map((card) => (
                  <li key={card.title} className="flex items-start gap-3">
                    <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${card.iconBox}`}>
                      {card.icon}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-gray-800">{card.title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-gray-500">{card.desc}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative overflow-hidden rounded-2xl bg-[#013C9E] p-5 shadow-lg">
              <div className="absolute -right-8 -top-8 h-36 w-36 rounded-full bg-white/[0.05]" />

              <div className="relative z-10">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFBD07]">
                    <MessageCircle className="h-5 w-5 text-[#172033]" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-blue-200">ITS FLEET SYSTEM</p>
                    <h3 className="text-sm font-bold text-white">Butuh bantuan?</h3>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-blue-100">
                  Hubungi admin Biro Manajemen Aset jika ada kendala saat mengisi formulir atau
                  jadwal kendaraan tidak tersedia.
                </p>

                <Link
                  href="/kontak"
                  className="group mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[#FFBD07] hover:underline"
                >
                  Hubungi admin
                  <ChevronRight className="h-4 w-4 transition-transform group-hover:trangray-x-0.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </>
  );
}