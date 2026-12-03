
"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import type { ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { Booking } from "@/types/booking";
import { getBookingSchedule } from "@/lib/services/booking-service";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Clock,
  CalendarCheck,
  Car,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Calendar,
  RefreshCw,
  ClipboardList,
} from "lucide-react";
import {
  format,
  startOfWeek,
  endOfWeek,
  addDays,
  isSameDay,
  isWithinInterval,
  parseISO,
  startOfDay,
} from "date-fns";
import { id } from "date-fns/locale";

// ============================================================
// TYPES
// ============================================================

type ViewMode = "month" | "week" | "day";

interface CalendarStats {
  totalBookings: number;
  activeBookings: number;
  upcomingBookings: number;
}

interface StatCardProps {
  label: string;
  value: number | string;
  subtitle?: string;
  icon: ReactNode;
  color?: string;
  loading?: boolean;
}

// ============================================================
// ITS COLOR SYSTEM
// ============================================================

const ITS_COLORS = {
  primary: "#013C9E",
  primaryDark: "#002B70",
  primaryLight: "#EAF1FF",
  secondary: "#0756B5",
  accent: "#FFBD07",
  success: "#16A34A",
  warning: "#D97706",
  danger: "#DC2626",
  white: "#FFFFFF",
  gray50: "#F8FAFC",
  gray100: "#F1F5F9",
  gray200: "#E2E8F0",
  gray300: "#CBD5E1",
  gray400: "#94A3B8",
  gray500: "#64748B",
  gray600: "#475569",
  gray700: "#334155",
  gray800: "#1E293B",
  gray900: "#0F172A",
};

const DAYS_OF_WEEK = [
  "MINGGU",
  "SENIN",
  "SELASA",
  "RABU",
  "KAMIS",
  "JUMAT",
  "SABTU",
];

const PILL_COLORS = [
  "bg-[#013C9E] text-white",
  "bg-[#D99B00] text-white",
  "bg-emerald-600 text-white",
  "bg-sky-600 text-white",
];

// ============================================================
// ANIMATION
// ============================================================

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35 },
  },
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.07,
      delayChildren: 0.05,
    },
  },
};

const scaleIn = {
  hidden: { opacity: 0, scale: 0.98 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.3 },
  },
};

// ============================================================
// HELPERS
// ============================================================

const formatDate = (date: Date): string => {
  return format(date, "yyyy-MM-dd");
};

const formatTanggal = (raw?: string | null): string => {
  if (!raw) return "—";

  try {
    const parsed = parseISO(raw);

    if (Number.isNaN(parsed.getTime())) return raw;

    return format(parsed, "dd MMMM yyyy", { locale: id });
  } catch {
    return raw;
  }
};

const getBookingStartDate = (booking: Booking): Date | null => {
  if (!booking.tanggal_pinjam) return null;

  const parsed = parseISO(booking.tanggal_pinjam);

  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const getBookingEndDate = (booking: Booking): Date | null => {
  if (!booking.tanggal_kembali) return null;

  const parsed = parseISO(booking.tanggal_kembali);

  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const getBookingStatus = (status: string): string => {
  return (status ?? "").toLowerCase().trim();
};

// ============================================================
// STAT CARD
// ============================================================

function StatCard({
  label,
  value,
  subtitle,
  icon,
  color = ITS_COLORS.primary,
  loading = false,
}: StatCardProps) {
  return (
    <motion.div
      variants={fadeUp}
      whileHover={{ y: -3 }}
      className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-300 hover:border-[#013C9E]/30 hover:shadow-md"
    >
      <div className="flex items-center gap-4">
        <div
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
          style={{ backgroundColor: `${color}12` }}
        >
          <span style={{ color }}>{icon}</span>
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            {label}
          </p>

          {loading ? (
            <div className="mt-2 h-8 w-16 animate-pulse rounded-md bg-slate-200" />
          ) : (
            <p className="mt-0.5 text-2xl font-extrabold tracking-tight text-slate-900">
              {value}
            </p>
          )}

          {subtitle && (
            <p className="mt-1 text-xs font-medium text-slate-400">
              {subtitle}
            </p>
          )}
        </div>
      </div>
    </motion.div>
  );
}

// ============================================================
// STATUS BADGE
// ============================================================

function StatusBadge({ status }: { status: string }) {
  const normalized = getBookingStatus(status);

  const config: Record<
    string,
    {
      bg: string;
      text: string;
      icon: ReactNode;
      label: string;
    }
  > = {
    disetujui: {
      bg: "bg-emerald-50",
      text: "text-emerald-700",
      icon: <CheckCircle2 className="h-3.5 w-3.5" />,
      label: "Disetujui",
    },
    menunggu: {
      bg: "bg-amber-50",
      text: "text-amber-700",
      icon: <Clock className="h-3.5 w-3.5" />,
      label: "Menunggu",
    },
    ditolak: {
      bg: "bg-red-50",
      text: "text-red-700",
      icon: <XCircle className="h-3.5 w-3.5" />,
      label: "Ditolak",
    },
  };

  const cfg = config[normalized] ?? {
    bg: "bg-slate-100",
    text: "text-slate-600",
    icon: <Clock className="h-3.5 w-3.5" />,
    label: status || "Tidak diketahui",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-bold ${cfg.bg} ${cfg.text}`}
    >
      {cfg.icon}
      {cfg.label}
    </span>
  );
}

// ============================================================
// BOOKING PILL
// ============================================================

function BookingPill({
  booking,
  index,
  onClick,
}: {
  booking: Booking;
  index: number;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        onClick?.();
      }}
      title={`${booking.vehicle?.nama_kendaraan ?? "Kendaraan"} - ${booking.nama}`}
      className={`block w-full truncate rounded-md px-1.5 py-1 text-left text-[10px] font-semibold transition-opacity hover:opacity-80 ${
        PILL_COLORS[index % PILL_COLORS.length]
      }`}
    >
      {booking.vehicle?.nama_kendaraan ?? "Kendaraan"}
    </button>
  );
}

// ============================================================
// BOOKING DETAIL
// ============================================================

function BookingDetailCard({
  booking,
  onBack,
}: {
  booking: Booking;
  onBack: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 sm:p-6"
    >
      <button
        type="button"
        onClick={onBack}
        className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-[#013C9E] transition-colors hover:text-[#002B70]"
      >
        <ChevronLeft className="h-4 w-4" />
        Kembali ke daftar
      </button>

      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-6">
        <div className="mb-6 flex flex-wrap items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#013C9E]/10">
            <Car className="h-7 w-7 text-[#013C9E]" />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="text-lg font-bold text-slate-900 sm:text-xl">
              {booking.vehicle?.nama_kendaraan ?? "Kendaraan"}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              {booking.vehicle?.nomor_polisi ?? "Nomor polisi tidak tersedia"}
            </p>
          </div>

          <StatusBadge status={booking.status_booking} />
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
          <DetailItem label="Peminjam" value={booking.nama} />
          <DetailItem label="NRP" value={booking.nrp} mono />
          <DetailItem label="Unit Kerja" value={booking.unit_kerja} />
          <DetailItem label="Keperluan" value={booking.keperluan} />
          <DetailItem
            label="Tanggal Pinjam"
            value={formatTanggal(booking.tanggal_pinjam)}
          />
          <DetailItem
            label="Tanggal Kembali"
            value={formatTanggal(booking.tanggal_kembali)}
          />
        </div>
      </div>
    </motion.div>
  );
}

function DetailItem({
  label,
  value,
  mono = false,
}: {
  label: string;
  value?: string | null;
  mono?: boolean;
}) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
        {label}
      </p>
      <p
        className={`mt-1 break-words text-sm font-semibold text-slate-800 ${
          mono ? "font-mono" : ""
        }`}
      >
        {value || "—"}
      </p>
    </div>
  );
}

// ============================================================
// EMPTY STATE
// ============================================================

function EmptyState({
  title = "Tidak ada peminjaman",
  description = "Tidak ada jadwal peminjaman kendaraan pada tanggal ini.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <div className="px-4 py-16 text-center">
      <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-slate-100">
        <CalendarDays className="h-9 w-9 text-slate-300" />
      </div>

      <p className="font-semibold text-slate-500">{title}</p>
      <p className="mt-1 text-sm text-slate-400">{description}</p>
    </div>
  );
}

// ============================================================
// DAY VIEW LIST
// ============================================================

function DayViewList({
  bookings,
  onSelect,
}: {
  bookings: Booking[];
  onSelect: (booking: Booking) => void;
}) {
  if (bookings.length === 0) {
    return <EmptyState />;
  }

  return (
    <div className="space-y-3">
      {bookings.map((booking, index) => (
        <motion.button
          key={booking.id ?? index}
          type="button"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.04 }}
          whileHover={{ y: -2 }}
          onClick={() => onSelect(booking)}
          className="flex w-full items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 text-left transition-all hover:border-[#013C9E]/40 hover:shadow-md sm:p-5"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#013C9E]/10">
            <Car className="h-5 w-5 text-[#013C9E]" />
          </div>

          <div className="min-w-0 flex-1">
            <h4 className="truncate text-sm font-bold text-slate-900">
              {booking.vehicle?.nama_kendaraan ?? "Kendaraan"}
            </h4>
            <p className="mt-1 truncate text-xs text-slate-500">
              {booking.vehicle?.nomor_polisi ?? "—"} • {booking.nama}
            </p>
            <p className="mt-1 truncate text-xs text-slate-400">
              {booking.unit_kerja}
            </p>
          </div>

          <div className="shrink-0">
            <StatusBadge status={booking.status_booking} />
          </div>
        </motion.button>
      ))}
    </div>
  );
}

// ============================================================
// MONTH CELL
// ============================================================

function CalendarCell({
  day,
  date,
  isToday,
  isCurrentMonth,
  bookings,
  onDayClick,
  onBookingSelect,
}: {
  day: number;
  date: Date;
  isToday: boolean;
  isCurrentMonth: boolean;
  bookings: Booking[];
  onDayClick: (date: Date) => void;
  onBookingSelect: (booking: Booking) => void;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onDayClick(date)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onDayClick(date);
        }
      }}
      className={`group min-h-[105px] cursor-pointer border-b border-r border-slate-100 p-1.5 transition-colors sm:min-h-[120px] sm:p-2 ${
        isToday
          ? "bg-[#013C9E]/5"
          : "bg-white hover:bg-slate-50"
      }`}
    >
      <div className="mb-2 flex items-center justify-between">
        <span
          className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-colors sm:h-8 sm:w-8 sm:text-sm ${
            isToday
              ? "bg-[#013C9E] text-white"
              : isCurrentMonth
                ? "text-slate-700 group-hover:bg-slate-100"
                : "text-slate-300"
          }`}
        >
          {day}
        </span>

        {isToday && (
          <span className="hidden text-[9px] font-bold tracking-wider text-[#013C9E] sm:block">
            HARI INI
          </span>
        )}
      </div>

      <div className="space-y-1">
        {bookings.slice(0, 2).map((booking, index) => (
          <BookingPill
            key={booking.id ?? index}
            booking={booking}
            index={index}
            onClick={() => onBookingSelect(booking)}
          />
        ))}

        {bookings.length > 2 && (
          <p className="rounded-md bg-slate-100 px-1.5 py-1 text-[9px] font-bold text-slate-500 sm:text-[10px]">
            +{bookings.length - 2} lainnya
          </p>
        )}
      </div>
    </div>
  );
}

// ============================================================
// WEEK CELL
// ============================================================

function WeekCell({
  date,
  isToday,
  bookings,
  onDayClick,
  onBookingSelect,
}: {
  date: Date;
  isToday: boolean;
  bookings: Booking[];
  onDayClick: (date: Date) => void;
  onBookingSelect: (booking: Booking) => void;
}) {
  return (
    <div
      onClick={() => onDayClick(date)}
      className={`min-h-[180px] cursor-pointer p-2 transition-colors sm:min-h-[220px] sm:p-3 ${
        isToday ? "bg-[#013C9E]/5" : "hover:bg-slate-50"
      }`}
    >
      {bookings.length > 0 ? (
        <div className="space-y-2">
          {bookings.slice(0, 4).map((booking, index) => (
            <BookingPill
              key={booking.id ?? index}
              booking={booking}
              index={index}
              onClick={() => onBookingSelect(booking)}
            />
          ))}

          {bookings.length > 4 && (
            <p className="text-center text-[10px] font-semibold text-slate-400">
              +{bookings.length - 4} lainnya
            </p>
          )}
        </div>
      ) : (
        <div className="flex h-full min-h-[150px] items-center justify-center">
          <span className="text-xs font-medium text-slate-300">
            Tersedia
          </span>
        </div>
      )}
    </div>
  );
}

// ============================================================
// MAIN COMPONENT
// ============================================================

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>("month");
  const [error, setError] = useState<string | null>(null);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

  // ----------------------------------------------------------
  // FETCH BOOKING SCHEDULE
  // ----------------------------------------------------------

  useEffect(() => {
    let isCurrentRequest = true;

    const fetchData = async () => {
      setLoading(true);
      setError(null);

      try {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();

        // Ambil data satu bulan sebelum dan sesudah bulan aktif.
        // Berguna untuk tampilan kalender yang menampilkan tanggal
        // dari bulan sebelumnya dan bulan berikutnya.
        const start = formatDate(new Date(year, month - 1, 1));
        const end = formatDate(new Date(year, month + 2, 0));

        const data = await getBookingSchedule({
          start_date: start,
          end_date: end,
        });

        if (!isCurrentRequest) return;

        setBookings(Array.isArray(data) ? data : []);
      } catch (err) {
        if (!isCurrentRequest) return;

        const message =
          err instanceof Error
            ? err.message
            : "Gagal memuat jadwal peminjaman.";

        setError(message);
        setBookings([]);
      } finally {
        if (isCurrentRequest) {
          setLoading(false);
        }
      }
    };

    fetchData();

    return () => {
      isCurrentRequest = false;
    };
  }, [currentDate.getFullYear(), currentDate.getMonth()]);

  // ----------------------------------------------------------
  // GET BOOKINGS FOR A DATE
  // ----------------------------------------------------------

  const getBookingsForDay = useCallback(
    (dateStr: string): Booking[] => {
      const target = parseISO(dateStr);

      if (Number.isNaN(target.getTime())) return [];

      const targetDay = startOfDay(target);

      return bookings.filter((booking) => {
        const start = getBookingStartDate(booking);
        const end = getBookingEndDate(booking);

        if (!start || !end) return false;

        const startDay = startOfDay(start);
        const endDay = startOfDay(end);

        if (endDay < startDay) return false;

        return isWithinInterval(targetDay, {
          start: startDay,
          end: endDay,
        });
      });
    },
    [bookings]
  );

  // ----------------------------------------------------------
  // TODAY
  // ----------------------------------------------------------

  const today = useMemo(() => new Date(), []);
  const todayStr = useMemo(() => formatDate(today), [today]);

  // ----------------------------------------------------------
  // STATISTICS
  // ----------------------------------------------------------

  const stats: CalendarStats = useMemo(() => {
    const total = bookings.length;

    const active = getBookingsForDay(formatDate(new Date())).length;

    const now = startOfDay(new Date());
    const nextSevenDays = startOfDay(addDays(now, 7));

    const upcoming = bookings.filter((booking) => {
      const start = getBookingStartDate(booking);

      if (!start) return false;

      const startDay = startOfDay(start);

      return (
        startDay >= now &&
        startDay <= nextSevenDays &&
        getBookingStatus(booking.status_booking) !== "ditolak"
      );
    }).length;

    return {
      totalBookings: total,
      activeBookings: active,
      upcomingBookings: upcoming,
    };
  }, [bookings, getBookingsForDay]);

  // ----------------------------------------------------------
  // NAVIGATION
  // ----------------------------------------------------------

  const goPrev = useCallback(() => {
    if (viewMode === "month") {
      setCurrentDate(
        new Date(
          currentDate.getFullYear(),
          currentDate.getMonth() - 1,
          1
        )
      );
    } else if (viewMode === "week") {
      setCurrentDate(addDays(currentDate, -7));
    } else {
      setCurrentDate(addDays(currentDate, -1));
    }

    setSelectedBooking(null);
  }, [currentDate, viewMode]);

  const goNext = useCallback(() => {
    if (viewMode === "month") {
      setCurrentDate(
        new Date(
          currentDate.getFullYear(),
          currentDate.getMonth() + 1,
          1
        )
      );
    } else if (viewMode === "week") {
      setCurrentDate(addDays(currentDate, 7));
    } else {
      setCurrentDate(addDays(currentDate, 1));
    }

    setSelectedBooking(null);
  }, [currentDate, viewMode]);

  const goToday = useCallback(() => {
    setCurrentDate(new Date());
    setSelectedBooking(null);
  }, []);

  const handleDayClick = useCallback((date: Date) => {
    setCurrentDate(date);
    setViewMode("day");
    setSelectedBooking(null);
  }, []);

  const handleBookingSelect = useCallback((booking: Booking) => {
    setSelectedBooking(booking);
    setViewMode("day");
  }, []);

  const handleBackFromDetail = useCallback(() => {
    setSelectedBooking(null);
  }, []);

  const handleRetry = useCallback(() => {
    // Mengubah tanggal ke objek baru agar effect fetch dijalankan lagi.
    setCurrentDate((previous) => new Date(previous));
  }, []);

  // ----------------------------------------------------------
  // CALENDAR DATA
  // ----------------------------------------------------------

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDayOfMonth = new Date(year, month, 1);
  const lastDayOfMonth = new Date(year, month + 1, 0);

  const firstDaySun = firstDayOfMonth.getDay();
  const daysInMonth = lastDayOfMonth.getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();

  // ----------------------------------------------------------
  // WEEK DATA
  // ----------------------------------------------------------

  const weekStart = useMemo(
    () => startOfWeek(currentDate, { weekStartsOn: 0 }),
    [currentDate]
  );

  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, index) => addDays(weekStart, index)),
    [weekStart]
  );

  // ----------------------------------------------------------
  // CALENDAR TITLE
  // ----------------------------------------------------------

  const title = useMemo(() => {
    if (viewMode === "month") {
      return format(currentDate, "MMMM yyyy", { locale: id });
    }

    if (viewMode === "week") {
      const weekEnd = endOfWeek(weekStart, { weekStartsOn: 0 });

      return `${format(weekStart, "d MMMM", {
        locale: id,
      })} – ${format(weekEnd, "d MMMM yyyy", {
        locale: id,
      })}`;
    }

    return format(currentDate, "EEEE, dd MMMM yyyy", {
      locale: id,
    });
  }, [currentDate, viewMode, weekStart]);

  // ----------------------------------------------------------
  // SELECTED DAY DATA
  // ----------------------------------------------------------

  const currentDayStr = useMemo(
    () => formatDate(currentDate),
    [currentDate]
  );

  const dayBookings = useMemo(
    () => getBookingsForDay(currentDayStr),
    [getBookingsForDay, currentDayStr]
  );

  const agendaBookings = dayBookings;

  // ----------------------------------------------------------
  // MONTH GRID
  // ----------------------------------------------------------

  const renderMonthGrid = useCallback(() => {
    const cells: ReactNode[] = [];

    // Previous month
    for (let index = 0; index < firstDaySun; index++) {
      const day = prevMonthDays - (firstDaySun - 1 - index);
      const date = new Date(year, month - 1, day);

      cells.push(
        <CalendarCell
          key={`prev-${index}`}
          day={day}
          date={date}
          isToday={false}
          isCurrentMonth={false}
          bookings={getBookingsForDay(formatDate(date))}
          onDayClick={handleDayClick}
          onBookingSelect={handleBookingSelect}
        />
      );
    }

    // Current month
    for (let index = 0; index < daysInMonth; index++) {
      const day = index + 1;
      const date = new Date(year, month, day);
      const dateStr = formatDate(date);

      cells.push(
        <CalendarCell
          key={`current-${index}`}
          day={day}
          date={date}
          isToday={dateStr === formatDate(new Date())}
          isCurrentMonth
          bookings={getBookingsForDay(dateStr)}
          onDayClick={handleDayClick}
          onBookingSelect={handleBookingSelect}
        />
      );
    }

    // Next month
    const totalCells = firstDaySun + daysInMonth;
    const remaining = (7 - (totalCells % 7)) % 7;

    for (let index = 0; index < remaining; index++) {
      const day = index + 1;
      const date = new Date(year, month + 1, day);

      cells.push(
        <CalendarCell
          key={`next-${index}`}
          day={day}
          date={date}
          isToday={false}
          isCurrentMonth={false}
          bookings={getBookingsForDay(formatDate(date))}
          onDayClick={handleDayClick}
          onBookingSelect={handleBookingSelect}
        />
      );
    }

    return cells;
  }, [
    firstDaySun,
    prevMonthDays,
    year,
    month,
    daysInMonth,
    getBookingsForDay,
    handleDayClick,
    handleBookingSelect,
  ]);

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen bg-[#F5F7FB] px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
    >
      <div className="mx-auto max-w-7xl space-y-6">

        {/* ================================================== */}
        {/* HEADER */}
        {/* ================================================== */}

        <motion.div
          initial="hidden"
          animate="visible"
          variants={fadeUp}
          className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end"
        >
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#013C9E]">
              <span>Dashboard</span>
              <ChevronRight className="h-3 w-3 text-slate-300" />
              <span>Manajemen Kendaraan</span>
              <ChevronRight className="h-3 w-3 text-slate-300" />
              <span>Jadwal Kendaraan</span>
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Jadwal Kendaraan
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-500">
              Pantau jadwal peminjaman dan ketersediaan kendaraan
              operasional ITS melalui kalender terintegrasi.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
              {(["month", "week", "day"] as ViewMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setViewMode(mode);
                    setSelectedBooking(null);
                  }}
                  className={`rounded-lg px-3 py-2 text-xs font-bold transition-all sm:px-4 sm:text-sm ${
                    viewMode === mode
                      ? "bg-[#013C9E] text-white shadow-sm"
                      : "text-slate-500 hover:bg-slate-50 hover:text-[#013C9E]"
                  }`}
                >
                  {mode === "month"
                    ? "Bulanan"
                    : mode === "week"
                      ? "Mingguan"
                      : "Harian"}
                </button>
              ))}
            </div>
          </div>
        </motion.div>

        {/* ================================================== */}
        {/* KPI CARDS */}
        {/* ================================================== */}

        <motion.div
          initial="hidden"
          animate="visible"
          variants={staggerContainer}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
        >
          <StatCard
            label="Total Booking"
            value={stats.totalBookings}
            subtitle="Data pada rentang kalender"
            icon={<CalendarCheck className="h-5 w-5" />}
            color={ITS_COLORS.primary}
            loading={loading}
          />

          <StatCard
            label="Booking Aktif"
            value={stats.activeBookings}
            subtitle="Peminjaman yang mencakup hari ini"
            icon={<Car className="h-5 w-5" />}
            color={ITS_COLORS.success}
            loading={loading}
          />

          <StatCard
            label="Peminjaman Mendatang"
            value={stats.upcomingBookings}
            subtitle="Dalam 7 hari ke depan"
            icon={<Calendar className="h-5 w-5" />}
            color={ITS_COLORS.warning}
            loading={loading}
          />
        </motion.div>

        {/* ================================================== */}
        {/* ERROR MESSAGE */}
        {/* ================================================== */}

        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="flex flex-wrap items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              <AlertCircle className="h-5 w-5 shrink-0" />

              <span className="flex-1">{error}</span>

              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-bold text-red-700 transition-colors hover:bg-red-100"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Coba lagi
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ================================================== */}
        {/* CALENDAR CARD */}
        {/* ================================================== */}

        <motion.section
          variants={scaleIn}
          initial="hidden"
          animate="visible"
          className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
        >
          {/* CALENDAR TOOLBAR */}

          <div className="flex flex-col gap-4 border-b border-slate-100 px-4 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#013C9E]/10">
                <CalendarDays className="h-5 w-5 text-[#013C9E]" />
              </div>

              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Kalender Peminjaman
                </p>
                <h2 className="mt-0.5 text-lg font-extrabold capitalize text-slate-900 sm:text-xl">
                  {title}
                </h2>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="hidden items-center gap-3 pr-3 text-[10px] font-semibold text-slate-500 sm:flex">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#013C9E]" />
                  Jadwal
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#FFBD07]" />
                  Hari ini
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Periode sebelumnya"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:border-[#013C9E] hover:bg-[#013C9E]/5 hover:text-[#013C9E]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={goToday}
                  className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-700 transition-colors hover:border-[#013C9E] hover:bg-[#013C9E]/5 hover:text-[#013C9E]"
                >
                  Hari Ini
                </button>

                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Periode berikutnya"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:border-[#013C9E] hover:bg-[#013C9E]/5 hover:text-[#013C9E]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* MONTH VIEW */}

          {viewMode === "month" && (
            <>
              <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50/70">
                {DAYS_OF_WEEK.map((day) => (
                  <div
                    key={day}
                    className="border-r border-slate-100 py-3 text-center text-[9px] font-extrabold tracking-wide text-slate-400 last:border-r-0 sm:text-[11px]"
                  >
                    <span className="hidden sm:inline">{day}</span>
                    <span className="sm:hidden">{day.slice(0, 3)}</span>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7">
                {loading ? (
                  <div className="col-span-7 flex min-h-[350px] items-center justify-center">
                    <div className="flex flex-col items-center gap-3">
                      <Loader2 className="h-7 w-7 animate-spin text-[#013C9E]" />
                      <p className="text-xs font-medium text-slate-400">
                        Memuat jadwal kendaraan...
                      </p>
                    </div>
                  </div>
                ) : (
                  renderMonthGrid()
                )}
              </div>
            </>
          )}

          {/* WEEK VIEW */}

          {viewMode === "week" && (
            <>
              <div className="overflow-x-auto">
                <div className="min-w-[700px]">
                  <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50/70">
                    {weekDays.map((date) => {
                      const isToday = formatDate(date) === todayStr;

                      return (
                        <div
                          key={formatDate(date)}
                          className="border-r border-slate-100 py-3 text-center last:border-r-0"
                        >
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            {format(date, "EEE", { locale: id })}
                          </span>

                          <span
                            className={`mx-auto mt-1 flex h-9 w-9 items-center justify-center rounded-full text-sm font-extrabold ${
                              isToday
                                ? "bg-[#013C9E] text-white"
                                : "text-slate-700"
                            }`}
                          >
                            {format(date, "d")}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-7 divide-x divide-slate-100">
                    {loading ? (
                      <div className="col-span-7 flex min-h-[250px] items-center justify-center">
                        <Loader2 className="h-7 w-7 animate-spin text-[#013C9E]" />
                      </div>
                    ) : (
                      weekDays.map((date) => {
                        const dateStr = formatDate(date);

                        return (
                          <WeekCell
                            key={dateStr}
                            date={date}
                            isToday={dateStr === todayStr}
                            bookings={getBookingsForDay(dateStr)}
                            onDayClick={handleDayClick}
                            onBookingSelect={handleBookingSelect}
                          />
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* DAY VIEW */}

          {viewMode === "day" && (
            <div className="p-4 sm:p-6">
              <div className="mb-6 flex flex-wrap items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#013C9E]/10">
                  <ClipboardList className="h-5 w-5 text-[#013C9E]" />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="text-base font-extrabold text-slate-900">
                    Detail Peminjaman
                  </h3>
                  <p className="mt-0.5 text-xs capitalize text-slate-500">
                    {format(currentDate, "EEEE, dd MMMM yyyy", {
                      locale: id,
                    })}
                  </p>
                </div>

                {isSameDay(currentDate, new Date()) && (
                  <span className="rounded-full bg-[#013C9E]/10 px-3 py-1.5 text-[10px] font-bold text-[#013C9E]">
                    HARI INI
                  </span>
                )}
              </div>

              {loading ? (
                <div className="flex min-h-[220px] items-center justify-center">
                  <Loader2 className="h-7 w-7 animate-spin text-[#013C9E]" />
                </div>
              ) : selectedBooking ? (
                <BookingDetailCard
                  booking={selectedBooking}
                  onBack={handleBackFromDetail}
                />
              ) : (
                <DayViewList
                  bookings={dayBookings}
                  onSelect={handleBookingSelect}
                />
              )}
            </div>
          )}
        </motion.section>

        {/* ================================================== */}
        {/* AGENDA */}
        {/* ================================================== */}

        <motion.section
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#013C9E]/10">
                <CalendarDays className="h-5 w-5 text-[#013C9E]" />
              </div>

              <div>
                <h2 className="text-sm font-extrabold text-slate-900">
                  Agenda Peminjaman
                </h2>
                <p className="mt-0.5 text-xs capitalize text-slate-400">
                  {format(currentDate, "EEEE, dd MMMM yyyy", {
                    locale: id,
                  })}
                </p>
              </div>
            </div>

            <span className="rounded-full bg-[#013C9E]/5 px-3 py-1.5 text-[10px] font-bold text-[#013C9E]">
              {agendaBookings.length} Jadwal
            </span>
          </div>

          {loading ? (
            <div className="space-y-4 p-5">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="flex animate-pulse items-center gap-4"
                >
                  <div className="h-12 w-12 rounded-xl bg-slate-200" />
                  <div className="flex-1">
                    <div className="h-4 w-3/4 rounded bg-slate-200" />
                    <div className="mt-2 h-3 w-1/2 rounded bg-slate-100" />
                  </div>
                  <div className="h-6 w-20 rounded-full bg-slate-200" />
                </div>
              ))}
            </div>
          ) : agendaBookings.length === 0 ? (
            <EmptyState
              title="Tidak ada jadwal peminjaman"
              description="Tidak ada kendaraan yang dijadwalkan pada tanggal yang dipilih."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {agendaBookings.map((booking, index) => (
                <motion.button
                  key={booking.id ?? index}
                  type="button"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.04 }}
                  onClick={() => {
                    setSelectedBooking(booking);
                    setViewMode("day");
                  }}
                  className="flex w-full items-center gap-3 px-4 py-4 text-left transition-colors hover:bg-slate-50 sm:gap-4 sm:px-6"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#013C9E]/10">
                    <Car className="h-5 w-5 text-[#013C9E]" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {booking.vehicle?.nama_kendaraan ?? "Kendaraan"}
                    </p>

                    <p className="mt-1 truncate text-xs text-slate-500">
                      {booking.vehicle?.nomor_polisi ?? "—"} • {booking.nama}
                    </p>

                    <p className="mt-1 truncate text-[10px] text-slate-400">
                      {booking.unit_kerja}
                    </p>
                  </div>

                  <div className="shrink-0">
                    <StatusBadge status={booking.status_booking} />
                  </div>

                  <ChevronRight className="hidden h-4 w-4 shrink-0 text-slate-300 sm:block" />
                </motion.button>
              ))}
            </div>
          )}
        </motion.section>

        {/* ================================================== */}
        {/* FOOTER INFO */}
        {/* ================================================== */}

        <div className="flex flex-col gap-2 pb-4 text-[11px] text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>
            ITS Fleet Management System
          </p>
          <p>
            Data jadwal mengikuti informasi peminjaman dari sistem.
          </p>
        </div>
      </div>
    </motion.div>
  );
}
