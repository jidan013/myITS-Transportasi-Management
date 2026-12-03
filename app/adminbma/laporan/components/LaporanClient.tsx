"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { motion, AnimatePresence } from "framer-motion";
import * as XLSX from "xlsx-js-style";
import {
  type ColumnDef,
  type SortingState,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { toast } from "sonner";
import { getAllBookings } from "@/lib/services/booking-service";
import type { Booking } from "@/types/booking";
import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  FileSpreadsheet,
  FileText,
  Search,
  RotateCcw,
  ListFilter,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Clock,
  XCircle,
  ClipboardList,
  Car,
  CalendarClock,
  Download,
  Loader2,
  AlertTriangle,
  Eye,
} from "lucide-react";

// ─────────────────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────────────────

type LaporanStatus = "disetujui" | "ditolak" | "menunggu";
type StatusFilter = LaporanStatus | "all";

interface DashboardStats {
  total: number;
  disetujui: number;
  menunggu: number;
  ditolak: number;
}

interface FilterFormValues {
  status: StatusFilter;
  unitKerja: string; // "all" | unit name
  kendaraan: string; // "all" | vehicle name
}

type ExportFormat = "excel" | "pdf";
type ExportStage = "idle" | "confirm" | "fetching" | "building" | "preparing" | "done" | "error";

// ─────────────────────────────────────────────────────────────────────────────
// ITS BRAND TOKENS
// (per redesign brief — used consistently across UI and the exported Excel file)
// ─────────────────────────────────────────────────────────────────────────────

const ITS = {
  primary: "#005BAC",
  secondary1: "#1976D2",
  secondary2: "#0D47A1",
  accent: "#00AEEF",
  bgSoft: "#F8FAFC",
  bgTint: "#EEF4FB",
  white: "#FFFFFF",
};

// Hex without '#', used for xlsx-js-style fills
const ITS_HEX = {
  primary: "005BAC",
  secondary2: "0D47A1",
  accent: "00AEEF",
};

const STATUS_META: Record<
  LaporanStatus,
  { label: string; hex: string; icon: typeof CheckCircle2; badgeClass: string }
> = {
  disetujui: {
    label: "Disetujui",
    hex: "0F9D58",
    icon: CheckCircle2,
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  menunggu: {
    label: "Menunggu",
    hex: "B45309",
    icon: Clock,
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
  ditolak: {
    label: "Ditolak",
    hex: "D93025",
    icon: XCircle,
    badgeClass: "bg-red-50 text-red-700 border-red-200",
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────

const formatDate = (dateStr?: string | null): string => {
  if (!dateStr) return "-";
  try {
    return new Date(dateStr).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "-";
  }
};

const formatDateInput = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

function calcTrend(bookings: Booking[], field: "all" | LaporanStatus): number {
  const now = new Date();
  const thisM = now.getMonth();
  const thisY = now.getFullYear();
  const prevM = thisM === 0 ? 11 : thisM - 1;
  const prevY = thisM === 0 ? thisY - 1 : thisY;

  const inMonth = (b: Booking, m: number, y: number) => {
    const d = new Date(b.tanggal_pinjam);
    return d.getMonth() === m && d.getFullYear() === y;
  };
  const filter = (b: Booking) => field === "all" || b.status_booking === field;

  const curr = bookings.filter((b) => filter(b) && inMonth(b, thisM, thisY)).length;
  const prev = bookings.filter((b) => filter(b) && inMonth(b, prevM, prevY)).length;

  if (prev === 0) return curr > 0 ? 100 : 0;
  return Math.round(((curr - prev) / prev) * 100);
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

// Rough client-side estimate only — used to give the user a sense of scale
// before they commit to downloading, not a byte-accurate figure.
function estimateFileSize(rowCount: number, format: ExportFormat): string {
  const bytesPerRow = format === "excel" ? 180 : 260;
  const base = format === "excel" ? 9_000 : 6_000;
  const bytes = base + rowCount * bytesPerRow;
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

const AVATAR_COLORS = [
  "bg-blue-500",
  "bg-indigo-500",
  "bg-sky-500",
  "bg-cyan-600",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-rose-500",
  "bg-violet-500",
];

// ─────────────────────────────────────────────────────────────────────────────
// SMALL UI PRIMITIVES
// ─────────────────────────────────────────────────────────────────────────────

// Local skeleton primitive — avoids a hard dependency on a shadcn
// `components/ui/skeleton` file that may not exist in every project.
// Swap this for your own Skeleton component if you have one installed.
function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-md bg-slate-200", className)} />;
}

function Avatar({ name }: { name: string }) {
  const initials = getInitials(name);
  const color = AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length];
  return (
    <div
      className={cn(
        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white",
        color
      )}
      aria-hidden="true"
    >
      {initials || "?"}
    </div>
  );
}

function StatusBadge({ status }: { status: LaporanStatus }) {
  const meta = STATUS_META[status];
  const Icon = meta.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold",
        meta.badgeClass
      )}
    >
      <Icon className="h-3 w-3" aria-hidden="true" />
      {meta.label}
    </span>
  );
}

interface StatCardProps {
  label: string;
  value: number;
  trend: number;
  icon: React.ElementType;
  loading: boolean;
  accent: string;
}

function StatCard({ label, value, trend, icon: Icon, loading, accent }: StatCardProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-center justify-between">
        <span
          className="flex h-9 w-9 items-center justify-center rounded-lg"
          style={{ backgroundColor: `${accent}14`, color: accent }}
          aria-hidden="true"
        >
          <Icon className="h-4.5 w-4.5" />
        </span>
        {!loading && trend !== 0 && (
          <span
            className={cn(
              "inline-flex items-center gap-0.5 text-xs font-semibold",
              trend > 0 ? "text-emerald-600" : "text-red-500"
            )}
          >
            {trend > 0 ? "+" : ""}
            {trend}%
          </span>
        )}
      </div>
      <p className="mt-4 text-[13px] font-medium text-slate-500">{label}</p>
      {loading ? (
        <Skeleton className="mt-1.5 h-8 w-16" />
      ) : (
        <p className="mt-1 text-3xl font-bold tabular-nums text-slate-900">{value}</p>
      )}
    </div>
  );
}

function DateField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  const selected = value ? new Date(`${value}T00:00:00`) : undefined;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            "h-10 w-full justify-start gap-2 text-left text-sm font-normal",
            !value && "text-slate-400"
          )}
          aria-label={label}
        >
          <CalendarDays className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          {value ? formatDate(value) : placeholder}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={selected}
          onSelect={(d) => onChange(d ? formatDateInput(d) : "")}
          initialFocus
        />
      </PopoverContent>
    </Popover>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────────────────────────────────────

export default function LaporanClient() {
  const [data, setData] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Instant search — kept live, separate from the "staged" structured filters below.
  const [searchTerm, setSearchTerm] = useState("");

  // Staged filters (React Hook Form), only take effect on "Terapkan Filter".
  const form = useForm<FilterFormValues>({
    defaultValues: { status: "all", unitKerja: "all", kendaraan: "all" },
  });
  const [appliedFilters, setAppliedFilters] = useState<FilterFormValues>({
    status: "all",
    unitKerja: "all",
    kendaraan: "all",
  });
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [appliedDateFrom, setAppliedDateFrom] = useState("");
  const [appliedDateTo, setAppliedDateTo] = useState("");

  const [sorting, setSorting] = useState<SortingState>([{ id: "tanggal_pinjam", desc: true }]);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;

  const [exportFormat, setExportFormat] = useState<ExportFormat | null>(null);
  const [exportStage, setExportStage] = useState<ExportStage>("idle");
  const [exportErrorMsg, setExportErrorMsg] = useState("");

  // ── Data fetching ─────────────────────────────────────────────────────────

  const fetchData = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    else setIsRefreshing(true);
    setError(null);
    try {
      const res = await getAllBookings();
      setData(res.data ?? []);
    } catch {
      setError("Gagal memuat data laporan. Periksa koneksi Anda dan coba lagi.");
      setData([]);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  const isMounted = useRef(false);
  useEffect(() => {
    if (!isMounted.current) {
      isMounted.current = true;
      const controller = new AbortController();
      fetchData(true);
      return () => {
        controller.abort();
        isMounted.current = false;
      };
    }
  }, [fetchData]);

  // ── Derived filter options ───────────────────────────────────────────────

  const unitOptions = useMemo(() => {
    const set = new Set<string>();
    data.forEach((b) => b.unit_kerja && set.add(b.unit_kerja));
    return Array.from(set).sort();
  }, [data]);

  const vehicleOptions = useMemo(() => {
    const set = new Set<string>();
    data.forEach((b) => b.vehicle?.nama_kendaraan && set.add(b.vehicle.nama_kendaraan));
    return Array.from(set).sort();
  }, [data]);

  // ── Stats ─────────────────────────────────────────────────────────────────

  const stats: DashboardStats = useMemo(
    () => ({
      total: data.length,
      disetujui: data.filter((b) => b.status_booking === "disetujui").length,
      menunggu: data.filter((b) => b.status_booking === "menunggu").length,
      ditolak: data.filter((b) => b.status_booking === "ditolak").length,
    }),
    [data]
  );

  const trends = useMemo(
    () => ({
      total: calcTrend(data, "all"),
      disetujui: calcTrend(data, "disetujui"),
      menunggu: calcTrend(data, "menunggu"),
      ditolak: calcTrend(data, "ditolak"),
    }),
    [data]
  );

  // ── Filtering (unchanged matching rules from the original report page) ──

  const filteredData = useMemo(() => {
    return data.filter((item) => {
      const kw = searchTerm.toLowerCase();
      const matchSearch =
        !kw ||
        String(item.id ?? "").includes(kw) ||
        (item.nama ?? "").toLowerCase().includes(kw) ||
        String(item.nrp ?? "").toLowerCase().includes(kw) ||
        (item.unit_kerja ?? "").toLowerCase().includes(kw) ||
        (item.vehicle?.nama_kendaraan ?? "").toLowerCase().includes(kw);

      const matchStatus =
        appliedFilters.status === "all" || item.status_booking === appliedFilters.status;
      const matchUnit =
        appliedFilters.unitKerja === "all" || item.unit_kerja === appliedFilters.unitKerja;
      const matchVehicle =
        appliedFilters.kendaraan === "all" ||
        item.vehicle?.nama_kendaraan === appliedFilters.kendaraan;

      const itemDate = item.tanggal_pinjam?.split("T")[0] ?? "";
      const matchDate =
        (!appliedDateFrom && !appliedDateTo) ||
        (appliedDateFrom &&
          appliedDateTo &&
          itemDate >= appliedDateFrom &&
          itemDate <= appliedDateTo) ||
        (appliedDateFrom && !appliedDateTo && itemDate >= appliedDateFrom) ||
        (!appliedDateFrom && appliedDateTo && itemDate <= appliedDateTo);

      return matchSearch && matchStatus && matchUnit && matchVehicle && matchDate;
    });
  }, [data, searchTerm, appliedFilters, appliedDateFrom, appliedDateTo]);

  const activeFilterCount =
    (appliedFilters.status !== "all" ? 1 : 0) +
    (appliedFilters.unitKerja !== "all" ? 1 : 0) +
    (appliedFilters.kendaraan !== "all" ? 1 : 0) +
    (appliedDateFrom || appliedDateTo ? 1 : 0) +
    (searchTerm ? 1 : 0);

  const applyFilters = form.handleSubmit((values) => {
    setAppliedFilters(values);
    setAppliedDateFrom(dateFrom);
    setAppliedDateTo(dateTo);
    setPage(1);
  });

  const resetFilters = () => {
    form.reset({ status: "all", unitKerja: "all", kendaraan: "all" });
    setDateFrom("");
    setDateTo("");
    setAppliedFilters({ status: "all", unitKerja: "all", kendaraan: "all" });
    setAppliedDateFrom("");
    setAppliedDateTo("");
    setSearchTerm("");
    setPage(1);
  };

  // ── Table (TanStack Table) ───────────────────────────────────────────────

  const columns = useMemo<ColumnDef<Booking>[]>(
    () => [
      {
        accessorKey: "tanggal_pinjam",
        header: "Tanggal Pinjam",
        cell: ({ row }) => (
          <span className="text-xs font-semibold" style={{ color: ITS.primary }}>
            {formatDate(row.original.tanggal_pinjam)}
          </span>
        ),
      },
      {
        id: "peminjam",
        accessorFn: (row) => row.nama ?? "",
        header: "Peminjam",
        cell: ({ row }) => (
          <div className="flex items-center gap-2.5">
            <Avatar name={row.original.nama ?? "?"} />
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-slate-900">
                {row.original.nama ?? "-"}
              </p>
              <p className="truncate text-[11px] text-slate-400">
                {row.original.unit_kerja ?? "-"}
              </p>
            </div>
          </div>
        ),
      },
      {
        id: "kendaraan",
        accessorFn: (row) => row.vehicle?.nama_kendaraan ?? "",
        header: "Kendaraan",
        cell: ({ row }) =>
          row.original.vehicle ? (
            <div>
              <p className="text-xs font-medium text-slate-900">
                {row.original.vehicle.nama_kendaraan}
              </p>
              <p className="text-[11px] text-slate-400">{row.original.vehicle.nomor_polisi}</p>
            </div>
          ) : (
            <span className="text-xs text-slate-400">—</span>
          ),
      },
      {
        accessorKey: "keperluan",
        header: "Keperluan",
        cell: ({ row }) => (
          <p className="max-w-[160px] truncate text-xs text-slate-600">
            {row.original.keperluan ?? "-"}
          </p>
        ),
      },
      {
        accessorKey: "tanggal_kembali",
        header: "Tgl Kembali",
        cell: ({ row }) => (
          <span className="text-xs text-slate-500">{formatDate(row.original.tanggal_kembali)}</span>
        ),
      },
      {
        accessorKey: "status_booking",
        header: "Status",
        cell: ({ row }) => <StatusBadge status={row.original.status_booking as LaporanStatus} />,
      },
      {
        id: "actions",
        header: "",
        cell: () => (
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-slate-400 hover:text-slate-700"
            aria-label="Lihat detail"
          >
            <Eye className="h-4 w-4" />
          </Button>
        ),
      },
    ],
    []
  );

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const sortedRows = table.getRowModel().rows;
  const totalPages = Math.max(1, Math.ceil(sortedRows.length / PAGE_SIZE));
  const pageRows = sortedRows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // ── Export: business logic unchanged, only wrapped with confirm/progress UI ──

  const handleExportPDF = () => {
    if (filteredData.length === 0) return;

    const rows = filteredData
      .map(
        (item) => `
      <tr>
        <td>${item.id}</td>
        <td>${item.nama ?? "-"}</td>
        <td>${item.nrp ?? "-"}</td>
        <td>${item.unit_kerja ?? "-"}</td>
        <td>${item.vehicle?.nama_kendaraan ?? "-"} (${item.vehicle?.nomor_polisi ?? "-"})</td>
        <td>${formatDate(item.tanggal_pinjam)}</td>
        <td>${formatDate(item.tanggal_kembali)}</td>
        <td>${item.keperluan ?? "-"}</td>
        <td>${item.status_booking}</td>
      </tr>
    `
      )
      .join("");

    const html = `<!DOCTYPE html>
    <html><head><title>Laporan Peminjaman Kendaraan</title>
    <style>
      body{font-family:Arial,sans-serif;padding:24px;font-size:12px;color:#1a1a1a}
      h1{font-size:18px;margin-bottom:4px;color:#005BAC}
      .subtitle{color:#666;margin-bottom:16px;font-size:11px}
      table{width:100%;border-collapse:collapse;margin-top:12px}
      th{background:#EEF4FB;text-align:left;padding:8px 10px;border:1px solid #e2e8f0;font-size:10px;text-transform:uppercase;letter-spacing:0.5px}
      td{padding:8px 10px;border:1px solid #e2e8f0;font-size:11px}
      tr:nth-child(even){background:#f8fafc}
      .footer{margin-top:16px;font-size:10px;color:#999;border-top:1px solid #eee;padding-top:12px}
    </style></head>
    <body>
      <h1>Laporan Peminjaman Kendaraan</h1>
      <p class="subtitle">Dicetak: ${new Date().toLocaleString("id-ID")} · Total: ${filteredData.length} data</p>
      <table><thead><tr>
        <th>ID</th><th>Nama</th><th>NRP</th><th>Unit Kerja</th><th>Kendaraan</th>
        <th>Tgl Pinjam</th><th>Tgl Kembali</th><th>Keperluan</th><th>Status</th>
      </tr></thead><tbody>${rows}</tbody></table>
      <div class="footer">Laporan generated by MyTransportasi BMA ITS</div>
    </body></html>`;

    const win = window.open("", "_blank");
    if (win) {
      win.document.write(html);
      win.document.close();
      win.print();
    } else {
      throw new Error("Popup diblokir oleh browser.");
    }
  };

  const handleExportExcel = () => {
    if (filteredData.length === 0) return;

    const generatedAt = new Date().toLocaleString("id-ID");

    const thinBorder = {
      top: { style: "thin", color: { rgb: "D1D5DB" } },
      bottom: { style: "thin", color: { rgb: "D1D5DB" } },
      left: { style: "thin", color: { rgb: "D1D5DB" } },
      right: { style: "thin", color: { rgb: "D1D5DB" } },
    } as const;

    const titleStyle = {
      font: { bold: true, sz: 16, color: { rgb: "FFFFFF" } },
      fill: { fgColor: { rgb: ITS_HEX.primary } },
      alignment: { horizontal: "center", vertical: "center" },
    } as const;

    const subtitleStyle = {
      font: { italic: true, sz: 10, color: { rgb: "FFFFFF" } },
      fill: { fgColor: { rgb: ITS_HEX.primary } },
      alignment: { horizontal: "center", vertical: "center" },
    } as const;

    const headerStyle = {
      font: { bold: true, sz: 10, color: { rgb: "FFFFFF" } },
      fill: { fgColor: { rgb: ITS_HEX.primary } },
      alignment: { horizontal: "center", vertical: "center", wrapText: true },
      border: thinBorder,
    } as const;

    const bodyStyle = (zebra: boolean) =>
      ({
        font: { sz: 10, color: { rgb: "1F2937" } },
        fill: zebra ? { fgColor: { rgb: "F1F5F9" } } : undefined,
        alignment: { vertical: "center", wrapText: true },
        border: thinBorder,
      }) as const;

    const ringkasanAOA: (string | number)[][] = [
      ["LAPORAN PEMINJAMAN KENDARAAN"],
      ["Institut Teknologi Sepuluh Nopember — MyTransportasi BMA ITS"],
      [],
      ["Ringkasan", ""],
      ["Total Booking", stats.total],
      ["Disetujui", stats.disetujui],
      ["Menunggu", stats.menunggu],
      ["Ditolak", stats.ditolak],
      [],
      ["Dicetak", generatedAt],
      ["Total Data (sesuai filter)", filteredData.length],
    ];
    const wsRingkasan = XLSX.utils.aoa_to_sheet(ringkasanAOA);
    wsRingkasan["!cols"] = [{ wch: 26 }, { wch: 24 }];
    wsRingkasan["!merges"] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 1 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 1 } },
    ];
    if (wsRingkasan["A1"]) wsRingkasan["A1"].s = titleStyle;
    if (wsRingkasan["A2"]) wsRingkasan["A2"].s = subtitleStyle;
    if (wsRingkasan["A4"])
      wsRingkasan["A4"].s = { font: { bold: true, sz: 11, color: { rgb: ITS_HEX.primary } } };
    const summaryLabelRows = [5, 6, 7, 8, 10, 11];
    summaryLabelRows.forEach((r) => {
      const labelCell = `A${r}`;
      const valueCell = `B${r}`;
      if (wsRingkasan[labelCell])
        wsRingkasan[labelCell].s = { font: { sz: 10, color: { rgb: "374151" } } };
      if (wsRingkasan[valueCell])
        wsRingkasan[valueCell].s = { font: { bold: true, sz: 10, color: { rgb: "111827" } } };
    });

    const header = [
      "No",
      "Tanggal Pinjam",
      "Nama",
      "NRP",
      "Unit Kerja",
      "Kendaraan",
      "Nomor Polisi",
      "Tanggal Kembali",
      "Keperluan",
      "Status",
    ];
    const bodyRows = filteredData.map((item, i) => [
      i + 1,
      formatDate(item.tanggal_pinjam),
      item.nama ?? "-",
      item.nrp ?? "-",
      item.unit_kerja ?? "-",
      item.vehicle?.nama_kendaraan ?? "-",
      item.vehicle?.nomor_polisi ?? "-",
      formatDate(item.tanggal_kembali),
      item.keperluan ?? "-",
      STATUS_META[item.status_booking as LaporanStatus]?.label ?? String(item.status_booking),
    ]);

    const logAOA: (string | number)[][] = [
      ["LOG PEMINJAMAN KENDARAAN"],
      [`Dicetak: ${generatedAt}  |  Total data: ${filteredData.length}`],
      [],
      header,
      ...bodyRows,
    ];
    const wsLog = XLSX.utils.aoa_to_sheet(logAOA);
    wsLog["!cols"] = [
      { wch: 5 },
      { wch: 14 },
      { wch: 20 },
      { wch: 12 },
      { wch: 22 },
      { wch: 22 },
      { wch: 14 },
      { wch: 14 },
      { wch: 26 },
      { wch: 14 },
    ];
    wsLog["!merges"] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: header.length - 1 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: header.length - 1 } },
    ];
    if (wsLog["A1"]) wsLog["A1"].s = titleStyle;
    if (wsLog["A2"]) wsLog["A2"].s = subtitleStyle;

    const HEADER_ROW = 3;
    for (let c = 0; c < header.length; c++) {
      const cellRef = XLSX.utils.encode_cell({ r: HEADER_ROW, c });
      if (wsLog[cellRef]) wsLog[cellRef].s = headerStyle;
    }
    for (let r = 0; r < bodyRows.length; r++) {
      const excelRow = HEADER_ROW + 1 + r;
      const zebra = r % 2 === 1;
      for (let c = 0; c < header.length; c++) {
        const cellRef = XLSX.utils.encode_cell({ r: excelRow, c });
        if (!wsLog[cellRef]) continue;
        wsLog[cellRef].s = bodyStyle(zebra);
      }
      const statusCellRef = XLSX.utils.encode_cell({ r: excelRow, c: header.length - 1 });
      const rawStatus = filteredData[r]?.status_booking as LaporanStatus | undefined;
      if (wsLog[statusCellRef] && rawStatus) {
        wsLog[statusCellRef].s = {
          ...bodyStyle(zebra),
          font: { bold: true, sz: 10, color: { rgb: STATUS_META[rawStatus].hex } },
          alignment: { horizontal: "center", vertical: "center" },
        };
      }
    }

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, wsRingkasan, "Ringkasan");
    XLSX.utils.book_append_sheet(wb, wsLog, "Log Peminjaman");

    const fileDate = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(wb, `laporan-peminjaman-kendaraan-${fileDate}.xlsx`);
  };

  // ── Export flow orchestration (confirm → progress → success/error) ──────

  const openExportConfirm = (format: ExportFormat) => {
    if (filteredData.length === 0) return;
    setExportFormat(format);
    setExportErrorMsg("");
    setExportStage("confirm");
  };

  const runExport = async () => {
    if (!exportFormat) return;
    try {
      setExportStage("fetching");
      await new Promise((r) => setTimeout(r, 300));
      setExportStage("building");
      await new Promise((r) => setTimeout(r, 350));

      if (exportFormat === "excel") handleExportExcel();
      else handleExportPDF();

      setExportStage("preparing");
      await new Promise((r) => setTimeout(r, 250));
      setExportStage("done");
      toast.success("Laporan berhasil diexport.");
      setTimeout(() => setExportStage("idle"), 900);
    } catch (err) {
      setExportErrorMsg(err instanceof Error ? err.message : "Terjadi kesalahan saat export.");
      setExportStage("error");
    }
  };

  const closeExportDialog = () => {
    if (exportStage === "fetching" || exportStage === "building" || exportStage === "preparing") {
      return; // don't allow closing mid-export
    }
    setExportStage("idle");
    setExportFormat(null);
  };

  const filterSummaryChips: string[] = [];
  if (appliedFilters.status !== "all") filterSummaryChips.push(STATUS_META[appliedFilters.status as LaporanStatus].label);
  if (appliedFilters.unitKerja !== "all") filterSummaryChips.push(appliedFilters.unitKerja);
  if (appliedFilters.kendaraan !== "all") filterSummaryChips.push(appliedFilters.kendaraan);
  if (appliedDateFrom || appliedDateTo)
    filterSummaryChips.push(
      `${appliedDateFrom ? formatDate(appliedDateFrom) : "Awal"} – ${appliedDateTo ? formatDate(appliedDateTo) : "Sekarang"}`
    );
  if (searchTerm) filterSummaryChips.push(`"${searchTerm}"`);

  // ─────────────────────────────────────────────────────────────────────────

  return (
    <TooltipProvider delayDuration={200}>
      <div className="min-h-screen w-full bg-[#F8FAFC] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="mx-auto max-w-[1400px] space-y-6">
          {/* ── Header ─────────────────────────────────────────────────── */}
          <div className="space-y-1">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-400">
              <span>Dashboard</span>
              <ChevronRight className="h-3 w-3" aria-hidden="true" />
              <span className="font-medium" style={{ color: ITS.primary }}>
                Export Laporan
              </span>
            </nav>
            <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2.5">
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900">Export Laporan</h1>
                  {!loading && (
                    <Badge
                      variant="outline"
                      className="border-slate-200 bg-white font-semibold tabular-nums text-slate-600"
                    >
                      {filteredData.length} data
                    </Badge>
                  )}
                </div>
                <p className="mt-1 text-sm text-slate-500">
                  Filter, pratinjau, dan unduh laporan peminjaman kendaraan BMA ITS.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void fetchData(false)}
                disabled={loading || isRefreshing}
                className="gap-2"
              >
                <Loader2
                  className={cn("h-3.5 w-3.5", isRefreshing && "animate-spin")}
                  aria-hidden="true"
                />
                Perbarui data
              </Button>
            </div>
          </div>

          {/* ── Error banner ───────────────────────────────────────────── */}
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                role="alert"
                className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                <span className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {error}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => fetchData(true)}
                  className="h-7 text-red-700 hover:bg-red-100"
                >
                  Coba Lagi
                </Button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Stat cards ─────────────────────────────────────────────── */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard
              label="Total Peminjaman"
              value={stats.total}
              trend={trends.total}
              icon={ClipboardList}
              loading={loading}
              accent={ITS.primary}
            />
            <StatCard
              label="Disetujui"
              value={stats.disetujui}
              trend={trends.disetujui}
              icon={CheckCircle2}
              loading={loading}
              accent="#0F9D58"
            />
            <StatCard
              label="Menunggu Persetujuan"
              value={stats.menunggu}
              trend={trends.menunggu}
              icon={Clock}
              loading={loading}
              accent="#B45309"
            />
            <StatCard
              label="Ditolak"
              value={stats.ditolak}
              trend={trends.ditolak}
              icon={XCircle}
              loading={loading}
              accent="#D93025"
            />
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
            {/* ── Left column: filters + table ────────────────────────── */}
            <div className="min-w-0 space-y-6">
              {/* Filter panel */}
              <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
                  <ListFilter className="h-4 w-4" style={{ color: ITS.primary }} aria-hidden="true" />
                  <h2 className="text-sm font-semibold text-slate-900">Filter Laporan</h2>
                  {activeFilterCount > 0 && (
                    <Badge className="ml-1 h-5 px-1.5 text-[10px]" style={{ backgroundColor: ITS.primary }}>
                      {activeFilterCount} aktif
                    </Badge>
                  )}
                </div>

                <form onSubmit={applyFilters} className="space-y-4 px-5 py-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="space-y-1.5 sm:col-span-2 lg:col-span-1">
                      <label className="text-xs font-medium text-slate-600">Kata Kunci</label>
                      <div className="relative">
                        <Search
                          className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                          aria-hidden="true"
                        />
                        <Input
                          value={searchTerm}
                          onChange={(e) => {
                            setSearchTerm(e.target.value);
                            setPage(1);
                          }}
                          placeholder="Nama, NRP, kendaraan..."
                          className="h-10 pl-8"
                          aria-label="Cari berdasarkan kata kunci"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-600">Status Peminjaman</label>
                      <Select
                        value={form.watch("status")}
                        onValueChange={(v) => form.setValue("status", v as StatusFilter)}
                      >
                        <SelectTrigger className="h-10" aria-label="Filter status peminjaman">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Semua Status</SelectItem>
                          <SelectItem value="disetujui">Disetujui</SelectItem>
                          <SelectItem value="menunggu">Menunggu</SelectItem>
                          <SelectItem value="ditolak">Ditolak</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-600">Unit/Fakultas</label>
                      <Select
                        value={form.watch("unitKerja")}
                        onValueChange={(v) => form.setValue("unitKerja", v)}
                      >
                        <SelectTrigger className="h-10" aria-label="Filter unit atau fakultas">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Semua Unit</SelectItem>
                          {unitOptions.map((u) => (
                            <SelectItem key={u} value={u}>
                              {u}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-600">Kendaraan</label>
                      <Select
                        value={form.watch("kendaraan")}
                        onValueChange={(v) => form.setValue("kendaraan", v)}
                      >
                        <SelectTrigger className="h-10" aria-label="Filter kendaraan">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Semua Kendaraan</SelectItem>
                          {vehicleOptions.map((v) => (
                            <SelectItem key={v} value={v}>
                              {v}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-600">Dari Tanggal</label>
                      <DateField
                        label="Dari tanggal"
                        value={dateFrom}
                        onChange={setDateFrom}
                        placeholder="Pilih tanggal"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-600">Sampai Tanggal</label>
                      <DateField
                        label="Sampai tanggal"
                        value={dateTo}
                        onChange={setDateTo}
                        placeholder="Pilih tanggal"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                    <Button
                      type="submit"
                      className="gap-2 text-white"
                      style={{ backgroundColor: ITS.primary }}
                    >
                      <ListFilter className="h-3.5 w-3.5" aria-hidden="true" />
                      Terapkan Filter
                    </Button>
                    <Button type="button" variant="outline" onClick={resetFilters} className="gap-2">
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Reset Filter
                    </Button>
                  </div>
                </form>
              </div>

              {/* Preview table */}
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">Pratinjau Data</h2>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {filteredData.length} dari {data.length} total data
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr
                        className="sticky top-0 z-10 text-[11px] font-semibold uppercase tracking-wide"
                        style={{ backgroundColor: ITS.bgTint, color: ITS.primary }}
                      >
                        {table.getHeaderGroups()[0].headers.map((h) => {
                          const canSort = h.column.getCanSort();
                          const sortDir = h.column.getIsSorted();
                          return (
                            <th key={h.id} className="px-4 py-3 text-left sm:px-5">
                              {h.isPlaceholder ? null : (
                                <button
                                  type="button"
                                  onClick={h.column.getToggleSortingHandler()}
                                  disabled={!canSort}
                                  className={cn(
                                    "inline-flex items-center gap-1",
                                    canSort && "cursor-pointer select-none"
                                  )}
                                >
                                  {flexRender(h.column.columnDef.header, h.getContext())}
                                  {canSort &&
                                    (sortDir === "asc" ? (
                                      <ChevronUp className="h-3 w-3" aria-hidden="true" />
                                    ) : sortDir === "desc" ? (
                                      <ChevronDown className="h-3 w-3" aria-hidden="true" />
                                    ) : (
                                      <ChevronsUpDown className="h-3 w-3 opacity-40" aria-hidden="true" />
                                    ))}
                                </button>
                              )}
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {loading ? (
                        Array.from({ length: 5 }).map((_, i) => (
                          <tr key={i}>
                            {columns.map((_, j) => (
                              <td key={j} className="px-4 py-4 sm:px-5">
                                <Skeleton className="h-4 w-full max-w-[120px]" />
                              </td>
                            ))}
                          </tr>
                        ))
                      ) : pageRows.length === 0 ? (
                        <tr>
                          <td colSpan={columns.length} className="px-5 py-14 text-center">
                            <div className="flex flex-col items-center gap-2 text-slate-400">
                              <Search className="h-7 w-7" aria-hidden="true" />
                              <p className="text-sm">Tidak ada data yang sesuai filter.</p>
                              <Button variant="link" size="sm" onClick={resetFilters}>
                                Reset Filter
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        pageRows.map((row) => (
                          <tr key={row.id} className="hover:bg-slate-50">
                            {row.getVisibleCells().map((cell) => (
                              <td key={cell.id} className="px-4 py-3.5 sm:px-5">
                                {flexRender(cell.column.columnDef.cell, cell.getContext())}
                              </td>
                            ))}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {!loading && filteredData.length > 0 && (
                  <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row">
                    <p className="text-xs text-slate-400">
                      {Math.min((page - 1) * PAGE_SIZE + 1, sortedRows.length)}–
                      {Math.min(page * PAGE_SIZE, sortedRows.length)} dari {sortedRows.length} data
                    </p>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        disabled={page === 1}
                        aria-label="Halaman sebelumnya"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </Button>
                      {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map((pg) => (
                        <Button
                          key={pg}
                          variant={page === pg ? "default" : "outline"}
                          size="icon"
                          className="h-8 w-8 text-xs"
                          style={page === pg ? { backgroundColor: ITS.primary } : undefined}
                          onClick={() => setPage(pg)}
                        >
                          {pg}
                        </Button>
                      ))}
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                        disabled={page === totalPages}
                        aria-label="Halaman berikutnya"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* ── Right column: export panel (sticky) ─────────────────── */}
            <div className="xl:sticky xl:top-6 xl:self-start">
              <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-2">
                  <Download className="h-4 w-4" style={{ color: ITS.primary }} aria-hidden="true" />
                  <h2 className="text-sm font-semibold text-slate-900">Export Laporan</h2>
                </div>

                <div
                  className="space-y-2 rounded-lg border p-3 text-xs"
                  style={{ backgroundColor: ITS.bgTint, borderColor: "#DCEAF9" }}
                >
                  <div className="flex justify-between text-slate-500">
                    <span>Jumlah data</span>
                    <span className="font-semibold tabular-nums text-slate-800">
                      {filteredData.length}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Rentang tanggal</span>
                    <span className="text-right font-medium text-slate-800">
                      {appliedDateFrom || appliedDateTo
                        ? `${appliedDateFrom ? formatDate(appliedDateFrom) : "Awal"} – ${
                            appliedDateTo ? formatDate(appliedDateTo) : "Sekarang"
                          }`
                        : "Semua tanggal"}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Filter aktif</span>
                    <span className="font-semibold text-slate-800">{activeFilterCount}</span>
                  </div>
                  {filterSummaryChips.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {filterSummaryChips.map((c, i) => (
                        <span
                          key={i}
                          className="rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600 ring-1 ring-slate-200"
                        >
                          {c}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        onClick={() => openExportConfirm("excel")}
                        disabled={filteredData.length === 0}
                        className="h-auto w-full justify-start gap-3 py-3 text-white"
                        style={{ backgroundColor: "#0F9D58" }}
                      >
                        <FileSpreadsheet className="h-5 w-5 shrink-0" aria-hidden="true" />
                        <span className="flex flex-col items-start">
                          <span className="text-sm font-semibold">Export Excel</span>
                          <span className="text-[11px] font-normal opacity-90">
                            .xlsx · ~{estimateFileSize(filteredData.length, "excel")}
                          </span>
                        </span>
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Unduh laporan sebagai berkas Excel (.xlsx)</TooltipContent>
                  </Tooltip>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        onClick={() => openExportConfirm("pdf")}
                        disabled={filteredData.length === 0}
                        variant="outline"
                        className="h-auto w-full justify-start gap-3 py-3"
                        style={{ borderColor: ITS.primary, color: ITS.primary }}
                      >
                        <FileText className="h-5 w-5 shrink-0" aria-hidden="true" />
                        <span className="flex flex-col items-start">
                          <span className="text-sm font-semibold">Export PDF</span>
                          <span className="text-[11px] font-normal opacity-80">
                            .pdf · ~{estimateFileSize(filteredData.length, "pdf")}
                          </span>
                        </span>
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Cetak atau simpan laporan sebagai PDF</TooltipContent>
                  </Tooltip>
                </div>

                {filteredData.length === 0 && !loading && (
                  <p className="text-center text-[11px] text-slate-400">
                    Tidak ada data untuk diexport. Sesuaikan filter terlebih dahulu.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ── Export confirm / progress / result dialog ───────────────── */}
        <Dialog
          open={exportStage !== "idle"}
          onOpenChange={(open) => !open && closeExportDialog()}
        >
          <DialogContent className="sm:max-w-md">
            {(exportStage === "confirm" || exportStage === "error") && exportFormat && (
              <>
                <DialogHeader>
                  <DialogTitle>Export Laporan</DialogTitle>
                  <DialogDescription>
                    Tinjau detail berikut sebelum mengunduh laporan.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Format</span>
                    <span className="font-medium text-slate-800">
                      {exportFormat === "excel" ? "Excel (.xlsx)" : "PDF (.pdf)"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Jumlah data</span>
                    <span className="font-medium text-slate-800">{filteredData.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Rentang tanggal</span>
                    <span className="text-right font-medium text-slate-800">
                      {appliedDateFrom || appliedDateTo
                        ? `${appliedDateFrom ? formatDate(appliedDateFrom) : "Awal"} – ${
                            appliedDateTo ? formatDate(appliedDateTo) : "Sekarang"
                          }`
                        : "Semua tanggal"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Filter digunakan</span>
                    <span className="text-right font-medium text-slate-800">
                      {filterSummaryChips.length > 0 ? filterSummaryChips.join(", ") : "Tidak ada"}
                    </span>
                  </div>
                </div>

                {exportStage === "error" && (
                  <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{exportErrorMsg}</span>
                  </div>
                )}

                <DialogFooter className="gap-2 sm:gap-2">
                  <Button variant="outline" onClick={closeExportDialog}>
                    Batal
                  </Button>
                  <Button
                    onClick={runExport}
                    style={{ backgroundColor: ITS.primary }}
                    className="gap-2 text-white"
                  >
                    {exportStage === "error" ? (
                      <>
                        <RotateCcw className="h-4 w-4" /> Coba Lagi
                      </>
                    ) : (
                      "Export Sekarang"
                    )}
                  </Button>
                </DialogFooter>
              </>
            )}

            {(exportStage === "fetching" ||
              exportStage === "building" ||
              exportStage === "preparing") && (
              <div className="flex flex-col items-center gap-4 py-6 text-center">
                <Loader2 className="h-8 w-8 animate-spin" style={{ color: ITS.primary }} />
                <div className="w-full space-y-2">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <motion.div
                      className="h-full rounded-full"
                      style={{ backgroundColor: ITS.primary }}
                      initial={{ width: "10%" }}
                      animate={{
                        width:
                          exportStage === "fetching"
                            ? "35%"
                            : exportStage === "building"
                              ? "70%"
                              : "95%",
                      }}
                      transition={{ duration: 0.3 }}
                    />
                  </div>
                  <p className="text-sm font-medium text-slate-700">
                    {exportStage === "fetching" && "Mengambil data..."}
                    {exportStage === "building" && "Membuat file..."}
                    {exportStage === "preparing" && "Menyiapkan unduhan..."}
                  </p>
                </div>
              </div>
            )}

            {exportStage === "done" && (
              <div className="flex flex-col items-center gap-3 py-6 text-center">
                <CheckCircle2 className="h-10 w-10 text-emerald-500" aria-hidden="true" />
                <p className="text-sm font-medium text-slate-700">Laporan berhasil diexport.</p>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  );
}