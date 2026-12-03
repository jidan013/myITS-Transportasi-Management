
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
import {
  type LucideIcon,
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
  Download,
  Loader2,
  AlertTriangle,
  Eye,
} from "lucide-react";

import { getAllBookings } from "@/lib/services/booking-service";
import type { Booking, BookingStatus } from "@/types/booking";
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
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

// ─────────────────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────────────────

type LaporanStatus = BookingStatus;
type StatusFilter = LaporanStatus | "all";

interface DashboardStats {
  total: number;
  disetujui: number;
  menunggu: number;
  ditolak: number;
}

interface FilterFormValues {
  status: StatusFilter;
  unitKerja: string;
  kendaraan: string;
}

type ExportFormat = "excel" | "pdf";

type ExportStage =
  | "idle"
  | "confirm"
  | "fetching"
  | "building"
  | "preparing"
  | "done"
  | "error";

// ─────────────────────────────────────────────────────────────────────────────
// ITS BRAND TOKENS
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

const ITS_HEX = {
  primary: "005BAC",
  secondary2: "0D47A1",
  accent: "00AEEF",
};

const STATUS_META: Record<
  LaporanStatus,
  {
    label: string;
    hex: string;
    icon: LucideIcon;
    badgeClass: string;
  }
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

const PAGE_SIZE = 10;

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return "-";

  const date = new Date(dateStr);

  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatDateInput(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function parseDate(value?: string | null): Date | null {
  if (!value) return null;

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}

function getBookingStatus(booking: Booking): LaporanStatus {
  return booking.status;
}

function calcTrend(
  bookings: Booking[],
  field: "all" | LaporanStatus
): number {
  const now = new Date();

  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const previousMonth = currentMonth === 0 ? 11 : currentMonth - 1;
  const previousYear =
    currentMonth === 0 ? currentYear - 1 : currentYear;

  const isInMonth = (
    booking: Booking,
    month: number,
    year: number
  ): boolean => {
    const date = parseDate(booking.tanggal_pinjam);

    if (!date) return false;

    return date.getMonth() === month && date.getFullYear() === year;
  };

  const matchesStatus = (booking: Booking): boolean =>
    field === "all" || getBookingStatus(booking) === field;

  const currentTotal = bookings.filter(
    (booking) =>
      matchesStatus(booking) &&
      isInMonth(booking, currentMonth, currentYear)
  ).length;

  const previousTotal = bookings.filter(
    (booking) =>
      matchesStatus(booking) &&
      isInMonth(booking, previousMonth, previousYear)
  ).length;

  if (previousTotal === 0) {
    return currentTotal > 0 ? 100 : 0;
  }

  return Math.round(
    ((currentTotal - previousTotal) / previousTotal) * 100
  );
}

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}

function estimateFileSize(
  rowCount: number,
  format: ExportFormat
): string {
  const bytesPerRow = format === "excel" ? 180 : 260;
  const base = format === "excel" ? 9_000 : 6_000;
  const bytes = base + rowCount * bytesPerRow;

  if (bytes < 1024) return `${bytes} B`;

  const kb = bytes / 1024;

  if (kb < 1024) return `${kb.toFixed(0)} KB`;

  return `${(kb / 1024).toFixed(1)} MB`;
}

function escapeHtml(value: unknown): string {
  return String(value ?? "-")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function getStatusLabel(status: LaporanStatus): string {
  return STATUS_META[status].label;
}

function getVehicleName(booking: Booking): string {
  return booking.vehicle?.nama_kendaraan ?? "-";
}

function getVehiclePlate(booking: Booking): string {
  return booking.vehicle?.nomor_polisi ?? "-";
}

// ─────────────────────────────────────────────────────────────────────────────
// SMALL UI PRIMITIVES
// ─────────────────────────────────────────────────────────────────────────────

function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn("animate-pulse rounded-md bg-slate-200", className)}
    />
  );
}

function Avatar({ name }: { name: string }) {
  const initials = getInitials(name);

  const colorIndex =
    name.length > 0
      ? name.charCodeAt(0) % AVATAR_COLORS.length
      : 0;

  return (
    <div
      className={cn(
        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white",
        AVATAR_COLORS[colorIndex]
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
  icon: LucideIcon;
  loading: boolean;
  accent: string;
}

function StatCard({
  label,
  value,
  trend,
  icon: Icon,
  loading,
  accent,
}: StatCardProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-center justify-between">
        <span
          className="flex h-9 w-9 items-center justify-center rounded-lg"
          style={{
            backgroundColor: `${accent}14`,
            color: accent,
          }}
          aria-hidden="true"
        >
          <Icon className="h-[18px] w-[18px]" />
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

      <p className="mt-4 text-[13px] font-medium text-slate-500">
        {label}
      </p>

      {loading ? (
        <Skeleton className="mt-1.5 h-8 w-16" />
      ) : (
        <p className="mt-1 text-3xl font-bold tabular-nums text-slate-900">
          {value}
        </p>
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
  onChange: (value: string) => void;
  placeholder: string;
}) {
  const selected = value
    ? parseDate(`${value}T00:00:00`)
    : undefined;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className={cn(
            "h-10 w-full justify-start gap-2 text-left text-sm font-normal",
            !value && "text-slate-400"
          )}
          aria-label={label}
        >
          <CalendarDays
            className="h-4 w-4 shrink-0 text-slate-400"
            aria-hidden="true"
          />
          {value ? formatDate(value) : placeholder}
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={selected ?? undefined}
          onSelect={(date) =>
            onChange(date ? formatDateInput(date) : "")
          }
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

  const requestIdRef = useRef(0);

  // Instant search.
  const [searchTerm, setSearchTerm] = useState("");

  // Structured filters.
  const form = useForm<FilterFormValues>({
    defaultValues: {
      status: "all",
      unitKerja: "all",
      kendaraan: "all",
    },
  });

  const [appliedFilters, setAppliedFilters] =
    useState<FilterFormValues>({
      status: "all",
      unitKerja: "all",
      kendaraan: "all",
    });

  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [appliedDateFrom, setAppliedDateFrom] = useState("");
  const [appliedDateTo, setAppliedDateTo] = useState("");

  // Table.
  const [sorting, setSorting] = useState<SortingState>([
    { id: "tanggal_pinjam", desc: true },
  ]);

  const [page, setPage] = useState(1);

  // Export.
  const [exportFormat, setExportFormat] =
    useState<ExportFormat | null>(null);

  const [exportStage, setExportStage] =
    useState<ExportStage>("idle");

  const [exportErrorMsg, setExportErrorMsg] = useState("");

  // ── DATA FETCHING ─────────────────────────────────────────────────────────

  const fetchData = useCallback(async (showLoading = true) => {
    const requestId = ++requestIdRef.current;

    if (showLoading) {
      setLoading(true);
    } else {
      setIsRefreshing(true);
    }

    setError(null);

    try {
      const response = await getAllBookings();

      if (requestId !== requestIdRef.current) return;

      setData(response.data ?? []);
    } catch {
      if (requestId !== requestIdRef.current) return;

      setError(
        "Gagal memuat data laporan. Periksa koneksi Anda dan coba lagi."
      );

      setData([]);
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
        setIsRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    void fetchData(true);

    return () => {
      requestIdRef.current += 1;
    };
  }, [fetchData]);

  // ── FILTER OPTIONS ────────────────────────────────────────────────────────

  const unitOptions = useMemo(() => {
    const values = new Set<string>();

    data.forEach((booking) => {
      if (booking.unit_kerja) {
        values.add(booking.unit_kerja);
      }
    });

    return Array.from(values).sort((a, b) =>
      a.localeCompare(b, "id")
    );
  }, [data]);

  const vehicleOptions = useMemo(() => {
    const values = new Set<string>();

    data.forEach((booking) => {
      const vehicleName = booking.vehicle?.nama_kendaraan;

      if (vehicleName) {
        values.add(vehicleName);
      }
    });

    return Array.from(values).sort((a, b) =>
      a.localeCompare(b, "id")
    );
  }, [data]);

  // ── DASHBOARD STATISTICS ──────────────────────────────────────────────────

  const stats = useMemo<DashboardStats>(
    () => ({
      total: data.length,
      disetujui: data.filter(
        (booking) => booking.status === "disetujui"
      ).length,
      menunggu: data.filter(
        (booking) => booking.status === "menunggu"
      ).length,
      ditolak: data.filter(
        (booking) => booking.status === "ditolak"
      ).length,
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

  // ── FILTERING ─────────────────────────────────────────────────────────────

  const filteredData = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase();

    return data.filter((item) => {
      const searchableValues = [
        String(item.id ?? ""),
        item.nama ?? "",
        String(item.nrp ?? ""),
        item.unit_kerja ?? "",
        item.vehicle?.nama_kendaraan ?? "",
        item.vehicle?.nomor_polisi ?? "",
      ];

      const matchesSearch =
        keyword.length === 0 ||
        searchableValues.some((value) =>
          value.toLowerCase().includes(keyword)
        );

      const matchesStatus =
        appliedFilters.status === "all" ||
        item.status === appliedFilters.status;

      const matchesUnit =
        appliedFilters.unitKerja === "all" ||
        item.unit_kerja === appliedFilters.unitKerja;

      const matchesVehicle =
        appliedFilters.kendaraan === "all" ||
        item.vehicle?.nama_kendaraan === appliedFilters.kendaraan;

      const itemDate = item.tanggal_pinjam?.slice(0, 10) ?? "";

      const matchesStartDate =
        !appliedDateFrom || itemDate >= appliedDateFrom;

      const matchesEndDate =
        !appliedDateTo || itemDate <= appliedDateTo;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesUnit &&
        matchesVehicle &&
        matchesStartDate &&
        matchesEndDate
      );
    });
  }, [
    data,
    searchTerm,
    appliedFilters,
    appliedDateFrom,
    appliedDateTo,
  ]);

  const activeFilterCount =
    (appliedFilters.status !== "all" ? 1 : 0) +
    (appliedFilters.unitKerja !== "all" ? 1 : 0) +
    (appliedFilters.kendaraan !== "all" ? 1 : 0) +
    (appliedDateFrom || appliedDateTo ? 1 : 0) +
    (searchTerm.trim() ? 1 : 0);

  const applyFilters = form.handleSubmit((values) => {
    if (dateFrom && dateTo && dateFrom > dateTo) {
      toast.error("Rentang tanggal tidak valid", {
        description: "Tanggal awal tidak boleh melewati tanggal akhir.",
      });
      return;
    }

    setAppliedFilters(values);
    setAppliedDateFrom(dateFrom);
    setAppliedDateTo(dateTo);
    setPage(1);
  });

  const resetFilters = useCallback(() => {
    form.reset({
      status: "all",
      unitKerja: "all",
      kendaraan: "all",
    });

    setDateFrom("");
    setDateTo("");
    setAppliedFilters({
      status: "all",
      unitKerja: "all",
      kendaraan: "all",
    });
    setAppliedDateFrom("");
    setAppliedDateTo("");
    setSearchTerm("");
    setPage(1);
  }, [form]);

  // ── TABLE COLUMNS ─────────────────────────────────────────────────────────

  const columns = useMemo<ColumnDef<Booking>[]>(
    () => [
      {
        accessorKey: "tanggal_pinjam",
        header: "Tanggal Pinjam",
        cell: ({ row }) => (
          <span
            className="text-xs font-semibold"
            style={{ color: ITS.primary }}
          >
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
              <p className="text-[11px] text-slate-400">
                {row.original.vehicle.nomor_polisi}
              </p>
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
          <span className="text-xs text-slate-500">
            {formatDate(row.original.tanggal_kembali)}
          </span>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => (
          <StatusBadge status={row.original.status} />
        ),
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        cell: () => (
          <Button
            type="button"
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

  const totalPages = Math.max(
    1,
    Math.ceil(sortedRows.length / PAGE_SIZE)
  );

  const pageRows = sortedRows.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );

  const visiblePageNumbers = useMemo(() => {
    const start = Math.max(
      1,
      Math.min(page - 2, totalPages - 4)
    );

    const end = Math.min(totalPages, start + 4);

    return Array.from(
      { length: end - start + 1 },
      (_, index) => start + index
    );
  }, [page, totalPages]);

  useEffect(() => {
    setPage((currentPage) =>
      Math.min(Math.max(currentPage, 1), totalPages)
    );
  }, [totalPages]);

  // ── EXPORT PDF ────────────────────────────────────────────────────────────

  const handleExportPDF = useCallback(() => {
    if (filteredData.length === 0) {
      throw new Error("Tidak ada data untuk diexport.");
    }

    const rows = filteredData
      .map(
        (item) => `
          <tr>
            <td>${escapeHtml(item.id)}</td>
            <td>${escapeHtml(item.nama)}</td>
            <td>${escapeHtml(item.nrp)}</td>
            <td>${escapeHtml(item.unit_kerja)}</td>
            <td>${escapeHtml(getVehicleName(item))} (${escapeHtml(getVehiclePlate(item))})</td>
            <td>${escapeHtml(formatDate(item.tanggal_pinjam))}</td>
            <td>${escapeHtml(formatDate(item.tanggal_kembali))}</td>
            <td>${escapeHtml(item.keperluan)}</td>
            <td>${escapeHtml(getStatusLabel(item.status))}</td>
          </tr>
        `
      )
      .join("");

    const generatedAt = new Date().toLocaleString("id-ID");

    const html = `<!DOCTYPE html>
      <html lang="id">
        <head>
          <meta charset="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <title>Laporan Peminjaman Kendaraan</title>
          <style>
            @page {
              size: landscape;
              margin: 14mm;
            }

            * {
              box-sizing: border-box;
            }

            body {
              font-family: Arial, sans-serif;
              padding: 12px;
              font-size: 12px;
              color: #1a1a1a;
            }

            h1 {
              font-size: 18px;
              margin-bottom: 4px;
              color: #005BAC;
            }

            .subtitle {
              color: #666;
              margin-bottom: 16px;
              font-size: 11px;
            }

            table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 12px;
            }

            th {
              background: #EEF4FB;
              color: #005BAC;
              text-align: left;
              padding: 8px 10px;
              border: 1px solid #e2e8f0;
              font-size: 10px;
              text-transform: uppercase;
              letter-spacing: 0.5px;
            }

            td {
              padding: 8px 10px;
              border: 1px solid #e2e8f0;
              font-size: 11px;
              vertical-align: top;
            }

            tr:nth-child(even) {
              background: #f8fafc;
            }

            .footer {
              margin-top: 16px;
              font-size: 10px;
              color: #999;
              border-top: 1px solid #eee;
              padding-top: 12px;
            }

            @media print {
              body {
                padding: 0;
              }

              thead {
                display: table-header-group;
              }

              tr {
                page-break-inside: avoid;
              }
            }
          </style>
        </head>

        <body>
          <h1>Laporan Peminjaman Kendaraan</h1>

          <p class="subtitle">
            Dicetak: ${escapeHtml(generatedAt)}
            · Total: ${filteredData.length} data
          </p>

          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Nama</th>
                <th>NRP</th>
                <th>Unit Kerja</th>
                <th>Kendaraan</th>
                <th>Tgl Pinjam</th>
                <th>Tgl Kembali</th>
                <th>Keperluan</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              ${rows}
            </tbody>
          </table>

          <div class="footer">
            Laporan generated by MyTransportasi BMA ITS
          </div>
        </body>
      </html>`;

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      throw new Error("Popup diblokir oleh browser.");
    }

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();

    printWindow.onload = () => {
      printWindow.focus();
      printWindow.print();
    };
  }, [filteredData]);

  // ── EXPORT EXCEL ──────────────────────────────────────────────────────────

  const handleExportExcel = useCallback(() => {
    if (filteredData.length === 0) {
      throw new Error("Tidak ada data untuk diexport.");
    }

    const generatedAt = new Date().toLocaleString("id-ID");

    const thinBorder = {
      top: { style: "thin", color: { rgb: "D1D5DB" } },
      bottom: { style: "thin", color: { rgb: "D1D5DB" } },
      left: { style: "thin", color: { rgb: "D1D5DB" } },
      right: { style: "thin", color: { rgb: "D1D5DB" } },
    } as const;

    const titleStyle = {
      font: {
        bold: true,
        sz: 16,
        color: { rgb: "FFFFFF" },
      },
      fill: {
        fgColor: { rgb: ITS_HEX.primary },
      },
      alignment: {
        horizontal: "center",
        vertical: "center",
      },
    } as const;

    const subtitleStyle = {
      font: {
        italic: true,
        sz: 10,
        color: { rgb: "FFFFFF" },
      },
      fill: {
        fgColor: { rgb: ITS_HEX.primary },
      },
      alignment: {
        horizontal: "center",
        vertical: "center",
      },
    } as const;

    const headerStyle = {
      font: {
        bold: true,
        sz: 10,
        color: { rgb: "FFFFFF" },
      },
      fill: {
        fgColor: { rgb: ITS_HEX.primary },
      },
      alignment: {
        horizontal: "center",
        vertical: "center",
        wrapText: true,
      },
      border: thinBorder,
    } as const;

    const bodyStyle = (zebra: boolean) => ({
      font: {
        sz: 10,
        color: { rgb: "1F2937" },
      },
      fill: zebra
        ? { fgColor: { rgb: "F1F5F9" } }
        : undefined,
      alignment: {
        vertical: "center",
        wrapText: true,
      },
      border: thinBorder,
    });

    // Ringkasan sheet.
    const summaryRows: (string | number)[][] = [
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

    const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);

    wsSummary["!cols"] = [
      { wch: 26 },
      { wch: 24 },
    ];

    wsSummary["!merges"] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 1 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 1 } },
    ];

    if (wsSummary["A1"]) {
      wsSummary["A1"].s = titleStyle;
    }

    if (wsSummary["A2"]) {
      wsSummary["A2"].s = subtitleStyle;
    }

    if (wsSummary["A4"]) {
      wsSummary["A4"].s = {
        font: {
          bold: true,
          sz: 11,
          color: { rgb: ITS_HEX.primary },
        },
      };
    }

    const summaryLabelRows = [5, 6, 7, 8, 10, 11];

    summaryLabelRows.forEach((rowNumber) => {
      const labelCell = `A${rowNumber}`;
      const valueCell = `B${rowNumber}`;

      if (wsSummary[labelCell]) {
        wsSummary[labelCell].s = {
          font: {
            sz: 10,
            color: { rgb: "374151" },
          },
        };
      }

      if (wsSummary[valueCell]) {
        wsSummary[valueCell].s = {
          font: {
            bold: true,
            sz: 10,
            color: { rgb: "111827" },
          },
        };
      }
    });

    // Log peminjaman sheet.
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

    const bodyRows: (string | number)[][] = filteredData.map(
      (item, index) => [
        index + 1,
        formatDate(item.tanggal_pinjam),
        item.nama ?? "-",
        String(item.nrp ?? "-"),
        item.unit_kerja ?? "-",
        getVehicleName(item),
        getVehiclePlate(item),
        formatDate(item.tanggal_kembali),
        item.keperluan ?? "-",
        getStatusLabel(item.status),
      ]
    );

    const logRows: (string | number)[][] = [
      ["LOG PEMINJAMAN KENDARAAN"],
      [
        `Dicetak: ${generatedAt}  |  Total data: ${filteredData.length}`,
      ],
      [],
      header,
      ...bodyRows,
    ];

    const wsLog = XLSX.utils.aoa_to_sheet(logRows);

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
      {
        s: { r: 0, c: 0 },
        e: { r: 0, c: header.length - 1 },
      },
      {
        s: { r: 1, c: 0 },
        e: { r: 1, c: header.length - 1 },
      },
    ];

    if (wsLog["A1"]) {
      wsLog["A1"].s = titleStyle;
    }

    if (wsLog["A2"]) {
      wsLog["A2"].s = subtitleStyle;
    }

    const headerRowIndex = 3;

    for (let columnIndex = 0; columnIndex < header.length; columnIndex++) {
      const cellRef = XLSX.utils.encode_cell({
        r: headerRowIndex,
        c: columnIndex,
      });

      if (wsLog[cellRef]) {
        wsLog[cellRef].s = headerStyle;
      }
    }

    for (let rowIndex = 0; rowIndex < bodyRows.length; rowIndex++) {
      const excelRow = headerRowIndex + 1 + rowIndex;
      const zebra = rowIndex % 2 === 1;

      for (
        let columnIndex = 0;
        columnIndex < header.length;
        columnIndex++
      ) {
        const cellRef = XLSX.utils.encode_cell({
          r: excelRow,
          c: columnIndex,
        });

        if (!wsLog[cellRef]) continue;

        wsLog[cellRef].s = bodyStyle(zebra);
      }

      const statusCellRef = XLSX.utils.encode_cell({
        r: excelRow,
        c: header.length - 1,
      });

      const rawStatus = filteredData[rowIndex]?.status;

      if (wsLog[statusCellRef] && rawStatus) {
        wsLog[statusCellRef].s = {
          ...bodyStyle(zebra),
          font: {
            bold: true,
            sz: 10,
            color: {
              rgb: STATUS_META[rawStatus].hex,
            },
          },
          alignment: {
            horizontal: "center",
            vertical: "center",
          },
        };
      }
    }

    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      wsSummary,
      "Ringkasan"
    );

    XLSX.utils.book_append_sheet(
      workbook,
      wsLog,
      "Log Peminjaman"
    );

    const fileDate = new Date().toISOString().slice(0, 10);

    XLSX.writeFile(
      workbook,
      `laporan-peminjaman-kendaraan-${fileDate}.xlsx`
    );
  }, [filteredData, stats]);

  // ── EXPORT FLOW ───────────────────────────────────────────────────────────

  const openExportConfirm = useCallback(
    (format: ExportFormat) => {
      if (filteredData.length === 0) return;

      setExportFormat(format);
      setExportErrorMsg("");
      setExportStage("confirm");
    },
    [filteredData.length]
  );

  const runExport = useCallback(async () => {
    if (!exportFormat) return;

    try {
      setExportStage("fetching");

      await new Promise<void>((resolve) =>
        window.setTimeout(resolve, 250)
      );

      setExportStage("building");

      await new Promise<void>((resolve) =>
        window.setTimeout(resolve, 250)
      );

      if (exportFormat === "excel") {
        handleExportExcel();
      } else {
        handleExportPDF();
      }

      setExportStage("preparing");

      await new Promise<void>((resolve) =>
        window.setTimeout(resolve, 200)
      );

      setExportStage("done");

      toast.success("Laporan berhasil diexport.");

      window.setTimeout(() => {
        setExportStage("idle");
        setExportFormat(null);
      }, 900);
    } catch (exportError) {
      setExportErrorMsg(
        exportError instanceof Error
          ? exportError.message
          : "Terjadi kesalahan saat export."
      );

      setExportStage("error");
    }
  }, [exportFormat, handleExportExcel, handleExportPDF]);

  const closeExportDialog = useCallback(() => {
    const isExporting =
      exportStage === "fetching" ||
      exportStage === "building" ||
      exportStage === "preparing";

    if (isExporting) return;

    setExportStage("idle");
    setExportFormat(null);
    setExportErrorMsg("");
  }, [exportStage]);

  // ── FILTER SUMMARY ────────────────────────────────────────────────────────

  const filterSummaryChips = useMemo(() => {
    const chips: string[] = [];

    if (appliedFilters.status !== "all") {
      chips.push(STATUS_META[appliedFilters.status].label);
    }

    if (appliedFilters.unitKerja !== "all") {
      chips.push(appliedFilters.unitKerja);
    }

    if (appliedFilters.kendaraan !== "all") {
      chips.push(appliedFilters.kendaraan);
    }

    if (appliedDateFrom || appliedDateTo) {
      chips.push(
        `${appliedDateFrom ? formatDate(appliedDateFrom) : "Awal"} – ${
          appliedDateTo ? formatDate(appliedDateTo) : "Sekarang"
        }`
      );
    }

    if (searchTerm.trim()) {
      chips.push(`"${searchTerm.trim()}"`);
    }

    return chips;
  }, [
    appliedFilters,
    appliedDateFrom,
    appliedDateTo,
    searchTerm,
  ]);

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────────────────

  return (
    <TooltipProvider delayDuration={200}>
      <div className="min-h-screen w-full bg-[#F8FAFC] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="mx-auto max-w-[1400px] space-y-6">
          {/* HEADER */}
          <div className="space-y-1">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-xs text-slate-400"
            >
              <span>Dashboard</span>
              <ChevronRight
                className="h-3 w-3"
                aria-hidden="true"
              />
              <span
                className="font-medium"
                style={{ color: ITS.primary }}
              >
                Export Laporan
              </span>
            </nav>

            <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2.5">
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                    Export Laporan
                  </h1>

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
                  Filter, pratinjau, dan unduh laporan peminjaman
                  kendaraan BMA ITS.
                </p>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void fetchData(false)}
                disabled={loading || isRefreshing}
                className="gap-2"
              >
                <Loader2
                  className={cn(
                    "h-3.5 w-3.5",
                    isRefreshing && "animate-spin"
                  )}
                  aria-hidden="true"
                />
                Perbarui data
              </Button>
            </div>
          </div>

          {/* ERROR BANNER */}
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
                  <AlertTriangle
                    className="h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  {error}
                </span>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => void fetchData(true)}
                  className="h-7 text-red-700 hover:bg-red-100"
                >
                  Coba Lagi
                </Button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* STATISTICS */}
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
            {/* LEFT COLUMN */}
            <div className="min-w-0 space-y-6">
              {/* FILTER PANEL */}
              <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
                  <ListFilter
                    className="h-4 w-4"
                    style={{ color: ITS.primary }}
                    aria-hidden="true"
                  />

                  <h2 className="text-sm font-semibold text-slate-900">
                    Filter Laporan
                  </h2>

                  {activeFilterCount > 0 && (
                    <Badge
                      className="ml-1 h-5 px-1.5 text-[10px]"
                      style={{ backgroundColor: ITS.primary }}
                    >
                      {activeFilterCount} aktif
                    </Badge>
                  )}
                </div>

                <form
                  onSubmit={applyFilters}
                  className="space-y-4 px-5 py-4"
                >
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {/* SEARCH */}
                    <div className="space-y-1.5 sm:col-span-2 lg:col-span-1">
                      <label className="text-xs font-medium text-slate-600">
                        Kata Kunci
                      </label>

                      <div className="relative">
                        <Search
                          className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                          aria-hidden="true"
                        />

                        <Input
                          value={searchTerm}
                          onChange={(event) => {
                            setSearchTerm(event.target.value);
                            setPage(1);
                          }}
                          placeholder="Nama, NRP, kendaraan..."
                          className="h-10 pl-8"
                          aria-label="Cari berdasarkan kata kunci"
                        />
                      </div>
                    </div>

                    {/* STATUS */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-600">
                        Status Peminjaman
                      </label>

                      <Select
                        value={form.watch("status")}
                        onValueChange={(value) =>
                          form.setValue(
                            "status",
                            value as StatusFilter
                          )
                        }
                      >
                        <SelectTrigger
                          className="h-10"
                          aria-label="Filter status peminjaman"
                        >
                          <SelectValue />
                        </SelectTrigger>

                        <SelectContent>
                          <SelectItem value="all">
                            Semua Status
                          </SelectItem>
                          <SelectItem value="disetujui">
                            Disetujui
                          </SelectItem>
                          <SelectItem value="menunggu">
                            Menunggu
                          </SelectItem>
                          <SelectItem value="ditolak">
                            Ditolak
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* UNIT */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-600">
                        Unit/Fakultas
                      </label>

                      <Select
                        value={form.watch("unitKerja")}
                        onValueChange={(value) =>
                          form.setValue("unitKerja", value)
                        }
                      >
                        <SelectTrigger
                          className="h-10"
                          aria-label="Filter unit atau fakultas"
                        >
                          <SelectValue />
                        </SelectTrigger>

                        <SelectContent>
                          <SelectItem value="all">
                            Semua Unit
                          </SelectItem>

                          {unitOptions.map((unit) => (
                            <SelectItem key={unit} value={unit}>
                              {unit}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* VEHICLE */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-600">
                        Kendaraan
                      </label>

                      <Select
                        value={form.watch("kendaraan")}
                        onValueChange={(value) =>
                          form.setValue("kendaraan", value)
                        }
                      >
                        <SelectTrigger
                          className="h-10"
                          aria-label="Filter kendaraan"
                        >
                          <SelectValue />
                        </SelectTrigger>

                        <SelectContent>
                          <SelectItem value="all">
                            Semua Kendaraan
                          </SelectItem>

                          {vehicleOptions.map((vehicle) => (
                            <SelectItem
                              key={vehicle}
                              value={vehicle}
                            >
                              {vehicle}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* DATE FROM */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-600">
                        Dari Tanggal
                      </label>

                      <DateField
                        label="Dari tanggal"
                        value={dateFrom}
                        onChange={setDateFrom}
                        placeholder="Pilih tanggal"
                      />
                    </div>

                    {/* DATE TO */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-600">
                        Sampai Tanggal
                      </label>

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
                      <ListFilter
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                      Terapkan Filter
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      onClick={resetFilters}
                      className="gap-2"
                    >
                      <RotateCcw
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                      Reset Filter
                    </Button>
                  </div>
                </form>
              </div>

              {/* TABLE PREVIEW */}
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      Pratinjau Data
                    </h2>

                    <p className="mt-0.5 text-xs text-slate-400">
                      {filteredData.length} dari {data.length} total data
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      {table.getHeaderGroups().map((headerGroup) => (
                        <tr
                          key={headerGroup.id}
                          className="sticky top-0 z-10 text-[11px] font-semibold uppercase tracking-wide"
                          style={{
                            backgroundColor: ITS.bgTint,
                            color: ITS.primary,
                          }}
                        >
                          {headerGroup.headers.map((header) => {
                            const canSort =
                              header.column.getCanSort();

                            const sortDirection =
                              header.column.getIsSorted();

                            return (
                              <th
                                key={header.id}
                                className="px-4 py-3 text-left sm:px-5"
                              >
                                {header.isPlaceholder ? null : (
                                  <button
                                    type="button"
                                    onClick={header.column.getToggleSortingHandler()}
                                    disabled={!canSort}
                                    className={cn(
                                      "inline-flex items-center gap-1",
                                      canSort &&
                                        "cursor-pointer select-none"
                                    )}
                                  >
                                    {flexRender(
                                      header.column.columnDef.header,
                                      header.getContext()
                                    )}

                                    {canSort &&
                                      (sortDirection === "asc" ? (
                                        <ChevronUp
                                          className="h-3 w-3"
                                          aria-hidden="true"
                                        />
                                      ) : sortDirection === "desc" ? (
                                        <ChevronDown
                                          className="h-3 w-3"
                                          aria-hidden="true"
                                        />
                                      ) : (
                                        <ChevronsUpDown
                                          className="h-3 w-3 opacity-40"
                                          aria-hidden="true"
                                        />
                                      ))}
                                  </button>
                                )}
                              </th>
                            );
                          })}
                        </tr>
                      ))}
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {loading ? (
                        Array.from({ length: 5 }).map((_, rowIndex) => (
                          <tr key={rowIndex}>
                            {columns.map((column, columnIndex) => (
                              <td
                                key={`${column.id ?? columnIndex}`}
                                className="px-4 py-4 sm:px-5"
                              >
                                <Skeleton className="h-4 w-full max-w-[120px]" />
                              </td>
                            ))}
                          </tr>
                        ))
                      ) : pageRows.length === 0 ? (
                        <tr>
                          <td
                            colSpan={columns.length}
                            className="px-5 py-14 text-center"
                          >
                            <div className="flex flex-col items-center gap-2 text-slate-400">
                              <Search
                                className="h-7 w-7"
                                aria-hidden="true"
                              />

                              <p className="text-sm">
                                Tidak ada data yang sesuai filter.
                              </p>

                              <Button
                                type="button"
                                variant="link"
                                size="sm"
                                onClick={resetFilters}
                              >
                                Reset Filter
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        pageRows.map((row) => (
                          <tr
                            key={row.id}
                            className="transition-colors hover:bg-slate-50"
                          >
                            {row.getVisibleCells().map((cell) => (
                              <td
                                key={cell.id}
                                className="px-4 py-3.5 sm:px-5"
                              >
                                {flexRender(
                                  cell.column.columnDef.cell,
                                  cell.getContext()
                                )}
                              </td>
                            ))}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* PAGINATION */}
                {!loading && filteredData.length > 0 && (
                  <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row">
                    <p className="text-xs text-slate-400">
                      {Math.min(
                        (page - 1) * PAGE_SIZE + 1,
                        sortedRows.length
                      )}
                      –
                      {Math.min(
                        page * PAGE_SIZE,
                        sortedRows.length
                      )}{" "}
                      dari {sortedRows.length} data
                    </p>

                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() =>
                          setPage((current) =>
                            Math.max(1, current - 1)
                          )
                        }
                        disabled={page === 1}
                        aria-label="Halaman sebelumnya"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </Button>

                      {visiblePageNumbers.map((pageNumber) => (
                        <Button
                          key={pageNumber}
                          type="button"
                          variant={
                            page === pageNumber ? "default" : "outline"
                          }
                          size="icon"
                          className="h-8 w-8 text-xs"
                          style={
                            page === pageNumber
                              ? { backgroundColor: ITS.primary }
                              : undefined
                          }
                          onClick={() => setPage(pageNumber)}
                          aria-label={`Halaman ${pageNumber}`}
                          aria-current={
                            page === pageNumber ? "page" : undefined
                          }
                        >
                          {pageNumber}
                        </Button>
                      ))}

                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() =>
                          setPage((current) =>
                            Math.min(totalPages, current + 1)
                          )
                        }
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

            {/* RIGHT COLUMN: EXPORT PANEL */}
            <div className="xl:sticky xl:top-6 xl:self-start">
              <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-2">
                  <Download
                    className="h-4 w-4"
                    style={{ color: ITS.primary }}
                    aria-hidden="true"
                  />

                  <h2 className="text-sm font-semibold text-slate-900">
                    Export Laporan
                  </h2>
                </div>

                {/* EXPORT SUMMARY */}
                <div
                  className="space-y-2 rounded-lg border p-3 text-xs"
                  style={{
                    backgroundColor: ITS.bgTint,
                    borderColor: "#DCEAF9",
                  }}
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
                        ? `${
                            appliedDateFrom
                              ? formatDate(appliedDateFrom)
                              : "Awal"
                          } – ${
                            appliedDateTo
                              ? formatDate(appliedDateTo)
                              : "Sekarang"
                          }`
                        : "Semua tanggal"}
                    </span>
                  </div>

                  <div className="flex justify-between text-slate-500">
                    <span>Filter aktif</span>
                    <span className="font-semibold text-slate-800">
                      {activeFilterCount}
                    </span>
                  </div>

                  {filterSummaryChips.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {filterSummaryChips.map((chip, index) => (
                        <span
                          key={`${chip}-${index}`}
                          className="rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600 ring-1 ring-slate-200"
                        >
                          {chip}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* EXPORT BUTTONS */}
                <div className="space-y-2">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        type="button"
                        onClick={() => openExportConfirm("excel")}
                        disabled={filteredData.length === 0 || loading}
                        className="h-auto w-full justify-start gap-3 py-3 text-white"
                        style={{ backgroundColor: "#0F9D58" }}
                      >
                        <FileSpreadsheet
                          className="h-5 w-5 shrink-0"
                          aria-hidden="true"
                        />

                        <span className="flex flex-col items-start">
                          <span className="text-sm font-semibold">
                            Export Excel
                          </span>

                          <span className="text-[11px] font-normal opacity-90">
                            .xlsx · ~
                            {estimateFileSize(
                              filteredData.length,
                              "excel"
                            )}
                          </span>
                        </span>
                      </Button>
                    </TooltipTrigger>

                    <TooltipContent>
                      Unduh laporan sebagai berkas Excel (.xlsx)
                    </TooltipContent>
                  </Tooltip>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        type="button"
                        onClick={() => openExportConfirm("pdf")}
                        disabled={filteredData.length === 0 || loading}
                        variant="outline"
                        className="h-auto w-full justify-start gap-3 py-3"
                        style={{
                          borderColor: ITS.primary,
                          color: ITS.primary,
                        }}
                      >
                        <FileText
                          className="h-5 w-5 shrink-0"
                          aria-hidden="true"
                        />

                        <span className="flex flex-col items-start">
                          <span className="text-sm font-semibold">
                            Export PDF
                          </span>

                          <span className="text-[11px] font-normal opacity-80">
                            .pdf · ~
                            {estimateFileSize(
                              filteredData.length,
                              "pdf"
                            )}
                          </span>
                        </span>
                      </Button>
                    </TooltipTrigger>

                    <TooltipContent>
                      Cetak atau simpan laporan sebagai PDF
                    </TooltipContent>
                  </Tooltip>
                </div>

                {filteredData.length === 0 && !loading && (
                  <p className="text-center text-[11px] text-slate-400">
                    Tidak ada data untuk diexport. Sesuaikan filter
                    terlebih dahulu.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* EXPORT CONFIRM / PROGRESS / RESULT DIALOG */}
        <Dialog
          open={exportStage !== "idle"}
          onOpenChange={(open) => {
            if (!open) closeExportDialog();
          }}
        >
          <DialogContent className="sm:max-w-md">
            {(exportStage === "confirm" ||
              exportStage === "error") &&
              exportFormat && (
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
                        {exportFormat === "excel"
                          ? "Excel (.xlsx)"
                          : "PDF / Print"}
                      </span>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-slate-500">
                        Jumlah data
                      </span>

                      <span className="font-medium text-slate-800">
                        {filteredData.length}
                      </span>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-slate-500">
                        Rentang tanggal
                      </span>

                      <span className="text-right font-medium text-slate-800">
                        {appliedDateFrom || appliedDateTo
                          ? `${
                              appliedDateFrom
                                ? formatDate(appliedDateFrom)
                                : "Awal"
                            } – ${
                              appliedDateTo
                                ? formatDate(appliedDateTo)
                                : "Sekarang"
                            }`
                          : "Semua tanggal"}
                      </span>
                    </div>

                    <div className="flex justify-between gap-4">
                      <span className="shrink-0 text-slate-500">
                        Filter digunakan
                      </span>

                      <span className="text-right font-medium text-slate-800">
                        {filterSummaryChips.length > 0
                          ? filterSummaryChips.join(", ")
                          : "Tidak ada"}
                      </span>
                    </div>
                  </div>

                  {exportStage === "error" && (
                    <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                      <AlertTriangle
                        className="mt-0.5 h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />

                      <span>{exportErrorMsg}</span>
                    </div>
                  )}

                  <DialogFooter className="gap-2 sm:gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={closeExportDialog}
                    >
                      Batal
                    </Button>

                    <Button
                      type="button"
                      onClick={() => void runExport()}
                      style={{ backgroundColor: ITS.primary }}
                      className="gap-2 text-white"
                    >
                      {exportStage === "error" ? (
                        <>
                          <RotateCcw className="h-4 w-4" />
                          Coba Lagi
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
                  <Loader2
                    className="h-8 w-8 animate-spin"
                    style={{ color: ITS.primary }}
                  />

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
                      {exportStage === "fetching" &&
                        "Menyiapkan data..."}
                      {exportStage === "building" &&
                        "Membuat file laporan..."}
                      {exportStage === "preparing" &&
                        "Menyiapkan hasil export..."}
                    </p>
                  </div>
                </div>
              )}

            {exportStage === "done" && (
              <div className="flex flex-col items-center gap-3 py-6 text-center">
                <CheckCircle2
                  className="h-10 w-10 text-emerald-500"
                  aria-hidden="true"
                />

                <p className="text-sm font-medium text-slate-700">
                  Laporan berhasil diexport.
                </p>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  );
}
