"use client"

import { useEffect, useMemo, useState, useCallback, JSX } from "react"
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

/* ═══════════════════════════════════════════════════════════════
   NOTE ON DATA SHAPE
   ───────────────────────────────────────────────────────────────
   This page reads live data from getVehicles() and getAllBookings().
   `Vehicle` matches types/vehicle.ts exactly (id, nama_kendaraan,
   jenis_kendaraan, warna_kendaraan, nomor_polisi, bahan_bakar,
   kapasitas_penumpang, status_ketersediaan, created_at, updated_at).

   `Booking` is imported from types/booking.ts, but that file wasn't
   shared, so a few fields below are accessed via the local
   `BookingRecord` extension (nrp, nama, unit_kerja, keperluan,
   tanggal_pinjam, tanggal_kembali, vehicle_id, vehicle). These names
   were inferred directly from booking-service.ts:
     - status is confirmed to be "menunggu" | "disetujui" | "ditolak"
       (see getPendingBookings / approveBooking / rejectBooking)
     - unit_kerja / nrp / nama are confirmed by the getAllBookings
       doc-comment ("search nama/nrp/unit_kerja")
     - tanggal_pinjam / tanggal_kembali are confirmed by
       AvailableVehiclesParams and the original vehicle-page code
       (`b.tanggal_pinjam || b.created_at`)
     - vehicle_id is confirmed by CalendarEvent + getBookingByVehicle
     - `keperluan` (purpose/tujuan) and `vehicle` (loaded relation)
       are the only two genuinely assumed fields — if your actual
       booking.ts uses different names, just tell me and I'll patch it.
   There is no "cabang" (branch) field anywhere in Vehicle or Booking,
   so the branch filter from the earlier mock version has been
   removed rather than faked.
═══════════════════════════════════════════════════════════════ */

type BookingRecord = Booking & {
  id: number
  nrp?: string
  nama?: string
  unit_kerja?: string
  keperluan?: string
  tanggal_pinjam?: string
  tanggal_kembali?: string
  vehicle_id?: number
  vehicle?: Vehicle
  status?: string
  created_at?: string
}

type Periode = "Minggu Ini" | "Bulan Ini" | "3 Bulan" | "Tahun Ini"
type Prioritas = "Tinggi" | "Sedang" | "Rendah"

const PERIODE_LIST: Periode[] = ["Minggu Ini", "Bulan Ini", "3 Bulan", "Tahun Ini"]
const PERIODE_HARI: Record<Periode, number> = {
  "Minggu Ini": 7,
  "Bulan Ini": 30,
  "3 Bulan": 90,
  "Tahun Ini": 365,
}
const STATUS_LIST: ("Semua" | VehicleStatus)[] = ["Semua", "tersedia", "dipinjam"]

const BULAN_ID = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]

/* ─────────────────────────────────────────────────────────────
   Helpers
───────────────────────────────────────────────────────────── */

function parseDate(s?: string): Date | null {
  if (!s) return null
  const d = new Date(s)
  return isNaN(d.getTime()) ? null : d
}

function diffDaysInclusive(start: Date, end: Date): number {
  const ms = end.getTime() - start.getTime()
  return Math.max(1, Math.round(ms / 86400000) + 1)
}

function daysSince(date: Date, now: Date): number {
  return Math.max(0, Math.floor((now.getTime() - date.getTime()) / 86400000))
}

function prioritasFromUtilisasi(u: number): Prioritas {
  if (u >= 70) return "Tinggi"
  if (u >= 40) return "Sedang"
  return "Rendah"
}

function KategoriIcon({ jenis, size = 16 }: { jenis?: string; size?: number }) {
  const j = (jenis || "").toLowerCase()
  if (j.includes("bus") || j.includes("minibus") || j.includes("microbus")) return <Bus size={size} />
  if (j.includes("truk") || j.includes("pickup")) return <Truck size={size} />
  if (j.includes("elektrik") || j.includes("ev") || j.includes("elektro")) return <Zap size={size} />
  return <Car size={size} />
}

function prioritasBadge(p: Prioritas) {
  if (p === "Tinggi") return "bg-[#013C9E]/8 text-[#013C9E] border border-[#013C9E]/20"
  if (p === "Sedang") return "bg-amber-50 text-amber-700 border border-amber-200"
  return "bg-gray-100 text-gray-500 border border-gray-200"
}

function statusKendaraanBadge(s: VehicleStatus) {
  return s === "tersedia"
    ? { bg: "bg-emerald-50 text-emerald-700 border border-emerald-200", dot: "bg-emerald-500", label: "TERSEDIA" }
    : { bg: "bg-blue-50 text-blue-700 border border-blue-200", dot: "bg-blue-500", label: "SEDANG DIGUNAKAN" }
}

function utilBarColor(u: number) {
  if (u >= 70) return "#013C9E"
  if (u >= 40) return "#FFBD07"
  return "#DC2626"
}

function round1(n: number) {
  return Math.round(n * 10) / 10
}

/* ─────────────────────────────────────────────────────────────
   Derived per-vehicle utilization record
───────────────────────────────────────────────────────────── */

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

/* ─────────────────────────────────────────────────────────────
   Small building blocks
───────────────────────────────────────────────────────────── */

function KpiCard({
  icon, label, value, sub, tone = "default",
}: {
  icon: React.ReactNode
  label: string
  value: string
  sub: string
  tone?: "default" | "warning" | "accent"
}) {
  const iconWrap =
    tone === "warning" ? "bg-red-50 text-red-600"
    : tone === "accent" ? "bg-[#FFBD07]/15 text-[#8a6400]"
    : "bg-[#013C9E]/8 text-[#013C9E]"
  return (
    <div className="flex-1 min-w-0 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${iconWrap} mb-4`}>{icon}</div>
      <p className="text-[10px] font-bold tracking-widest text-gray-400 uppercase mb-1">{label}</p>
      <p className="text-2xl font-black text-gray-900 leading-tight mb-1 truncate">{value}</p>
      <p className="text-xs text-gray-500 leading-relaxed">{sub}</p>
    </div>
  )
}

function UtilizationBar({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-2 w-full">
      <div className="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(100, value)}%`, backgroundColor: utilBarColor(value) }} />
      </div>
      <span className="text-xs font-black text-gray-900 w-9 text-right">{value}%</span>
    </div>
  )
}

function FilterSelect({
  icon, value, onChange, options,
}: {
  icon: React.ReactNode
  value: string
  onChange: (v: string) => void
  options: string[]
}) {
  return (
    <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg relative">
      <span className="text-gray-400">{icon}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="bg-transparent text-sm font-semibold text-gray-700 outline-none appearance-none pr-5 cursor-pointer"
      >
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
      <ChevronDown size={13} className="text-gray-400 absolute right-2.5 pointer-events-none" />
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────
   Main Page
───────────────────────────────────────────────────────────── */

export default function FleetUtilizationPage(): JSX.Element {
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [bookings, setBookings] = useState<BookingRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshTick, setRefreshTick] = useState(0)

  const [periode, setPeriode] = useState<Periode>("Bulan Ini")
  const [divisi, setDivisi] = useState("Semua")
  const [kategori, setKategori] = useState("Semua")
  const [status, setStatus] = useState<"Semua" | VehicleStatus>("Semua")
  const [search, setSearch] = useState("")
  const [sortDesc, setSortDesc] = useState(true)

  /* ── Fetch real data: vehicles + approved bookings ──
     No setState call happens synchronously in the effect body — the async
     work starts immediately with `await`, and every state update below
     happens only after that promise settles (in a microtask), which is
     what React's "no setState synchronously in an effect" check expects.
     `loading` itself is never set to true here: it starts true by default
     on mount, and the refresh button sets it explicitly in its own click
     handler (a normal event handler, not an effect) before bumping
     refreshTick. */
  useEffect(() => {
    let ignore = false

    async function load() {
      try {
        const [v, bRes] = await Promise.all([
          getVehicles(),
          getAllBookings({ status: "disetujui" }),
        ])
        if (ignore) return
        setVehicles(v || [])
        setBookings((bRes.data || []) as BookingRecord[])
        setError(null)
      } catch (err) {
        console.error("Failed to load fleet utilization data:", err)
        if (!ignore) setError("Gagal memuat data utilisasi armada. Silakan coba refresh.")
      } finally {
        if (!ignore) setLoading(false)
      }
    }

    load()
    return () => {
      ignore = true
    }
  }, [refreshTick])

  const handleRefresh = useCallback(() => {
    setLoading(true)
    setRefreshTick((t) => t + 1)
  }, [])

  /* ── Dynamic filter option lists, derived from real data ── */
  const kategoriOptions = useMemo(
    () => ["Semua", ...Array.from(new Set(vehicles.map((v) => v.jenis_kendaraan).filter(Boolean))).sort()],
    [vehicles]
  )
  const divisiOptions = useMemo(
    () => ["Semua", ...Array.from(new Set(bookings.map((b) => b.unit_kerja).filter((x): x is string => !!x))).sort()],
    [bookings]
  )

  /* ── Bookings within the selected periode + divisi ── */
  const now = useMemo(() => new Date(), [refreshTick])
  const rangeDays = PERIODE_HARI[periode]
  const rangeStart = useMemo(() => {
    const d = new Date(now)
    d.setDate(d.getDate() - rangeDays)
    return d
  }, [now, rangeDays])

  const bookingsInScope = useMemo(() => {
    return bookings.filter((b) => {
      const start = parseDate(b.tanggal_pinjam) ?? parseDate(b.created_at)
      if (!start) return false
      const inRange = start >= rangeStart && start <= now
      const matchesDivisi = divisi === "Semua" || b.unit_kerja === divisi
      return inRange && matchesDivisi
    })
  }, [bookings, rangeStart, now, divisi])

  /* ── Aggregate bookings into per-vehicle utilization ── */
  const utilizationByVehicleId = useMemo(() => {
    const map = new Map<number, {
      trip: number
      hariPakai: number
      lastDate: Date | null
      divisiCount: Record<string, number>
    }>()

    for (const b of bookingsInScope) {
      const vid = b.vehicle_id ?? b.vehicle?.id
      if (vid == null) continue
      const start = parseDate(b.tanggal_pinjam) ?? parseDate(b.created_at)
      const end = parseDate(b.tanggal_kembali) ?? start
      if (!start) continue
      const durasi = end ? diffDaysInclusive(start, end) : 1

      const entry = map.get(vid) ?? { trip: 0, hariPakai: 0, lastDate: null, divisiCount: {} }
      entry.trip += 1
      entry.hariPakai += durasi
      if (!entry.lastDate || (end && end > entry.lastDate)) entry.lastDate = end ?? start
      if (b.unit_kerja) entry.divisiCount[b.unit_kerja] = (entry.divisiCount[b.unit_kerja] ?? 0) + 1
      map.set(vid, entry)
    }
    return map
  }, [bookingsInScope])

  /* ── Join vehicles (filtered by kategori/status/search) with utilization ── */
  const utilization: VehicleUtilization[] = useMemo(() => {
    return vehicles
      .filter((v) =>
        (kategori === "Semua" || v.jenis_kendaraan === kategori) &&
        (status === "Semua" || v.status_ketersediaan === status) &&
        (v.nama_kendaraan.toLowerCase().includes(search.toLowerCase()) ||
          v.nomor_polisi.toLowerCase().includes(search.toLowerCase()) ||
          v.jenis_kendaraan.toLowerCase().includes(search.toLowerCase()))
      )
      .map((v) => {
        const agg = utilizationByVehicleId.get(v.id)
        const total_trip = agg?.trip ?? 0
        const total_hari_pakai = agg?.hariPakai ?? 0
        const utilisasi_persen = Math.min(100, Math.round((total_hari_pakai / rangeDays) * 100))
        const hari_tidak_terpakai = agg?.lastDate ? daysSince(agg.lastDate, now) : null

        let divisi_utama = "-"
        let divisi_lain_count = 0
        if (agg && Object.keys(agg.divisiCount).length > 0) {
          const sortedDivisi = Object.entries(agg.divisiCount).sort((a, b) => b[1] - a[1])
          divisi_utama = sortedDivisi[0][0]
          divisi_lain_count = sortedDivisi.length - 1
        }

        return {
          vehicle: v,
          total_trip,
          total_hari_pakai,
          utilisasi_persen,
          prioritas: prioritasFromUtilisasi(utilisasi_persen),
          hari_tidak_terpakai,
          divisi_utama,
          divisi_lain_count,
        }
      })
  }, [vehicles, kategori, status, search, utilizationByVehicleId, rangeDays, now])

  const sorted = useMemo(
    () => [...utilization].sort((a, b) => (sortDesc ? b.utilisasi_persen - a.utilisasi_persen : a.utilisasi_persen - b.utilisasi_persen)),
    [utilization, sortDesc]
  )

  /* ── KPIs ── */
  const rataRataUtilisasi = utilization.length
    ? round1(utilization.reduce((s, u) => s + u.utilisasi_persen, 0) / utilization.length)
    : 0

  const palingSeringDigunakan = utilization.length
    ? [...utilization].sort((a, b) => b.total_trip - a.total_trip)[0]
    : null

  const prioritasTertinggi = utilization.length
    ? [...utilization].sort((a, b) => b.utilisasi_persen - a.utilisasi_persen)[0]
    : null

  const underutilized = useMemo(
    () => [...utilization].filter((u) => u.utilisasi_persen < 30).sort((a, b) => a.utilisasi_persen - b.utilisasi_persen),
    [utilization]
  )

  /* Real-time count, straight from Vehicle.status_ketersediaan — this is the
     live "sedang digunakan sekarang" number, independent from the
     booking-history utilization % calculated above */
  const sedangDigunakanSekarang = useMemo(
    () => utilization.filter((u) => u.vehicle.status_ketersediaan === "dipinjam").length,
    [utilization]
  )

  const top10Chart = useMemo(
    () =>
      [...utilization]
        .sort((a, b) => b.utilisasi_persen - a.utilisasi_persen)
        .slice(0, 10)
        .map((u) => ({
          name: u.vehicle.nama_kendaraan.length > 16 ? u.vehicle.nama_kendaraan.slice(0, 15) + "…" : u.vehicle.nama_kendaraan,
          utilisasi: u.utilisasi_persen,
        })),
    [utilization]
  )

  /* ── Monthly trend (last 6 months, trip count from approved bookings in scope of kategori/divisi/status/search vehicles) ── */
  const trendChart = useMemo(() => {
    const vehicleIds = new Set(utilization.map((u) => u.vehicle.id))
    const months: { key: string; label: string }[] = []
    const cursor = new Date(now)
    cursor.setDate(1)
    for (let i = 5; i >= 0; i--) {
      const d = new Date(cursor)
      d.setMonth(d.getMonth() - i)
      months.push({ key: `${d.getFullYear()}-${d.getMonth()}`, label: BULAN_ID[d.getMonth()] })
    }
    const counts: Record<string, number> = {}
    for (const b of bookings) {
      const vid = b.vehicle_id ?? b.vehicle?.id
      if (vid == null || !vehicleIds.has(vid)) continue
      const start = parseDate(b.tanggal_pinjam) ?? parseDate(b.created_at)
      if (!start) continue
      const key = `${start.getFullYear()}-${start.getMonth()}`
      counts[key] = (counts[key] ?? 0) + 1
    }
    return months.map((m) => ({ bulan: m.label, totalTrip: counts[m.key] ?? 0 }))
  }, [bookings, utilization, now])

  /* ── Usage history: latest approved bookings in scope ── */
  const usageLog = useMemo(() => {
    return [...bookingsInScope]
      .filter((b) => {
        const vid = b.vehicle_id ?? b.vehicle?.id
        return vid != null && vehicles.some((v) => v.id === vid)
      })
      .sort((a, b) => {
        const da = parseDate(a.tanggal_pinjam) ?? parseDate(a.created_at)
        const db = parseDate(b.tanggal_pinjam) ?? parseDate(b.created_at)
        return (db?.getTime() ?? 0) - (da?.getTime() ?? 0)
      })
      .slice(0, 10)
      .map((b) => {
        const vid = b.vehicle_id ?? b.vehicle?.id
        const veh = vehicles.find((v) => v.id === vid)
        const start = parseDate(b.tanggal_pinjam) ?? parseDate(b.created_at)
        const end = parseDate(b.tanggal_kembali) ?? start
        const durasi = start && end ? diffDaysInclusive(start, end) : 1
        return {
          id: b.id,
          tanggal: start ? start.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }) : "-",
          kendaraan: veh?.nama_kendaraan ?? b.vehicle?.nama_kendaraan ?? "Kendaraan tidak diketahui",
          nomor_polisi: veh?.nomor_polisi ?? b.vehicle?.nomor_polisi ?? "-",
          peminjam: b.nama ?? "-",
          divisi: b.unit_kerja ?? "-",
          tujuan: b.keperluan ?? "-",
          durasi_hari: durasi,
        }
      })
  }, [bookingsInScope, vehicles])

  /* ── Loading / error states ── */
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}>
          <RefreshCw className="w-10 h-10 text-[#013C9E]" />
        </motion.div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
        <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
          <AlertTriangle size={22} />
        </div>
        <p className="text-sm text-gray-500 max-w-sm text-center">{error}</p>
        <button
          onClick={handleRefresh}
          className="flex items-center gap-2 px-4 py-2.5 bg-[#013C9E] text-white text-sm font-bold rounded-xl hover:bg-[#012f80] transition-colors"
        >
          <RefreshCw size={15} />
          Coba Lagi
        </button>
      </div>
    )
  }

  return (
    <div className="px-8 py-8 space-y-8 w-full">

      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#003F88] uppercase tracking-wider font-semibold mb-2">
            <span>Dashboard</span>
            <span className="text-gray-300">›</span>
            <span>Jenis Kendaraan</span>
          </div>
          <h1 className="text-2xl font-black text-gray-900">Utilisasi Armada Kendaraan</h1>
          <p className="text-sm text-gray-500 mt-1 max-w-2xl leading-relaxed">
            Status ketersediaan kendaraan saat ini beserta riwayat penggunaannya berdasarkan data booking
            yang telah disetujui — pantau kendaraan yang sedang digunakan, tingkat utilisasi, dan aset
            yang jarang dipakai.
          </p>
        </div>
        <button
          onClick={handleRefresh}
          className="shrink-0 flex items-center gap-2 px-4 py-2.5 bg-[#013C9E] text-white text-sm font-bold rounded-xl hover:bg-[#012f80] transition-colors shadow-sm"
        >
          <RefreshCw size={15} />
          Refresh Data
        </button>
      </div>

      {/* Filter Bar */}
      <motion.div
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}
        className="bg-white rounded-2xl border border-gray-200 shadow-sm px-5 py-4 flex flex-wrap items-center gap-3"
      >
        <div className="flex items-center gap-1.5 text-gray-400 mr-1">
          <Filter size={14} />
          <span className="text-[11px] font-bold tracking-widest uppercase">Filter</span>
        </div>
        <FilterSelect icon={<Calendar size={14} />} value={periode} onChange={(v) => setPeriode(v as Periode)} options={PERIODE_LIST} />
        <FilterSelect icon={<Building2 size={14} />} value={divisi} onChange={setDivisi} options={divisiOptions} />
        <FilterSelect icon={<Layers size={14} />} value={kategori} onChange={setKategori} options={kategoriOptions} />
        <FilterSelect icon={<Activity size={14} />} value={status} onChange={(v) => setStatus(v as "Semua" | VehicleStatus)} options={STATUS_LIST} />

        <div className="ml-auto flex items-center gap-2 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg">
          <Search size={14} className="text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kendaraan, plat, atau jenis..."
            className="bg-transparent text-sm outline-none text-gray-700 placeholder-gray-400 w-56"
          />
        </div>
      </motion.div>

      {/* KPI Cards */}
      <motion.div
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.05 }}
        className="flex gap-5 flex-wrap"
      >
        <KpiCard
          icon={<Activity size={18} />}
          label="Sedang Digunakan Saat Ini"
          value={`${sedangDigunakanSekarang} Unit`}
          sub={`Status real-time · dari ${utilization.length} kendaraan terdaftar`}
        />
        <KpiCard
          icon={<Gauge size={18} />}
          label="Rata-rata Utilisasi"
          value={`${rataRataUtilisasi}%`}
          sub={`Dihitung dari ${utilization.length} kendaraan · periode ${periode.toLowerCase()}`}
        />
        <KpiCard
          icon={<Award size={18} />}
          label="Paling Sering Digunakan"
          value={palingSeringDigunakan ? palingSeringDigunakan.vehicle.nama_kendaraan : "-"}
          sub={palingSeringDigunakan ? `${palingSeringDigunakan.total_trip} booking disetujui pada periode ini` : "Belum ada data booking"}
          tone="accent"
        />
        <KpiCard
          icon={<TrendingUp size={18} />}
          label="Prioritas Operasional Tertinggi"
          value={prioritasTertinggi ? prioritasTertinggi.vehicle.nama_kendaraan : "-"}
          sub={prioritasTertinggi ? `Utilisasi ${prioritasTertinggi.utilisasi_persen}% · ${prioritasTertinggi.divisi_utama}` : "Belum ada data booking"}
        />
        <KpiCard
          icon={<AlertTriangle size={18} />}
          label="Kendaraan Underutilized"
          value={`${underutilized.length} Unit`}
          sub="Utilisasi di bawah 30% pada periode ini — perlu ditinjau"
          tone="warning"
        />
      </motion.div>

      {/* Top Used / Highest Priority Feature Cards */}
      <motion.div
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }}
        className="flex gap-5 flex-wrap"
      >
        {palingSeringDigunakan && (
          <div className="flex-1 min-w-[300px] rounded-2xl bg-[#013C9E] text-white p-6 shadow-lg relative overflow-hidden">
            <div className="absolute right-4 top-4 opacity-10 select-none pointer-events-none">
              <Award size={110} strokeWidth={1} />
            </div>
            <span className="relative z-10 text-[10px] font-black tracking-widest text-[#FFBD07] uppercase">Paling Sering Digunakan</span>
            <h3 className="relative z-10 text-xl font-black mt-2 mb-1">{palingSeringDigunakan.vehicle.nama_kendaraan}</h3>
            <p className="relative z-10 text-sm text-blue-200 mb-5">{palingSeringDigunakan.vehicle.nomor_polisi} · {palingSeringDigunakan.divisi_utama}{palingSeringDigunakan.divisi_lain_count > 0 ? ` +${palingSeringDigunakan.divisi_lain_count} divisi lain` : ""}</p>
            <div className="relative z-10 grid grid-cols-3 gap-3">
              <div className="border-t border-white/10 pt-3">
                <p className="text-[10px] text-blue-200 uppercase font-bold tracking-widest mb-1">Booking</p>
                <p className="text-lg font-black">{palingSeringDigunakan.total_trip}</p>
              </div>
              <div className="border-t border-white/10 pt-3">
                <p className="text-[10px] text-blue-200 uppercase font-bold tracking-widest mb-1">Hari Pakai</p>
                <p className="text-lg font-black">{palingSeringDigunakan.total_hari_pakai}</p>
              </div>
              <div className="border-t border-white/10 pt-3">
                <p className="text-[10px] text-blue-200 uppercase font-bold tracking-widest mb-1">Utilisasi</p>
                <p className="text-lg font-black">{palingSeringDigunakan.utilisasi_persen}%</p>
              </div>
            </div>
          </div>
        )}

        {prioritasTertinggi && (
          <div className="flex-1 min-w-[300px] rounded-2xl border border-gray-200 bg-white p-6 shadow-sm relative overflow-hidden">
            <div className="absolute right-4 top-4 opacity-[0.07] select-none pointer-events-none text-[#013C9E]">
              <TrendingUp size={110} strokeWidth={1} />
            </div>
            <span className="relative z-10 text-[10px] font-black tracking-widest text-[#013C9E] uppercase">Prioritas Operasional Tertinggi</span>
            <h3 className="relative z-10 text-xl font-black text-gray-900 mt-2 mb-1">{prioritasTertinggi.vehicle.nama_kendaraan}</h3>
            <p className="relative z-10 text-sm text-gray-500 mb-5">{prioritasTertinggi.vehicle.nomor_polisi} · {prioritasTertinggi.vehicle.jenis_kendaraan}</p>
            <div className="relative z-10 space-y-3">
              <UtilizationBar value={prioritasTertinggi.utilisasi_persen} />
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`text-[10px] font-black tracking-wider px-2.5 py-1 rounded-md ${prioritasBadge(prioritasTertinggi.prioritas)}`}>
                  PRIORITAS {prioritasTertinggi.prioritas.toUpperCase()}
                </span>
                <span className={`inline-flex items-center gap-1.5 text-[10px] font-black tracking-wider px-2.5 py-1 rounded-md ${statusKendaraanBadge(prioritasTertinggi.vehicle.status_ketersediaan).bg}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${statusKendaraanBadge(prioritasTertinggi.vehicle.status_ketersediaan).dot}`} />
                  {statusKendaraanBadge(prioritasTertinggi.vehicle.status_ketersediaan).label}
                </span>
              </div>
            </div>
          </div>
        )}
      </motion.div>

      {/* Charts */}
      <motion.div
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.15 }}
        className="flex gap-5 flex-wrap"
      >
        {/* Bar chart: top 10 utilization */}
        <div className="flex-1 min-w-[360px] bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-9 h-9 rounded-xl bg-[#013C9E]/8 flex items-center justify-center text-[#013C9E]">
              <Gauge size={16} />
            </div>
            <div>
              <h2 className="text-base font-black text-gray-900">10 Kendaraan Utilisasi Tertinggi</h2>
              <p className="text-xs text-gray-400">Persentase hari terpakai vs. periode {periode.toLowerCase()}</p>
            </div>
          </div>
          {top10Chart.length > 0 ? (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={top10Chart} margin={{ top: 4, right: 8, bottom: 0, left: -16 }}>
                  <CartesianGrid strokeDasharray="4 4" stroke="#F1F5F9" vertical={false} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 600, fill: "#94A3B8" }} interval={0} angle={-30} textAnchor="end" height={60} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#94A3B8" }} domain={[0, 100]} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: "12px", boxShadow: "0 8px 24px rgba(0,0,0,0.08)", fontSize: "13px" }}
                    formatter={(value: number) => [`${value}%`, "Utilisasi"]}
                  />
                  <Bar dataKey="utilisasi" radius={[6, 6, 0, 0]}>
                    {top10Chart.map((entry, i) => (
                      <Cell key={i} fill={utilBarColor(entry.utilisasi)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-72 flex items-center justify-center text-gray-400 text-sm">Tidak ada data sesuai filter.</div>
          )}
        </div>

        {/* Trend chart */}
        <div className="flex-1 min-w-[360px] bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-9 h-9 rounded-xl bg-[#FFBD07]/15 flex items-center justify-center text-[#8a6400]">
              <TrendingUp size={16} />
            </div>
            <div>
              <h2 className="text-base font-black text-gray-900">Tren Booking Disetujui</h2>
              <p className="text-xs text-gray-400">Total booking per bulan, 6 bulan terakhir</p>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendChart} margin={{ top: 4, right: 8, bottom: 0, left: -16 }}>
                <defs>
                  <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#013C9E" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#013C9E" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="4 4" stroke="#F1F5F9" vertical={false} />
                <XAxis dataKey="bulan" axisLine={false} tickLine={false} tick={{ fontSize: 12, fontWeight: 600, fill: "#94A3B8" }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#94A3B8" }} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: "12px", boxShadow: "0 8px 24px rgba(0,0,0,0.08)", fontSize: "13px" }}
                  formatter={(value: number) => [`${value} booking`, "Total"]}
                />
                <Area type="monotone" dataKey="totalTrip" stroke="#013C9E" strokeWidth={2.5} fill="url(#trendFill)" dot={{ fill: "#FFFFFF", strokeWidth: 2.5, stroke: "#013C9E", r: 4 }} activeDot={{ r: 6, fill: "#FFBD07", strokeWidth: 3, stroke: "#013C9E" }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </motion.div>

      {/* Underutilized alert section */}
      {underutilized.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.2 }}
          className="bg-white rounded-2xl border border-red-200 shadow-sm overflow-hidden"
        >
          <div className="flex items-center gap-3 px-6 py-5 border-b border-red-100 bg-red-50/40">
            <div className="w-9 h-9 rounded-xl bg-red-100 flex items-center justify-center text-red-600">
              <AlertTriangle size={16} />
            </div>
            <div>
              <h2 className="text-base font-black text-gray-900">Kendaraan Underutilized</h2>
              <p className="text-xs text-gray-500">Utilisasi di bawah 30% pada periode {periode.toLowerCase()} — pertimbangkan realokasi atau evaluasi aset</p>
            </div>
          </div>
          <div className="divide-y divide-gray-50">
            {underutilized.map((u) => (
              <div key={u.vehicle.id} className="flex items-center justify-between px-6 py-4 gap-4 flex-wrap">
                <div className="flex items-center gap-3 min-w-[220px]">
                  <div className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center text-red-500">
                    <KategoriIcon jenis={u.vehicle.jenis_kendaraan} size={15} />
                  </div>
                  <div>
                    <p className="font-bold text-gray-900 text-sm">{u.vehicle.nama_kendaraan}</p>
                    <p className="text-xs text-gray-400">{u.vehicle.nomor_polisi} · {u.vehicle.jenis_kendaraan}</p>
                  </div>
                </div>
                <div className="w-40"><UtilizationBar value={u.utilisasi_persen} /></div>
                <div className="flex items-center gap-1.5 text-xs text-gray-500">
                  <Clock size={13} className="text-gray-400" />
                  {u.hari_tidak_terpakai == null ? "Belum pernah digunakan" : `${u.hari_tidak_terpakai} hari sejak terakhir digunakan`}
                </div>
                <span className={`inline-flex items-center gap-1.5 text-[10px] font-black tracking-wider px-2.5 py-1 rounded-md ${statusKendaraanBadge(u.vehicle.status_ketersediaan).bg}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${statusKendaraanBadge(u.vehicle.status_ketersediaan).dot}`} />
                  {statusKendaraanBadge(u.vehicle.status_ketersediaan).label}
                </span>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Detailed utilization table */}
      <motion.div
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.25 }}
        className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <h2 className="text-base font-black text-gray-900">Ringkasan Utilisasi per Kendaraan</h2>
          <button
            onClick={() => setSortDesc((s) => !s)}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-gray-50 border border-gray-200 text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
          >
            {sortDesc ? <TrendingDown size={13} /> : <TrendingUp size={13} />}
            Urutkan Utilisasi {sortDesc ? "Tertinggi" : "Terendah"}
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left px-6 py-3 text-[11px] font-bold tracking-widest text-gray-400 uppercase">Kendaraan</th>
                <th className="text-left px-6 py-3 text-[11px] font-bold tracking-widest text-gray-400 uppercase">Divisi Peminjam</th>
                <th className="text-left px-6 py-3 text-[11px] font-bold tracking-widest text-gray-400 uppercase">Booking</th>
                <th className="text-left px-6 py-3 text-[11px] font-bold tracking-widest text-gray-400 uppercase">Hari Pakai</th>
                <th className="text-left px-6 py-3 text-[11px] font-bold tracking-widest text-gray-400 uppercase">Utilisasi</th>
                <th className="text-left px-6 py-3 text-[11px] font-bold tracking-widest text-gray-400 uppercase">Prioritas</th>
                <th className="text-left px-6 py-3 text-[11px] font-bold tracking-widest text-gray-400 uppercase">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {sorted.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-16 text-center text-sm text-gray-400">
                    Tidak ada kendaraan yang sesuai dengan filter.
                  </td>
                </tr>
              ) : (
                sorted.map((u) => {
                  const sb = statusKendaraanBadge(u.vehicle.status_ketersediaan)
                  return (
                    <tr key={u.vehicle.id} className="hover:bg-gray-50/60 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-[#013C9E]/8 flex items-center justify-center text-[#013C9E]">
                            <KategoriIcon jenis={u.vehicle.jenis_kendaraan} size={15} />
                          </div>
                          <div>
                            <p className="font-bold text-gray-900">{u.vehicle.nama_kendaraan}</p>
                            <p className="text-xs text-gray-400">{u.vehicle.nomor_polisi} · {u.vehicle.jenis_kendaraan}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-gray-600 text-sm">
                        <p className="font-semibold text-gray-700">{u.divisi_utama}</p>
                        {u.divisi_lain_count > 0 && <p className="text-xs text-gray-400">+{u.divisi_lain_count} divisi lain</p>}
                      </td>
                      <td className="px-6 py-4 font-black text-gray-900">{u.total_trip}</td>
                      <td className="px-6 py-4 text-gray-600">{u.total_hari_pakai} hari</td>
                      <td className="px-6 py-4 w-44"><UtilizationBar value={u.utilisasi_persen} /></td>
                      <td className="px-6 py-4">
                        <span className={`text-[10px] font-black tracking-wider px-2.5 py-1 rounded-md ${prioritasBadge(u.prioritas)}`}>
                          {u.prioritas.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1.5 text-[10px] font-black tracking-wider px-2.5 py-1 rounded-md ${sb.bg}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${sb.dot}`} />
                          {sb.label}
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
          <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/40">
            <p className="text-xs text-gray-400">
              Menampilkan <span className="font-bold text-gray-700">{sorted.length}</span> dari{" "}
              <span className="font-bold text-gray-700">{vehicles.length}</span> kendaraan · Data booking disetujui untuk periode{" "}
              <span className="font-bold text-gray-700">{periode}</span>
            </p>
          </div>
        )}
      </motion.div>

      {/* Usage history */}
      <motion.div
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.3 }}
        className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden"
      >
        <div className="flex items-center gap-3 px-6 py-5 border-b border-gray-100">
          <div className="w-9 h-9 rounded-xl bg-[#013C9E]/8 flex items-center justify-center text-[#013C9E]">
            <Clock size={16} />
          </div>
          <div>
            <h2 className="text-base font-black text-gray-900">Riwayat Penggunaan Terbaru</h2>
            <p className="text-xs text-gray-400">10 booking disetujui terakhir pada periode {periode.toLowerCase()}</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left px-6 py-3 text-[11px] font-bold tracking-widest text-gray-400 uppercase">Tanggal</th>
                <th className="text-left px-6 py-3 text-[11px] font-bold tracking-widest text-gray-400 uppercase">Kendaraan</th>
                <th className="text-left px-6 py-3 text-[11px] font-bold tracking-widest text-gray-400 uppercase">Divisi</th>
                <th className="text-left px-6 py-3 text-[11px] font-bold tracking-widest text-gray-400 uppercase">Tujuan</th>
                <th className="text-left px-6 py-3 text-[11px] font-bold tracking-widest text-gray-400 uppercase">Durasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {usageLog.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-16 text-center text-sm text-gray-400">
                    Belum ada riwayat booking pada periode ini.
                  </td>
                </tr>
              ) : (
                usageLog.map((u) => (
                  <tr key={u.id} className="hover:bg-gray-50/60 transition-colors">
                    <td className="px-6 py-4 text-gray-500 whitespace-nowrap">{u.tanggal}</td>
                    <td className="px-6 py-4">
                      <p className="font-bold text-gray-900">{u.kendaraan}</p>
                      <p className="text-xs text-gray-400 font-mono">{u.nomor_polisi}</p>
                    </td>
                    <td className="px-6 py-4 text-gray-600">{u.divisi}</td>
                    <td className="px-6 py-4 text-gray-600">{u.tujuan}</td>
                    <td className="px-6 py-4 font-black text-gray-900">{u.durasi_hari} hari</td>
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