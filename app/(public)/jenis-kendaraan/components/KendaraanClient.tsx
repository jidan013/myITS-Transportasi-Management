
"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import type { ReactNode } from "react"
import { motion } from "framer-motion"
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
} from "recharts"
import {
  RefreshCw,
  Search,
  Filter,
  Calendar,
  Building2,
  Layers,
  Car,
  Bus,
  Truck,
  Zap,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Award,
  Activity,
  Clock,
  ChevronDown,
  Gauge,
} from "lucide-react"

import type { Vehicle, VehicleStatus } from "@/types/vehicle"
import type { Booking } from "@/types/booking"
import { getVehicles } from "@/lib/services/vehicle"
import { getAllBookings } from "@/lib/services/booking-service"

/* ============================================================
   TYPES
============================================================ */

type BookingRecord = Booking & {
  id: number
  nrp?: string
  nama?: string
  unit_kerja?: string
  keperluan?: string
  tujuan?: string
  tanggal_pinjam?: string
  tanggal_kembali?: string
  vehicle_id?: number
  vehicle?: Vehicle
  created_at?: string
}

type Periode = "Minggu Ini" | "Bulan Ini" | "3 Bulan" | "Tahun Ini"
type Prioritas = "Tinggi" | "Sedang" | "Rendah"

interface VehicleUtilization {
  vehicle: Vehicle
  total_trip: number
  total_hari_pakai: number
  utilisasi_persen: number
  prioritas: Prioritas
  hari_tidak_terpakai: number | null
  divisi_utama: string
  divisi_lain_count: number
}

interface UsageLogItem {
  id: number
  tanggal: string
  kendaraan: string
  nomor_polisi: string
  peminjam: string
  divisi: string
  tujuan: string
  durasi_hari: number
}

interface BookingAggregate {
  trip: number
  hariPakai: number
  lastDate: Date | null
  divisiCount: Record<string, number>
}

/* ============================================================
   CONSTANTS
============================================================ */

const PERIODE_LIST: Periode[] = [
  "Minggu Ini",
  "Bulan Ini",
  "3 Bulan",
  "Tahun Ini",
]

const PERIODE_HARI: Record<Periode, number> = {
  "Minggu Ini": 7,
  "Bulan Ini": 30,
  "3 Bulan": 90,
  "Tahun Ini": 365,
}

const STATUS_LIST: Array<"Semua" | VehicleStatus> = [
  "Semua",
  "tersedia",
  "sedang digunakan",
]

const BULAN_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
]

const BLUE = "#013C9E"
const YELLOW = "#FFBD07"

/* ============================================================
   DATE HELPERS
============================================================ */

function parseDate(value?: string | null): Date | null {
  if (!value) return null

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return null
  }

  return date
}

function startOfDay(date: Date): Date {
  const result = new Date(date)
  result.setHours(0, 0, 0, 0)
  return result
}

function endOfDay(date: Date): Date {
  const result = new Date(date)
  result.setHours(23, 59, 59, 999)
  return result
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

function diffDaysInclusive(start: Date, end: Date): number {
  const startUtc = Date.UTC(
    start.getFullYear(),
    start.getMonth(),
    start.getDate(),
  )

  const endUtc = Date.UTC(
    end.getFullYear(),
    end.getMonth(),
    end.getDate(),
  )

  return Math.max(1, Math.round((endUtc - startUtc) / 86400000) + 1)
}

function daysSince(date: Date, now: Date): number {
  const start = startOfDay(date).getTime()
  const end = startOfDay(now).getTime()

  return Math.max(0, Math.floor((end - start) / 86400000))
}

function formatDateID(date: Date): string {
  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
}

/**
 * Menghitung durasi booking yang benar-benar berada
 * di dalam periode laporan.
 *
 * Contoh:
 * Periode laporan : 1–30 Desember
 * Booking         : 28 November–5 Desember
 * Hari dihitung   : 1–5 Desember
 */
function getOverlappingDuration(
  bookingStart: Date,
  bookingEnd: Date,
  rangeStart: Date,
  rangeEnd: Date,
): number {
  const clippedStart = new Date(
    Math.max(startOfDay(bookingStart).getTime(), rangeStart.getTime()),
  )

  const clippedEnd = new Date(
    Math.min(endOfDay(bookingEnd).getTime(), rangeEnd.getTime()),
  )

  if (clippedStart > clippedEnd) {
    return 0
  }

  return diffDaysInclusive(clippedStart, clippedEnd)
}

/**
 * Mengambil tanggal mulai dan selesai booking.
 */
function getBookingDates(booking: BookingRecord): {
  start: Date | null
  end: Date | null
} {
  const start =
    parseDate(booking.tanggal_pinjam) ??
    parseDate(booking.created_at)

  const end =
    parseDate(booking.tanggal_kembali) ??
    start

  return { start, end }
}

/* ============================================================
   GENERAL HELPERS
============================================================ */

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

function prioritasFromUtilisasi(value: number): Prioritas {
  if (value >= 70) return "Tinggi"
  if (value >= 40) return "Sedang"
  return "Rendah"
}

function prioritasBadge(priority: Prioritas): string {
  if (priority === "Tinggi") {
    return "bg-[#013C9E]/8 text-[#013C9E] border border-[#013C9E]/20"
  }

  if (priority === "Sedang") {
    return "bg-amber-50 text-amber-700 border border-amber-200"
  }

  return "bg-gray-100 text-gray-500 border border-gray-200"
}

function statusKendaraanBadge(status: VehicleStatus) {
  if (status === "tersedia") {
    return {
      bg: "bg-emerald-50 text-emerald-700 border border-emerald-200",
      dot: "bg-emerald-500",
      label: "TERSEDIA",
    }
  }

  return {
    bg: "bg-blue-50 text-blue-700 border border-blue-200",
    dot: "bg-blue-500",
    label: "SEDANG DIGUNAKAN",
  }
}

function utilBarColor(value: number): string {
  if (value >= 70) return BLUE
  if (value >= 40) return YELLOW
  return "#DC2626"
}

/* ============================================================
   SMALL COMPONENTS
============================================================ */

function KategoriIcon({
  jenis,
  size = 16,
}: {
  jenis?: string
  size?: number
}) {
  const category = (jenis ?? "").toLowerCase()

  if (
    category.includes("bus") ||
    category.includes("minibus") ||
    category.includes("microbus")
  ) {
    return <Bus size={size} />
  }

  if (
    category.includes("truk") ||
    category.includes("pickup")
  ) {
    return <Truck size={size} />
  }

  if (
    category.includes("elektrik") ||
    category.includes("ev") ||
    category.includes("elektro")
  ) {
    return <Zap size={size} />
  }

  return <Car size={size} />
}

function KpiCard({
  icon,
  label,
  value,
  sub,
  tone = "default",
}: {
  icon: ReactNode
  label: string
  value: string
  sub: string
  tone?: "default" | "warning" | "accent"
}) {
  const iconWrap =
    tone === "warning"
      ? "bg-red-50 text-red-600"
      : tone === "accent"
        ? "bg-[#FFBD07]/15 text-[#8a6400]"
        : "bg-[#013C9E]/8 text-[#013C9E]"

  return (
    <div className="flex-1 min-w-[190px] rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div
        className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl ${iconWrap}`}
      >
        {icon}
      </div>

      <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-gray-400">
        {label}
      </p>

      <p className="mb-1 truncate text-2xl font-black leading-tight text-gray-900">
        {value}
      </p>

      <p className="text-xs leading-relaxed text-gray-500">
        {sub}
      </p>
    </div>
  )
}

function UtilizationBar({ value }: { value: number }) {
  const safeValue = Math.min(100, Math.max(0, value))

  return (
    <div className="flex w-full items-center gap-2">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${safeValue}%`,
            backgroundColor: utilBarColor(safeValue),
          }}
        />
      </div>

      <span className="w-10 text-right text-xs font-black text-gray-900">
        {safeValue}%
      </span>
    </div>
  )
}

function FilterSelect({
  icon,
  value,
  onChange,
  options,
}: {
  icon: ReactNode
  value: string
  onChange: (value: string) => void
  options: string[]
}) {
  return (
    <div className="relative flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2">
      <span className="text-gray-400">{icon}</span>

      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="cursor-pointer appearance-none bg-transparent pr-5 text-sm font-semibold text-gray-700 outline-none"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>

      <ChevronDown
        size={13}
        className="pointer-events-none absolute right-2.5 text-gray-400"
      />
    </div>
  )
}

/* ============================================================
   MAIN PAGE
============================================================ */

export default function FleetUtilizationPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [bookings, setBookings] = useState<BookingRecord[]>([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const requestIdRef = useRef(0)

  const [asOf, setAsOf] = useState<Date>(() => new Date())

  const [periode, setPeriode] = useState<Periode>("Bulan Ini")
  const [divisi, setDivisi] = useState("Semua")
  const [kategori, setKategori] = useState("Semua")
  const [status, setStatus] = useState<"Semua" | VehicleStatus>("Semua")
  const [search, setSearch] = useState("")
  const [sortDesc, setSortDesc] = useState(true)

  /* ==========================================================
     FETCH DATA
  ========================================================== */

  const fetchData = useCallback(async (showLoading = false) => {
    const requestId = ++requestIdRef.current

    if (showLoading) {
      setLoading(true)
    }

    try {
      const [vehicleResponse, bookingResponse] = await Promise.all([
        getVehicles(),
        getAllBookings({ status: "disetujui" }),
      ])

      if (requestId !== requestIdRef.current) {
        return
      }

      setVehicles(vehicleResponse ?? [])
      setBookings((bookingResponse.data ?? []) as BookingRecord[])
      setAsOf(new Date())
      setError(null)
    } catch (fetchError) {
      console.error(
        "Failed to load fleet utilization data:",
        fetchError,
      )

      if (requestId !== requestIdRef.current) {
        return
      }

      setError(
        "Gagal memuat data utilisasi armada. Periksa koneksi Anda dan coba lagi.",
      )
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
  const controller = new AbortController()

  const timer = window.setTimeout(() => {
    void fetchData()
  }, 0)

  return () => {
    window.clearTimeout(timer)
    controller.abort()
    requestIdRef.current += 1
  }
}, [fetchData])

  const handleRefresh = useCallback(() => {
    void fetchData(true)
  }, [fetchData])

  /* ==========================================================
     DATE RANGE
  ========================================================== */

  const rangeDays = PERIODE_HARI[periode]

  const rangeEnd = useMemo(
    () => endOfDay(asOf),
    [asOf],
  )

  const rangeStart = useMemo(
    () => startOfDay(addDays(asOf, -(rangeDays - 1))),
    [asOf, rangeDays],
  )

  /* ==========================================================
     DYNAMIC FILTER OPTIONS
  ========================================================== */

  const kategoriOptions = useMemo(() => {
    const categories = vehicles
      .map((vehicle) => vehicle.jenis_kendaraan)
      .filter((value): value is string => Boolean(value))

    return [
      "Semua",
      ...Array.from(new Set(categories)).sort((a, b) =>
        a.localeCompare(b, "id"),
      ),
    ]
  }, [vehicles])

  const divisiOptions = useMemo(() => {
    const divisions = bookings
      .map((booking) => booking.unit_kerja)
      .filter((value): value is string => Boolean(value))

    return [
      "Semua",
      ...Array.from(new Set(divisions)).sort((a, b) =>
        a.localeCompare(b, "id"),
      ),
    ]
  }, [bookings])

  /* ==========================================================
     FILTER BOOKINGS BY DATE AND DIVISION
  ========================================================== */

  const bookingsInScope = useMemo(() => {
    return bookings.filter((booking) => {
      const { start, end } = getBookingDates(booking)

      if (!start || !end) {
        return false
      }

      const overlaps =
        startOfDay(start) <= rangeEnd &&
        endOfDay(end) >= rangeStart

      const matchesDivision =
        divisi === "Semua" ||
        booking.unit_kerja === divisi

      return overlaps && matchesDivision
    })
  }, [bookings, rangeStart, rangeEnd, divisi])

  /* ==========================================================
     AGGREGATE UTILIZATION BY VEHICLE
  ========================================================== */

  const utilizationByVehicleId = useMemo(() => {
    const map = new Map<number, BookingAggregate>()

    for (const booking of bookingsInScope) {
      const vehicleId =
        booking.vehicle_id ??
        booking.vehicle?.id

      if (vehicleId == null) {
        continue
      }

      const { start, end } = getBookingDates(booking)

      if (!start || !end) {
        continue
      }

      const duration = getOverlappingDuration(
        start,
        end,
        rangeStart,
        rangeEnd,
      )

      if (duration <= 0) {
        continue
      }

      const entry = map.get(vehicleId) ?? {
        trip: 0,
        hariPakai: 0,
        lastDate: null,
        divisiCount: {},
      }

      entry.trip += 1
      entry.hariPakai += duration

      const clippedEnd = new Date(
        Math.min(endOfDay(end).getTime(), rangeEnd.getTime()),
      )

      if (
        !entry.lastDate ||
        clippedEnd > entry.lastDate
      ) {
        entry.lastDate = clippedEnd
      }

      if (booking.unit_kerja) {
        entry.divisiCount[booking.unit_kerja] =
          (entry.divisiCount[booking.unit_kerja] ?? 0) + 1
      }

      map.set(vehicleId, entry)
    }

    return map
  }, [bookingsInScope, rangeStart, rangeEnd])

  /* ==========================================================
     VEHICLE UTILIZATION
  ========================================================== */

  const utilization = useMemo<VehicleUtilization[]>(() => {
    const normalizedSearch = search.trim().toLowerCase()

    return vehicles
      .filter((vehicle) => {
        const matchesCategory =
          kategori === "Semua" ||
          vehicle.jenis_kendaraan === kategori

        const matchesStatus =
          status === "Semua" ||
          vehicle.status_ketersediaan === status

        const searchableText = [
          vehicle.nama_kendaraan,
          vehicle.nomor_polisi,
          vehicle.jenis_kendaraan,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()

        const matchesSearch =
          !normalizedSearch ||
          searchableText.includes(normalizedSearch)

        return (
          matchesCategory &&
          matchesStatus &&
          matchesSearch
        )
      })
      .map((vehicle) => {
        const aggregate = utilizationByVehicleId.get(vehicle.id)

        const totalTrip = aggregate?.trip ?? 0
        const totalHariPakai = aggregate?.hariPakai ?? 0

        const utilizationPercentage = Math.min(
          100,
          Math.round((totalHariPakai / rangeDays) * 100),
        )

        const daysUnused = aggregate?.lastDate
          ? daysSince(aggregate.lastDate, asOf)
          : null

        let mainDivision = "-"
        let otherDivisionCount = 0

        if (
          aggregate &&
          Object.keys(aggregate.divisiCount).length > 0
        ) {
          const sortedDivisions = Object.entries(
            aggregate.divisiCount,
          ).sort((a, b) => b[1] - a[1])

          mainDivision = sortedDivisions[0][0]
          otherDivisionCount = sortedDivisions.length - 1
        }

        return {
          vehicle,
          total_trip: totalTrip,
          total_hari_pakai: totalHariPakai,
          utilisasi_persen: utilizationPercentage,
          prioritas: prioritasFromUtilisasi(utilizationPercentage),
          hari_tidak_terpakai: daysUnused,
          divisi_utama: mainDivision,
          divisi_lain_count: otherDivisionCount,
        }
      })
  }, [
    vehicles,
    kategori,
    status,
    search,
    utilizationByVehicleId,
    rangeDays,
    asOf,
  ])

  /* ==========================================================
     SORTING
  ========================================================== */

  const sorted = useMemo(
    () =>
      [...utilization].sort((a, b) =>
        sortDesc
          ? b.utilisasi_persen - a.utilisasi_persen
          : a.utilisasi_persen - b.utilisasi_persen,
      ),
    [utilization, sortDesc],
  )

  /* ==========================================================
     KPI DATA
  ========================================================== */

  const rataRataUtilisasi = useMemo(() => {
    if (utilization.length === 0) {
      return 0
    }

    const total = utilization.reduce(
      (sum, item) => sum + item.utilisasi_persen,
      0,
    )

    return round1(total / utilization.length)
  }, [utilization])

  const palingSeringDigunakan = useMemo(() => {
    if (utilization.length === 0) {
      return null
    }

    return [...utilization].sort(
      (a, b) => b.total_trip - a.total_trip,
    )[0]
  }, [utilization])

  const prioritasTertinggi = useMemo(() => {
    if (utilization.length === 0) {
      return null
    }

    return [...utilization].sort(
      (a, b) => b.utilisasi_persen - a.utilisasi_persen,
    )[0]
  }, [utilization])

  const underutilized = useMemo(
    () =>
      [...utilization]
        .filter((item) => item.utilisasi_persen < 30)
        .sort(
          (a, b) => a.utilisasi_persen - b.utilisasi_persen,
        ),
    [utilization],
  )

  const sedangDigunakanSekarang = useMemo(
    () =>
      utilization.filter(
        (item) =>
          item.vehicle.status_ketersediaan === "sedang digunakan",
      ).length,
    [utilization],
  )

  /* ==========================================================
     TOP 10 CHART
  ========================================================== */

  const top10Chart = useMemo(
    () =>
      [...utilization]
        .sort(
          (a, b) =>
            b.utilisasi_persen - a.utilisasi_persen,
        )
        .slice(0, 10)
        .map((item) => ({
          name:
            item.vehicle.nama_kendaraan.length > 16
              ? `${item.vehicle.nama_kendaraan.slice(0, 15)}…`
              : item.vehicle.nama_kendaraan,
          utilisasi: item.utilisasi_persen,
        })),
    [utilization],
  )

  /* ==========================================================
     MONTHLY TREND
  ========================================================== */

  const trendChart = useMemo(() => {
    const vehicleIds = new Set(
      utilization.map((item) => item.vehicle.id),
    )

    const months: Array<{
      key: string
      label: string
    }> = []

    const cursor = new Date(asOf)
    cursor.setDate(1)
    cursor.setHours(0, 0, 0, 0)

    for (let index = 5; index >= 0; index -= 1) {
      const date = new Date(cursor)
      date.setMonth(date.getMonth() - index)

      months.push({
        key: `${date.getFullYear()}-${date.getMonth()}`,
        label: BULAN_ID[date.getMonth()],
      })
    }

    const counts: Record<string, number> = {}

    for (const booking of bookings) {
      const vehicleId =
        booking.vehicle_id ??
        booking.vehicle?.id

      if (
        vehicleId == null ||
        !vehicleIds.has(vehicleId)
      ) {
        continue
      }

      if (
        divisi !== "Semua" &&
        booking.unit_kerja !== divisi
      ) {
        continue
      }

      const { start } = getBookingDates(booking)

      if (!start) {
        continue
      }

      const key = `${start.getFullYear()}-${start.getMonth()}`

      counts[key] = (counts[key] ?? 0) + 1
    }

    return months.map((month) => ({
      bulan: month.label,
      totalTrip: counts[month.key] ?? 0,
    }))
  }, [bookings, utilization, asOf, divisi])

  /* ==========================================================
     USAGE HISTORY
  ========================================================== */

  const usageLog = useMemo<UsageLogItem[]>(() => {
    const vehicleMap = new Map(
      vehicles.map((vehicle) => [vehicle.id, vehicle]),
    )

    return [...bookingsInScope]
      .filter((booking) => {
        const vehicleId =
          booking.vehicle_id ??
          booking.vehicle?.id

        return (
          vehicleId != null &&
          vehicleMap.has(vehicleId)
        )
      })
      .sort((a, b) => {
        const dateA = getBookingDates(a).start
        const dateB = getBookingDates(b).start

        return (
          (dateB?.getTime() ?? 0) -
          (dateA?.getTime() ?? 0)
        )
      })
      .slice(0, 10)
      .map((booking) => {
        const vehicleId =
          booking.vehicle_id ??
          booking.vehicle?.id

        const vehicle =
          vehicleId != null
            ? vehicleMap.get(vehicleId)
            : undefined

        const { start, end } = getBookingDates(booking)

        const duration =
          start && end
            ? getOverlappingDuration(
                start,
                end,
                rangeStart,
                rangeEnd,
              )
            : 0

        return {
          id: booking.id,
          tanggal: start ? formatDateID(start) : "-",
          kendaraan:
            vehicle?.nama_kendaraan ??
            booking.vehicle?.nama_kendaraan ??
            "Kendaraan tidak diketahui",
          nomor_polisi:
            vehicle?.nomor_polisi ??
            booking.vehicle?.nomor_polisi ??
            "-",
          peminjam: booking.nama ?? "-",
          divisi: booking.unit_kerja ?? "-",
          tujuan:
            booking.keperluan ??
            booking.tujuan ??
            "-",
          durasi_hari: duration,
        }
      })
  }, [
    bookingsInScope,
    vehicles,
    rangeStart,
    rangeEnd,
  ])

  /* ==========================================================
     LOADING STATE
  ========================================================== */

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{
              duration: 1,
              repeat: Infinity,
              ease: "linear",
            }}
          >
            <RefreshCw className="h-10 w-10 text-[#013C9E]" />
          </motion.div>

          <p className="text-sm font-medium text-gray-400">
            Memuat data utilisasi armada...
          </p>
        </div>
      </div>
    )
  }

  /* ==========================================================
     ERROR STATE
  ========================================================== */

  if (error) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-4 px-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
          <AlertTriangle size={22} />
        </div>

        <p className="max-w-sm text-center text-sm text-gray-500">
          {error}
        </p>

        <button
          type="button"
          onClick={handleRefresh}
          className="flex items-center gap-2 rounded-xl bg-[#013C9E] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#012f80]"
        >
          <RefreshCw size={15} />
          Coba Lagi
        </button>
      </div>
    )
  }

  /* ============================================================
     MAIN UI
  ============================================================ */

  return (
    <div className="w-full space-y-8 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">

      {/* HEADER */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#003F88]">
            <span>Dashboard</span>
            <span className="text-gray-300">›</span>
            <span>Jenis Kendaraan</span>
          </div>

          <h1 className="text-2xl font-black text-gray-900 sm:text-3xl">
            Utilisasi Armada Kendaraan
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-gray-500">
            Status ketersediaan kendaraan saat ini beserta riwayat
            penggunaannya berdasarkan data booking yang telah
            disetujui. Pantau kendaraan yang sedang digunakan,
            tingkat utilisasi, dan aset yang jarang dipakai.
          </p>

          <p className="mt-2 text-xs text-gray-400">
            Pembaruan data: {asOf.toLocaleString("id-ID")}
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          className="flex shrink-0 items-center gap-2 rounded-xl bg-[#013C9E] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#012f80]"
        >
          <RefreshCw size={15} />
          Refresh Data
        </button>
      </div>

      {/* FILTER BAR */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex flex-wrap items-center gap-3 rounded-2xl border border-gray-200 bg-white px-4 py-4 shadow-sm sm:px-5"
      >
        <div className="mr-1 flex items-center gap-1.5 text-gray-400">
          <Filter size={14} />
          <span className="text-[11px] font-bold uppercase tracking-widest">
            Filter
          </span>
        </div>

        <FilterSelect
          icon={<Calendar size={14} />}
          value={periode}
          onChange={(value) => setPeriode(value as Periode)}
          options={PERIODE_LIST}
        />

        <FilterSelect
          icon={<Building2 size={14} />}
          value={divisi}
          onChange={setDivisi}
          options={divisiOptions}
        />

        <FilterSelect
          icon={<Layers size={14} />}
          value={kategori}
          onChange={setKategori}
          options={kategoriOptions}
        />

        <FilterSelect
          icon={<Activity size={14} />}
          value={status}
          onChange={(value) =>
            setStatus(value as "Semua" | VehicleStatus)
          }
          options={STATUS_LIST}
        />

        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 sm:ml-auto sm:max-w-[280px]">
          <Search size={14} className="shrink-0 text-gray-400" />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari kendaraan, plat, atau jenis..."
            className="w-full min-w-0 bg-transparent text-sm text-gray-700 outline-none placeholder:text-gray-400"
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Hapus pencarian"
              className="shrink-0 text-xs font-semibold text-gray-400 hover:text-gray-700"
            >
              Hapus
            </button>
          )}
        </div>
      </motion.div>

      {/* KPI CARDS */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.05 }}
        className="flex flex-wrap gap-4 lg:gap-5"
      >
        <KpiCard
          icon={<Activity size={18} />}
          label="Sedang Digunakan Saat Ini"
          value={`${sedangDigunakanSekarang} Unit`}
          sub={`Status ketersediaan · dari ${utilization.length} kendaraan sesuai filter`}
        />

        <KpiCard
          icon={<Gauge size={18} />}
          label="Rata-rata Utilisasi"
          value={`${rataRataUtilisasi}%`}
          sub={`Dari ${utilization.length} kendaraan · periode ${periode.toLowerCase()}`}
        />

        <KpiCard
          icon={<Award size={18} />}
          label="Paling Sering Digunakan"
          value={
            palingSeringDigunakan
              ? palingSeringDigunakan.vehicle.nama_kendaraan
              : "-"
          }
          sub={
            palingSeringDigunakan
              ? `${palingSeringDigunakan.total_trip} booking disetujui pada periode ini`
              : "Belum ada data booking"
          }
          tone="accent"
        />

        <KpiCard
          icon={<TrendingUp size={18} />}
          label="Prioritas Operasional Tertinggi"
          value={
            prioritasTertinggi
              ? prioritasTertinggi.vehicle.nama_kendaraan
              : "-"
          }
          sub={
            prioritasTertinggi
              ? `Utilisasi ${prioritasTertinggi.utilisasi_persen}% · ${prioritasTertinggi.divisi_utama}`
              : "Belum ada data booking"
          }
        />

        <KpiCard
          icon={<AlertTriangle size={18} />}
          label="Kendaraan Underutilized"
          value={`${underutilized.length} Unit`}
          sub="Utilisasi di bawah 30% pada periode ini"
          tone="warning"
        />
      </motion.div>

      {/* FEATURE CARDS */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="flex flex-wrap gap-5"
      >
        {palingSeringDigunakan && (
          <div className="relative min-w-[280px] flex-1 overflow-hidden rounded-2xl bg-[#013C9E] p-6 text-white shadow-lg">
            <div className="pointer-events-none absolute right-4 top-4 select-none opacity-10">
              <Award size={110} strokeWidth={1} />
            </div>

            <span className="relative z-10 text-[10px] font-black uppercase tracking-widest text-[#FFBD07]">
              Paling Sering Digunakan
            </span>

            <h3 className="relative z-10 mb-1 mt-2 text-xl font-black">
              {palingSeringDigunakan.vehicle.nama_kendaraan}
            </h3>

            <p className="relative z-10 mb-5 text-sm text-blue-200">
              {palingSeringDigunakan.vehicle.nomor_polisi}
              {" · "}
              {palingSeringDigunakan.divisi_utama}
              {palingSeringDigunakan.divisi_lain_count > 0
                ? ` +${palingSeringDigunakan.divisi_lain_count} divisi lain`
                : ""}
            </p>

            <div className="relative z-10 grid grid-cols-3 gap-3">
              <div className="border-t border-white/10 pt-3">
                <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-blue-200">
                  Booking
                </p>
                <p className="text-lg font-black">
                  {palingSeringDigunakan.total_trip}
                </p>
              </div>

              <div className="border-t border-white/10 pt-3">
                <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-blue-200">
                  Hari Pakai
                </p>
                <p className="text-lg font-black">
                  {palingSeringDigunakan.total_hari_pakai}
                </p>
              </div>

              <div className="border-t border-white/10 pt-3">
                <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-blue-200">
                  Utilisasi
                </p>
                <p className="text-lg font-black">
                  {palingSeringDigunakan.utilisasi_persen}%
                </p>
              </div>
            </div>
          </div>
        )}

        {prioritasTertinggi && (
          <div className="relative min-w-[280px] flex-1 overflow-hidden rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="pointer-events-none absolute right-4 top-4 select-none text-[#013C9E] opacity-[0.07]">
              <TrendingUp size={110} strokeWidth={1} />
            </div>

            <span className="relative z-10 text-[10px] font-black uppercase tracking-widest text-[#013C9E]">
              Prioritas Operasional Tertinggi
            </span>

            <h3 className="relative z-10 mb-1 mt-2 text-xl font-black text-gray-900">
              {prioritasTertinggi.vehicle.nama_kendaraan}
            </h3>

            <p className="relative z-10 mb-5 text-sm text-gray-500">
              {prioritasTertinggi.vehicle.nomor_polisi}
              {" · "}
              {prioritasTertinggi.vehicle.jenis_kendaraan}
            </p>

            <div className="relative z-10 space-y-3">
              <UtilizationBar
                value={prioritasTertinggi.utilisasi_persen}
              />

              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-md px-2.5 py-1 text-[10px] font-black tracking-wider ${prioritasBadge(prioritasTertinggi.prioritas)}`}
                >
                  PRIORITAS {prioritasTertinggi.prioritas.toUpperCase()}
                </span>

                {(() => {
                  const badge = statusKendaraanBadge(
                    prioritasTertinggi.vehicle.status_ketersediaan,
                  )

                  return (
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[10px] font-black tracking-wider ${badge.bg}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                      {badge.label}
                    </span>
                  )
                })()}
              </div>
            </div>
          </div>
        )}
      </motion.div>

      {/* CHARTS */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.15 }}
        className="flex flex-wrap gap-5"
      >
        {/* TOP 10 UTILIZATION */}
        <div className="min-w-0 flex-1 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:min-w-[340px] sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#013C9E]/8 text-[#013C9E]">
              <Gauge size={16} />
            </div>

            <div>
              <h2 className="text-base font-black text-gray-900">
                10 Kendaraan Utilisasi Tertinggi
              </h2>
              <p className="text-xs text-gray-400">
                Persentase hari terpakai vs. periode {periode.toLowerCase()}
              </p>
            </div>
          </div>

          {top10Chart.length > 0 ? (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={top10Chart}
                  margin={{
                    top: 4,
                    right: 8,
                    bottom: 0,
                    left: -16,
                  }}
                >
                  <CartesianGrid
                    strokeDasharray="4 4"
                    stroke="#F1F5F9"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{
                      fontSize: 10,
                      fontWeight: 600,
                      fill: "#94A3B8",
                    }}
                    interval={0}
                    angle={-30}
                    textAnchor="end"
                    height={60}
                  />

                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{
                      fontSize: 12,
                      fill: "#94A3B8",
                    }}
                    domain={[0, 100]}
                  />

                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#FFFFFF",
                      border: "1px solid #E2E8F0",
                      borderRadius: "12px",
                      boxShadow: "0 8px 24px rgba(0,0,0,0.08)",
                      fontSize: "13px",
                    }}
                    formatter={(value) => [
                      `${Number(value)}%`,
                      "Utilisasi",
                    ]}
                  />

                  <Bar
                    dataKey="utilisasi"
                    radius={[6, 6, 0, 0]}
                  >
                    {top10Chart.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={utilBarColor(entry.utilisasi)}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-72 items-center justify-center text-sm text-gray-400">
              Tidak ada data sesuai filter.
            </div>
          )}
        </div>

        {/* MONTHLY TREND */}
        <div className="min-w-0 flex-1 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:min-w-[340px] sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFBD07]/15 text-[#8a6400]">
              <TrendingUp size={16} />
            </div>

            <div>
              <h2 className="text-base font-black text-gray-900">
                Tren Booking Disetujui
              </h2>
              <p className="text-xs text-gray-400">
                Total booking per bulan, 6 bulan terakhir
              </p>
            </div>
          </div>

          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={trendChart}
                margin={{
                  top: 4,
                  right: 8,
                  bottom: 0,
                  left: -16,
                }}
              >
                <defs>
                  <linearGradient
                    id="fleetTrendFill"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor={BLUE}
                      stopOpacity={0.25}
                    />
                    <stop
                      offset="100%"
                      stopColor={BLUE}
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  strokeDasharray="4 4"
                  stroke="#F1F5F9"
                  vertical={false}
                />

                <XAxis
                  dataKey="bulan"
                  axisLine={false}
                  tickLine={false}
                  tick={{
                    fontSize: 12,
                    fontWeight: 600,
                    fill: "#94A3B8",
                  }}
                />

                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{
                    fontSize: 12,
                    fill: "#94A3B8",
                  }}
                  allowDecimals={false}
                />

                <Tooltip
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    border: "1px solid #E2E8F0",
                    borderRadius: "12px",
                    boxShadow: "0 8px 24px rgba(0,0,0,0.08)",
                    fontSize: "13px",
                  }}
                  formatter={(value) => [
                    `${Number(value)} booking`,
                    "Total",
                  ]}
                />

                <Area
                  type="monotone"
                  dataKey="totalTrip"
                  stroke={BLUE}
                  strokeWidth={2.5}
                  fill="url(#fleetTrendFill)"
                  dot={{
                    fill: "#FFFFFF",
                    strokeWidth: 2.5,
                    stroke: BLUE,
                    r: 4,
                  }}
                  activeDot={{
                    r: 6,
                    fill: YELLOW,
                    strokeWidth: 3,
                    stroke: BLUE,
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </motion.div>

      {/* UNDERUTILIZED ALERT */}
      {underutilized.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="overflow-hidden rounded-2xl border border-red-200 bg-white shadow-sm"
        >
          <div className="flex items-center gap-3 border-b border-red-100 bg-red-50/40 px-5 py-5 sm:px-6">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-100 text-red-600">
              <AlertTriangle size={16} />
            </div>

            <div>
              <h2 className="text-base font-black text-gray-900">
                Kendaraan Underutilized
              </h2>
              <p className="text-xs text-gray-500">
                Utilisasi di bawah 30% pada periode {periode.toLowerCase()}.
                Pertimbangkan realokasi atau evaluasi aset.
              </p>
            </div>
          </div>

          <div className="divide-y divide-gray-50">
            {underutilized.map((item) => {
              const badge = statusKendaraanBadge(
                item.vehicle.status_ketersediaan,
              )

              return (
                <div
                  key={item.vehicle.id}
                  className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-6"
                >
                  <div className="flex min-w-[220px] items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 text-red-500">
                      <KategoriIcon
                        jenis={item.vehicle.jenis_kendaraan}
                        size={15}
                      />
                    </div>

                    <div className="min-w-0">
                      <p className="text-sm font-bold text-gray-900">
                        {item.vehicle.nama_kendaraan}
                      </p>
                      <p className="text-xs text-gray-400">
                        {item.vehicle.nomor_polisi}
                        {" · "}
                        {item.vehicle.jenis_kendaraan}
                      </p>
                    </div>
                  </div>

                  <div className="w-full sm:w-40">
                    <UtilizationBar value={item.utilisasi_persen} />
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-gray-500">
                    <Clock size={13} className="text-gray-400" />
                    {item.hari_tidak_terpakai == null
                      ? "Belum pernah digunakan"
                      : `${item.hari_tidak_terpakai} hari sejak terakhir digunakan`}
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[10px] font-black tracking-wider ${badge.bg}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                    {badge.label}
                  </span>
                </div>
              )
            })}
          </div>
        </motion.div>
      )}

      {/* UTILIZATION TABLE */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.25 }}
        className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-5 sm:px-6">
          <div>
            <h2 className="text-base font-black text-gray-900">
              Ringkasan Utilisasi per Kendaraan
            </h2>
            <p className="mt-1 text-xs text-gray-400">
              Data penggunaan kendaraan berdasarkan booking yang disetujui.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setSortDesc((current) => !current)}
            className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-bold text-gray-600 transition-colors hover:bg-gray-100"
          >
            {sortDesc ? (
              <TrendingDown size={13} />
            ) : (
              <TrendingUp size={13} />
            )}
            Utilisasi {sortDesc ? "Tertinggi" : "Terendah"}
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                {[
                  "Kendaraan",
                  "Divisi Peminjam",
                  "Booking",
                  "Hari Pakai",
                  "Utilisasi",
                  "Prioritas",
                  "Status",
                ].map((heading) => (
                  <th
                    key={heading}
                    className="px-6 py-3 text-left text-[11px] font-bold uppercase tracking-widest text-gray-400"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-50">
              {sorted.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-6 py-16 text-center text-sm text-gray-400"
                  >
                    Tidak ada kendaraan yang sesuai dengan filter.
                  </td>
                </tr>
              ) : (
                sorted.map((item) => {
                  const badge = statusKendaraanBadge(
                    item.vehicle.status_ketersediaan,
                  )

                  return (
                    <tr
                      key={item.vehicle.id}
                      className="transition-colors hover:bg-gray-50/60"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#013C9E]/8 text-[#013C9E]">
                            <KategoriIcon
                              jenis={item.vehicle.jenis_kendaraan}
                              size={15}
                            />
                          </div>

                          <div>
                            <p className="font-bold text-gray-900">
                              {item.vehicle.nama_kendaraan}
                            </p>
                            <p className="text-xs text-gray-400">
                              {item.vehicle.nomor_polisi}
                              {" · "}
                              {item.vehicle.jenis_kendaraan}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4 text-sm text-gray-600">
                        <p className="font-semibold text-gray-700">
                          {item.divisi_utama}
                        </p>

                        {item.divisi_lain_count > 0 && (
                          <p className="text-xs text-gray-400">
                            +{item.divisi_lain_count} divisi lain
                          </p>
                        )}
                      </td>

                      <td className="px-6 py-4 font-black text-gray-900">
                        {item.total_trip}
                      </td>

                      <td className="px-6 py-4 text-gray-600">
                        {item.total_hari_pakai} hari
                      </td>

                      <td className="w-44 px-6 py-4">
                        <UtilizationBar
                          value={item.utilisasi_persen}
                        />
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`rounded-md px-2.5 py-1 text-[10px] font-black tracking-wider ${prioritasBadge(item.prioritas)}`}
                        >
                          {item.prioritas.toUpperCase()}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[10px] font-black tracking-wider ${badge.bg}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                          {badge.label}
                        </span>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {sorted.length > 0 && (
          <div className="border-t border-gray-100 bg-gray-50/40 px-5 py-4 sm:px-6">
            <p className="text-xs text-gray-400">
              Menampilkan{" "}
              <span className="font-bold text-gray-700">
                {sorted.length}
              </span>{" "}
              dari{" "}
              <span className="font-bold text-gray-700">
                {vehicles.length}
              </span>{" "}
              kendaraan terdaftar · Periode{" "}
              <span className="font-bold text-gray-700">
                {periode}
              </span>
            </p>
          </div>
        )}
      </motion.div>

      {/* USAGE HISTORY */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.3 }}
        className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
      >
        <div className="flex items-center gap-3 border-b border-gray-100 px-5 py-5 sm:px-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#013C9E]/8 text-[#013C9E]">
            <Clock size={16} />
          </div>

          <div>
            <h2 className="text-base font-black text-gray-900">
              Riwayat Penggunaan Terbaru
            </h2>
            <p className="text-xs text-gray-400">
              10 booking disetujui terakhir pada periode {periode.toLowerCase()}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                {[
                  "Tanggal",
                  "Kendaraan",
                  "Divisi",
                  "Tujuan",
                  "Durasi",
                ].map((heading) => (
                  <th
                    key={heading}
                    className="px-6 py-3 text-left text-[11px] font-bold uppercase tracking-widest text-gray-400"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-50">
              {usageLog.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-16 text-center text-sm text-gray-400"
                  >
                    Belum ada riwayat booking pada periode ini.
                  </td>
                </tr>
              ) : (
                usageLog.map((item) => (
                  <tr
                    key={item.id}
                    className="transition-colors hover:bg-gray-50/60"
                  >
                    <td className="whitespace-nowrap px-6 py-4 text-gray-500">
                      {item.tanggal}
                    </td>

                    <td className="px-6 py-4">
                      <p className="font-bold text-gray-900">
                        {item.kendaraan}
                      </p>
                      <p className="font-mono text-xs text-gray-400">
                        {item.nomor_polisi}
                      </p>
                    </td>

                    <td className="px-6 py-4 text-gray-600">
                      {item.divisi}
                    </td>

                    <td className="max-w-[280px] px-6 py-4 text-gray-600">
                      <p className="line-clamp-2">
                        {item.tujuan}
                      </p>
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 font-black text-gray-900">
                      {item.durasi_hari} hari
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  )
}
