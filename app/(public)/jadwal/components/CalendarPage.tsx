"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  addDays,
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isWithinInterval,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { id } from "date-fns/locale";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  CalendarCheck,
  CalendarDays,
  Car,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  RefreshCw,
  Search,
  X,
} from "lucide-react";

import type { Booking, BookingStatus } from "@/types/booking";
import { getBookingSchedule } from "@/lib/services/booking-service";

type CalendarView = "month" | "week" | "agenda";

interface CalendarStats {
  totalBookings: number;
  activeBookings: number;
  upcomingBookings: number;
}

const WEEKDAYS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

const STATUS_CONFIG: Record<
  BookingStatus,
  { label: string; className: string; dotClassName: string }
> = {
  menunggu: {
    label: "Menunggu",
    className: "bg-amber-50 text-amber-700 border-amber-200",
    dotClassName: "bg-amber-500",
  },
  disetujui: {
    label: "Disetujui",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dotClassName: "bg-emerald-500",
  },
  ditolak: {
    label: "Ditolak",
    className: "bg-red-50 text-red-700 border-red-200",
    dotClassName: "bg-red-500",
  },
};

function formatDate(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

function parseBookingDate(value: string | Date | undefined): Date | null {
  if (!value) return null;

  const date = value instanceof Date ? value : parseISO(value);

  if (Number.isNaN(date.getTime())) return null;

  return date;
}

function getBookingStartDate(booking: Booking): Date | null {
  return parseBookingDate(booking.tanggal_pinjam);
}

function getBookingEndDate(booking: Booking): Date | null {
  return parseBookingDate(booking.tanggal_kembali);
}

function getVehicleName(booking: Booking): string {
  return booking.vehicle?.nama_kendaraan ?? "Kendaraan";
}

function getVehiclePlate(booking: Booking): string {
  return booking.vehicle?.nomor_polisi ?? "-";
}

function getBookingStatus(status: BookingStatus) {
  return STATUS_CONFIG[status] ?? STATUS_CONFIG.menunggu;
}

// NRP / NIP / NPP dari API publik sudah tersamar (mis. 1990******78).
// Jika kosong, tampilkan tanda strip, bukan teks kosong atau "undefined".
function formatNrp(nrp: string | number | null | undefined): string {
  const value = String(nrp ?? "").trim();
  return value || "-";
}

function StatusBadge({ status }: { status: BookingStatus }) {
  const config = getBookingStatus(status);

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${config.className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${config.dotClassName}`} />
      {config.label}
    </span>
  );
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  iconClassName,
}: {
  title: string;
  value: number;
  description: string;
  icon: typeof CalendarDays;
  iconClassName: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            {value}
          </p>
          <p className="mt-1 text-xs text-slate-500">{description}</p>
        </div>

        <div className={`rounded-xl p-3 ${iconClassName}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}

function BookingPill({ booking }: { booking: Booking }) {
  const config = getBookingStatus(booking.status);

  return (
    <div
      className={`flex min-w-0 items-center gap-1.5 rounded-md border px-1.5 py-1 text-left text-[10px] font-medium sm:text-xs ${config.className}`}
      title={`${booking.nama} - ${getVehicleName(booking)}`}
    >
      <span
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${config.dotClassName}`}
      />
      <span className="truncate">{booking.nama}</span>
    </div>
  );
}

function BookingDetailCard({
  booking,
  onClose,
}: {
  booking: Booking;
  onClose: () => void;
}) {
  const start = getBookingStartDate(booking);
  const end = getBookingEndDate(booking);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
    >
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 p-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
            Detail Peminjaman
          </p>
          <h3 className="mt-1 truncate text-base font-bold text-slate-900">
            {booking.nama}
          </h3>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup detail"
          className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <StatusBadge status={booking.status} />
          <span className="text-xs text-slate-500">
            ID Booking #{booking.id}
          </span>
        </div>

        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-xs font-medium text-slate-500">
            NRP / NIP / NPP
          </p>
          <p className="mt-1 font-mono text-sm font-semibold tracking-wide text-slate-900">
            {formatNrp(booking.nrp)}
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-3">
            <div className="flex items-center gap-2 text-slate-500">
              <Car className="h-4 w-4" />
              <span className="text-xs font-medium">Kendaraan</span>
            </div>
            <p className="mt-2 text-sm font-semibold text-slate-900">
              {getVehicleName(booking)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {getVehiclePlate(booking)}
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-3">
            <div className="flex items-center gap-2 text-slate-500">
              <CalendarDays className="h-4 w-4" />
              <span className="text-xs font-medium">Periode Peminjaman</span>
            </div>
            <p className="mt-2 text-sm font-semibold text-slate-900">
              {start ? format(start, "dd MMM yyyy", { locale: id }) : "-"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              s.d. {end ? format(end, "dd MMM yyyy", { locale: id }) : "-"}
            </p>
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold text-slate-500">Unit Kerja</p>
          <p className="mt-1 text-sm text-slate-800">
            {booking.unit_kerja || "-"}
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold text-slate-500">Keperluan</p>
          <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
            {booking.keperluan || "-"}
          </p>
        </div>

        {booking.tujuan && (
          <div>
            <p className="text-xs font-semibold text-slate-500">Tujuan</p>
            <p className="mt-1 text-sm text-slate-800">{booking.tujuan}</p>
          </div>
        )}

        {booking.no_hp && (
          <div>
            <p className="text-xs font-semibold text-slate-500">Nomor HP</p>
            <p className="mt-1 text-sm text-slate-800">{booking.no_hp}</p>
          </div>
        )}
      </div>
    </motion.div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center">
      <div className="rounded-2xl bg-white p-3 shadow-sm">
        <CalendarDays className="h-6 w-6 text-slate-400" />
      </div>
      <p className="mt-3 text-sm font-semibold text-slate-700">
        Tidak ada peminjaman
      </p>
      <p className="mt-1 max-w-sm text-xs text-slate-500">{message}</p>
    </div>
  );
}

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    formatDate(new Date())
  );
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [view, setView] = useState<CalendarView>("month");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"semua" | BookingStatus>(
    "semua"
  );

  // Primitive dependencies prevent React Compiler dependency-list errors.
  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth();

  // Stable primitive date value for memoized calculations.
  const [todayStr] = useState(() => formatDate(new Date()));

  useEffect(() => {
    let active = true;

    async function loadSchedule() {
      setLoading(true);
      setError(null);

      try {
        const startDate = formatDate(
          new Date(currentYear, currentMonth - 1, 1)
        );
        const endDate = formatDate(
          new Date(currentYear, currentMonth + 2, 0)
        );

        const data = await getBookingSchedule({
          start_date: startDate,
          end_date: endDate,
        });

        if (!active) return;

        setBookings(Array.isArray(data) ? data : []);
      } catch (err: unknown) {
        if (!active) return;

        setBookings([]);
        setError(
          err instanceof Error
            ? err.message
            : "Gagal memuat jadwal peminjaman kendaraan."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadSchedule();

    return () => {
      active = false;
    };
  }, [currentYear, currentMonth, refreshKey]);

  const handleRetry = useCallback(() => {
    setRefreshKey((previous) => previous + 1);
  }, []);

  const handlePreviousMonth = useCallback(() => {
    setCurrentDate((previous) => subMonths(previous, 1));
  }, []);

  const handleNextMonth = useCallback(() => {
    setCurrentDate((previous) => addMonths(previous, 1));
  }, []);

  const handleToday = useCallback(() => {
    const now = new Date();
    setCurrentDate(now);
    setSelectedDate(formatDate(now));
  }, []);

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

  const filteredBookings = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return bookings.filter((booking) => {
      const matchesStatus =
        statusFilter === "semua" || booking.status === statusFilter;

      const searchableText = [
        booking.nama,
        String(booking.nrp ?? ""),
        booking.unit_kerja,
        booking.keperluan,
        booking.tujuan ?? "",
        getVehicleName(booking),
        getVehiclePlate(booking),
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch = !query || searchableText.includes(query);

      return matchesStatus && matchesSearch;
    });
  }, [bookings, searchQuery, statusFilter]);

  const stats = useMemo<CalendarStats>(() => {
    const total = bookings.length;

    const active = getBookingsForDay(todayStr).filter(
      (booking) => booking.status !== "ditolak"
    ).length;

    const today = startOfDay(parseISO(todayStr));
    const nextSevenDays = startOfDay(addDays(today, 7));

    const upcoming = bookings.filter((booking) => {
      const start = getBookingStartDate(booking);

      if (!start || booking.status === "ditolak") return false;

      const startDay = startOfDay(start);

      return startDay >= today && startDay <= nextSevenDays;
    }).length;

    return {
      totalBookings: total,
      activeBookings: active,
      upcomingBookings: upcoming,
    };
  }, [bookings, getBookingsForDay, todayStr]);

  const monthCells = useMemo(() => {
    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(currentDate);
    const calendarStart = startOfWeek(monthStart, { weekStartsOn: 0 });
    const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });

    const cells: Date[] = [];
    let cursor = calendarStart;

    while (cursor <= calendarEnd) {
      cells.push(cursor);
      cursor = addDays(cursor, 1);
    }

    return cells;
  }, [currentDate]);

  const selectedDayBookings = useMemo(
    () =>
      getBookingsForDay(selectedDate).filter((booking) =>
        filteredBookings.some((item) => item.id === booking.id)
      ),
    [filteredBookings, getBookingsForDay, selectedDate]
  );

  const agendaBookings = useMemo(() => {
    return filteredBookings
      .filter((booking) => {
        const start = getBookingStartDate(booking);
        const end = getBookingEndDate(booking);

        if (!start || !end) return false;

        const rangeStart = startOfDay(start);
        const rangeEnd = startOfDay(end);

        const monthStart = startOfWeek(startOfMonth(currentDate), {
          weekStartsOn: 0,
        });
        const monthEnd = endOfWeek(endOfMonth(currentDate), {
          weekStartsOn: 0,
        });

        return rangeEnd >= monthStart && rangeStart <= monthEnd;
      })
      .sort((a, b) => {
        const dateA = getBookingStartDate(a)?.getTime() ?? 0;
        const dateB = getBookingStartDate(b)?.getTime() ?? 0;
        return dateA - dateB;
      });
  }, [currentDate, filteredBookings]);

  const handleSelectBooking = useCallback((booking: Booking) => {
    setSelectedBooking(booking);
  }, []);

  const renderMonthGrid = () => (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="py-3 text-center text-[11px] font-bold uppercase tracking-wider text-slate-500 sm:text-xs"
          >
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {monthCells.map((date) => {
          const dateStr = formatDate(date);
          const dayBookings = getBookingsForDay(dateStr).filter((booking) =>
            filteredBookings.some((item) => item.id === booking.id)
          );
          const isCurrentMonth = isSameMonth(date, currentDate);
          const isToday = dateStr === todayStr;
          const isSelected = dateStr === selectedDate;

          return (
            <button
              key={dateStr}
              type="button"
              onClick={() => {
                setSelectedDate(dateStr);
                setSelectedBooking(null);
              }}
              className={`group min-h-[86px] border-b border-r border-slate-100 p-1.5 text-left transition sm:min-h-[112px] sm:p-2 ${
                isCurrentMonth ? "bg-white" : "bg-slate-50/70"
              } ${isSelected ? "bg-blue-50 ring-2 ring-inset ring-blue-600" : "hover:bg-blue-50/60"}`}
            >
              <div className="flex justify-center sm:justify-start">
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${
                    isToday
                      ? "bg-blue-700 text-white"
                      : isSelected
                        ? "bg-blue-100 text-blue-800"
                        : isCurrentMonth
                          ? "text-slate-700"
                          : "text-slate-400"
                  }`}
                >
                  {format(date, "d")}
                </span>
              </div>

              <div className="mt-1.5 hidden space-y-1 sm:block">
                {dayBookings.slice(0, 3).map((booking) => (
                  <div
                    key={booking.id}
                    onClick={(event) => {
                      event.stopPropagation();
                      handleSelectBooking(booking);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        event.stopPropagation();
                        handleSelectBooking(booking);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    className="cursor-pointer"
                  >
                    <BookingPill booking={booking} />
                  </div>
                ))}

                {dayBookings.length > 3 && (
                  <p className="pl-1 text-[10px] font-semibold text-blue-700">
                    +{dayBookings.length - 3} lainnya
                  </p>
                )}
              </div>

              {dayBookings.length > 0 && (
                <div className="mt-1 flex justify-center gap-0.5 sm:hidden">
                  {dayBookings.slice(0, 3).map((booking) => (
                    <span
                      key={booking.id}
                      className={`h-1.5 w-1.5 rounded-full ${
                        getBookingStatus(booking.status).dotClassName
                      }`}
                    />
                  ))}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderSelectedDay = () => (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
            Jadwal Harian
          </p>
          <h3 className="mt-1 text-base font-bold text-slate-900">
            {format(parseISO(selectedDate), "EEEE, dd MMMM yyyy", {
              locale: id,
            })}
          </h3>
        </div>
        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
          {selectedDayBookings.length} Jadwal
        </span>
      </div>

      {selectedDayBookings.length === 0 ? (
        <EmptyState message="Tidak ada peminjaman kendaraan pada tanggal ini." />
      ) : (
        <div className="space-y-3">
          {selectedDayBookings.map((booking) => (
            <button
              key={booking.id}
              type="button"
              onClick={() => handleSelectBooking(booking)}
              className="w-full rounded-xl border border-slate-200 p-3 text-left transition hover:border-blue-300 hover:bg-blue-50/40"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900">
                    {booking.nama}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {getVehicleName(booking)} · {getVehiclePlate(booking)}
                  </p>
                </div>
                <StatusBadge status={booking.status} />
              </div>
              <p className="mt-2 line-clamp-2 text-xs text-slate-600">
                {booking.keperluan || "Tidak ada keterangan keperluan."}
              </p>
              <p className="mt-2 text-xs font-semibold text-blue-700">
                Lihat detail
              </p>
            </button>
          ))}
        </div>
      )}
    </div>
  );

  const renderAgenda = () => (
    <div className="space-y-3">
      {agendaBookings.length === 0 ? (
        <EmptyState message="Tidak ada jadwal peminjaman pada periode kalender ini." />
      ) : (
        agendaBookings.map((booking) => {
          const start = getBookingStartDate(booking);
          const end = getBookingEndDate(booking);

          return (
            <button
              key={booking.id}
              type="button"
              onClick={() => handleSelectBooking(booking)}
              className="w-full rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-blue-300 hover:shadow-md"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900">
                    {booking.nama}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {booking.unit_kerja || "-"}
                  </p>
                </div>
                <StatusBadge status={booking.status} />
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <CalendarDays className="h-4 w-4 text-blue-700" />
                  <span>
                    {start
                      ? format(start, "dd MMM yyyy", { locale: id })
                      : "-"}
                    {" – "}
                    {end ? format(end, "dd MMM yyyy", { locale: id }) : "-"}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <Car className="h-4 w-4 text-blue-700" />
                  <span>
                    {getVehicleName(booking)} · {getVehiclePlate(booking)}
                  </span>
                </div>
              </div>

              <p className="mt-3 line-clamp-2 text-xs text-slate-600">
                {booking.keperluan || "-"}
              </p>
            </button>
          );
        })
      )}
    </div>
  );

  return (
    <main className="min-h-screen bg-slate-50 pb-10">
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-[#013880]">
              <CalendarDays className="h-4 w-4" />
              myITS Transportasi Management
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Kalender Peminjaman Kendaraan
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-500">
              Pantau jadwal peminjaman dan ketersediaan kendaraan secara
              terpusat.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRetry}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-blue-300 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Muat Ulang
          </button>
        </div>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard
            title="Total Peminjaman"
            value={stats.totalBookings}
            description="Seluruh data peminjaman"
            icon={CalendarDays}
            iconClassName="bg-blue-50 text-blue-700"
          />
          <StatCard
            title="Peminjaman Hari Ini"
            value={stats.activeBookings}
            description="Jadwal aktif pada hari ini"
            icon={CalendarCheck}
            iconClassName="bg-emerald-50 text-emerald-700"
          />
          <StatCard
            title="Agenda 7 Hari"
            value={stats.upcomingBookings}
            description="Peminjaman yang akan dimulai"
            icon={Clock}
            iconClassName="bg-amber-50 text-amber-700"
          />
        </section>

        {error && (
          <div
            role="alert"
            className="flex flex-col justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <div>
                <p className="text-sm font-semibold text-red-800">
                  Gagal memuat jadwal
                </p>
                <p className="mt-1 text-xs leading-relaxed text-red-700">
                  {error}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRetry}
              className="shrink-0 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-red-700"
            >
              Coba Lagi
            </button>
          </div>
        )}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-200 p-4 sm:p-5">
            <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Kalender Jadwal
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Pilih tanggal untuk melihat detail peminjaman.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleToday}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Hari Ini
                </button>

                <div className="flex items-center rounded-lg border border-slate-200">
                  <button
                    type="button"
                    onClick={handlePreviousMonth}
                    aria-label="Bulan sebelumnya"
                    className="rounded-l-lg p-2 text-slate-600 transition hover:bg-slate-100"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="min-w-[130px] px-2 text-center text-sm font-bold text-slate-800">
                    {format(currentDate, "MMMM yyyy", { locale: id })}
                  </span>
                  <button
                    type="button"
                    onClick={handleNextMonth}
                    aria-label="Bulan berikutnya"
                    className="rounded-r-lg p-2 text-slate-600 transition hover:bg-slate-100"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex w-fit rounded-xl bg-slate-100 p-1">
                {(
                  [
                    ["month", "Bulanan"],
                    ["week", "Mingguan"],
                    ["agenda", "Agenda"],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setView(value)}
                    className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                      view === value
                        ? "bg-white text-blue-700 shadow-sm"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Cari peminjam atau kendaraan..."
                    className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-xs outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:w-64"
                  />
                </div>

                <select
                  value={statusFilter}
                  onChange={(event) =>
                    setStatusFilter(
                      event.target.value as "semua" | BookingStatus
                    )
                  }
                  aria-label="Filter status peminjaman"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="semua">Semua Status</option>
                  <option value="menunggu">Menunggu</option>
                  <option value="disetujui">Disetujui</option>
                  <option value="ditolak">Ditolak</option>
                </select>
              </div>
            </div>
          </div>

          <div className="p-3 sm:p-5">
            {loading ? (
              <div className="flex min-h-[300px] flex-col items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-blue-700" />
                <p className="mt-3 text-sm font-medium text-slate-600">
                  Memuat jadwal peminjaman...
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Mohon tunggu sebentar
                </p>
              </div>
            ) : error ? (
              <EmptyState message="Periksa koneksi atau coba muat ulang data jadwal." />
            ) : (
              <AnimatePresence mode="wait">
                <motion.div
                  key={view}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.15 }}
                >
                  {view === "month" && renderMonthGrid()}
                  {view === "week" && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-bold text-slate-800">
                          Minggu{" "}
                          {format(
                            startOfWeek(parseISO(selectedDate), {
                              weekStartsOn: 0,
                            }),
                            "dd MMM",
                            { locale: id }
                          )}
                          {" – "}
                          {format(
                            endOfWeek(parseISO(selectedDate), {
                              weekStartsOn: 0,
                            }),
                            "dd MMM yyyy",
                            { locale: id }
                          )}
                        </p>
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
                        {Array.from({ length: 7 }, (_, index) => {
                          const date = addDays(
                            startOfWeek(parseISO(selectedDate), {
                              weekStartsOn: 0,
                            }),
                            index
                          );
                          const dateStr = formatDate(date);
                          const dayBookings = getBookingsForDay(
                            dateStr
                          ).filter((booking) =>
                            filteredBookings.some(
                              (item) => item.id === booking.id
                            )
                          );

                          return (
                            <button
                              key={dateStr}
                              type="button"
                              onClick={() => {
                                setSelectedDate(dateStr);
                                setSelectedBooking(null);
                              }}
                              className={`min-h-28 rounded-xl border p-3 text-left transition ${
                                selectedDate === dateStr
                                  ? "border-blue-500 bg-blue-50"
                                  : "border-slate-200 bg-white hover:border-blue-300"
                              }`}
                            >
                              <p className="text-xs font-medium text-slate-500">
                                {format(date, "EEEE", { locale: id })}
                              </p>
                              <p className="mt-1 text-lg font-bold text-slate-900">
                                {format(date, "dd MMM", { locale: id })}
                              </p>
                              <p className="mt-2 text-xs font-semibold text-blue-700">
                                {dayBookings.length} jadwal
                              </p>
                            </button>
                          );
                        })}
                      </div>
                      {renderSelectedDay()}
                    </div>
                  )}
                  {view === "agenda" && renderAgenda()}
                </motion.div>
              </AnimatePresence>
            )}
          </div>
        </section>

        <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
          {view !== "week" && renderSelectedDay()}

          <div className={view === "week" ? "lg:col-span-2" : ""}>
            <AnimatePresence mode="wait">
              {selectedBooking ? (
                <BookingDetailCard
                  key={selectedBooking.id}
                  booking={selectedBooking}
                  onClose={() => setSelectedBooking(null)}
                />
              ) : (
                <div className="flex min-h-40 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-8 text-center">
                  <div className="rounded-xl bg-blue-50 p-3">
                    <Car className="h-6 w-6 text-blue-700" />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-slate-700">
                    Detail Peminjaman
                  </p>
                  <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-500">
                    Pilih salah satu jadwal untuk melihat informasi peminjaman
                    secara lengkap.
                  </p>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-slate-200 bg-white px-4 py-3">
          <span className="text-xs font-bold text-slate-600">Keterangan:</span>
          {(Object.entries(STATUS_CONFIG) as [
            BookingStatus,
            (typeof STATUS_CONFIG)[BookingStatus],
          ][]).map(([status, config]) => (
            <div key={status} className="flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full ${config.dotClassName}`}
              />
              <span className="text-xs text-slate-600">{config.label}</span>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}