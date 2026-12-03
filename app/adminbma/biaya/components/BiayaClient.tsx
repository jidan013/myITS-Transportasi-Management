"use client";

import React, { useMemo, useState } from "react";
import { Download, Search, Bus, Car, Truck, Users, Info, FileSpreadsheet, FileText } from "lucide-react";
import Footer from "@/components/layouts/Footer";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export interface TarifObject {
  [key: string]: number;
}

export interface VehicleItem {
  name: string;
  kategori: string;
  kapasitas: number | null;
  tarif: TarifObject;
}

// ─────────────────────────────────────────────────────────────────────────────
// ITS BRAND TOKENS (consistent with the admin pages)
// ─────────────────────────────────────────────────────────────────────────────

const ITS = {
  primary: "#005BAC",
  secondary1: "#1976D2",
  secondary2: "#0D47A1",
  accent: "#00AEEF",
  bgSoft: "#F8FAFC",
  bgTint: "#EEF4FB",
};

// ─────────────────────────────────────────────────────────────────────────────
// DATA — unchanged
// ─────────────────────────────────────────────────────────────────────────────

const VEHICLE_RATES = {
  exclusive: [
    { name: "Hyundai H-1 XG CDRI NEXT GEN A/T", kategori: "Exclusive", kapasitas: 5, tarif: { "B-Dalam": 300000, "B-Luar": 400000, "C-Dalam": 400000, "C-Luar": 500000 } },
    { name: "Toyota Corolla Altis 1.8V A/T", kategori: "Exclusive", kapasitas: 3, tarif: { "B-Dalam": 300000, "B-Luar": 400000, "C-Dalam": 400000, "C-Luar": 500000 } },
    { name: "Toyota Vios G A/T", kategori: "Exclusive", kapasitas: 3, tarif: { "B-Dalam": 300000, "B-Luar": 400000, "C-Dalam": 400000, "C-Luar": 500000 } },
    { name: "Toyota HiAce", kategori: "Exclusive", kapasitas: 16, tarif: { "B-Dalam": 300000, "B-Luar": 400000, "C-Dalam": 400000, "C-Luar": 500000 } },
  ],
  operasional: [
    { name: "Bus Mandiri", kategori: "Operasional", kapasitas: 35, tarif: { "B-Dalam": 350000, "B-Luar": 500000, "C-Dalam": 700000, "C-Luar": 900000 } },
    { name: "Bus Biru", kategori: "Operasional", kapasitas: 27, tarif: { "B-Dalam": 350000, "B-Luar": 500000, "C-Dalam": 600000, "C-Luar": 800000 } },
    { name: "Bus Kuning", kategori: "Operasional", kapasitas: 28, tarif: { "B-Dalam": 350000, "B-Luar": 500000, "C-Dalam": 600000, "C-Luar": 800000 } },
    { name: "Toyota Grand New Innova", kategori: "Operasional", kapasitas: 7, tarif: { "B-Dalam": 200000, "B-Luar": 300000, "C-Dalam": 300000, "C-Luar": 400000 } },
    { name: "Toyota Avanza", kategori: "Operasional", kapasitas: 7, tarif: { "B-Dalam": 200000, "B-Luar": 300000, "C-Dalam": 300000, "C-Luar": 400000 } },
  ],
  angkutanBarang: [
    { name: "Truk Merah", kategori: "Angkutan Barang", kapasitas: null, tarif: { "B-Dalam": 300000, "B-Luar": 400000, "C-Dalam": 400000, "C-Luar": 500000 } },
    { name: "Truk Putih", kategori: "Angkutan Barang", kapasitas: null, tarif: { "B-Dalam": 200000, "B-Luar": 300000, "C-Dalam": 300000, "C-Luar": 400000 } },
    { name: "Grand Max", kategori: "Angkutan Barang", kapasitas: null, tarif: { "B-Dalam": 200000, "B-Luar": 300000, "C-Dalam": 300000, "C-Luar": 400000 } },
  ],
};

const ALL_ITEMS: VehicleItem[] = [
  ...VEHICLE_RATES.exclusive,
  ...VEHICLE_RATES.operasional,
  ...VEHICLE_RATES.angkutanBarang,
];

const CATEGORIES = ["All", "Exclusive", "Operasional", "Angkutan Barang"];
const FILTERS = ["All", "B-Dalam", "B-Luar", "C-Dalam", "C-Luar"];

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS — unchanged
// ─────────────────────────────────────────────────────────────────────────────

function formatIDR(value: number): string {
  if (value == null) return "";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

export function getIcon(kategori: string): React.ReactNode {
  switch (kategori) {
    case "Exclusive":
      return <Car className="h-5 w-5" aria-hidden="true" />;
    case "Operasional":
      return <Bus className="h-5 w-5" aria-hidden="true" />;
    case "Angkutan Barang":
      return <Truck className="h-5 w-5" aria-hidden="true" />;
    default:
      return null;
  }
}

function getIconSvg(kategori: string): string {
  switch (kategori) {
    case "Exclusive":
      return `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor"><circle cx="10" cy="10" r="8"/></svg>`;
    case "Operasional":
      return `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor"><rect x="3" y="6" width="14" height="8"/></svg>`;
    case "Angkutan Barang":
      return `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor"><polygon points="3,15 17,15 14,8 3,8"/></svg>`;
    default:
      return "";
  }
}

// Small per-category accent so cards read as grouped without needing a
// separate legend — Exclusive / Operasional / Angkutan Barang each get a
// distinct, ITS-consistent tint.
function getKategoriAccent(kategori: string): string {
  switch (kategori) {
    case "Exclusive":
      return ITS.secondary2;
    case "Operasional":
      return ITS.primary;
    case "Angkutan Barang":
      return "#B45309";
    default:
      return ITS.primary;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN PAGE
// ─────────────────────────────────────────────────────────────────────────────

export default function Page() {
  const [category, setCategory] = useState("All");
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    return ALL_ITEMS.filter((item) => {
      if (category !== "All" && item.kategori !== category) return false;
      if (query && !item.name.toLowerCase().includes(query.toLowerCase())) return false;
      return true;
    });
  }, [category, query]);

  function getTarifDisplay(item: VehicleItem): TarifObject {
    if (filter === "All") return item.tarif;
    return { [filter]: item.tarif[filter] ?? null };
  }

  function exportCSV() {
    const rows = [];
    const header = ["Kategori", "Nama Kendaraan", "Kapasitas", "Jenis Layanan", "Tarif (per 12 jam) (Rp)"];
    rows.push(header.join(","));

    filtered.forEach((item) => {
      const tarifs = getTarifDisplay(item);
      Object.entries(tarifs).forEach(([jenis, tarif]) => {
        rows.push([
          item.kategori,
          item.name,
          item.kapasitas ?? "-",
          jenis,
          tarif ?? "",
        ].map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","));
      });
    });

    const csv = rows.join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tarif-kendaraan-its-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportPDF() {
    const printableItems = filtered
      .map((item) => {
        const tarifs = getTarifDisplay(item);
        const rows = Object.entries(tarifs)
          .map(
            ([jenis, val]) => `
              <tr>
                <td style="padding: 8px 12px; border-bottom: 1px solid #eee;">${jenis}</td>
                <td style="padding: 8px 12px; border-bottom: 1px solid #eee; text-align: right;">${
                  val ? formatIDR(val).replace("Rp", "Rp ")
                  : "-"
                }</td>
              </tr>`
          )
          .join("");

          const iconSvg = getIconSvg(item.kategori);

        return `
          <div style="margin-bottom: 32px; page-break-inside: avoid; font-family: 'Segoe UI', sans-serif;">
          <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px;">
            ${iconSvg ? `<span style="color: #005BAC; width: 20px; height: 20px;">${iconSvg}</span>` : ""}
            <h3 style="margin: 0; font-size: 1.1rem; font-weight: 600;">${item.name}</h3>
          </div>
          <div style="font-size: 0.9rem; color: #666; margin-bottom: 8px;">
            <strong>Kategori:</strong> ${item.kategori} | 
            <strong>Kapasitas:</strong> ${item.kapasitas ?? "Tidak tersedia"}
          </div>
          <table style="width: 100%; border-collapse: collapse; font-size: 0.9rem;">
            <thead>
              <tr style="background: #EEF4FB;">
                <th style="text-align: left; padding: 8px 12px; border-bottom: 2px solid #ddd;">Jenis Layanan</th>
                <th style="text-align: right; padding: 8px 12px; border-bottom: 2px solid #ddd;">Tarif (Rp)</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
        `;
      })
      .join("<hr style='border: 0; border-top: 1px dashed #ccc; margin: 24px 0;'>");

    const html = `
      <!DOCTYPE html>
      <html lang="id">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
        <title>Tarif Peminjaman Kendaraan - ITS</title>
        <style>
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px; color: #1f2937; background: white; }
          h1 { font-size: 1.8rem; margin-bottom: 8px; color: #005BAC; }
          .header { margin-bottom: 32px; border-bottom: 2px solid #e5e7eb; padding-bottom: 16px; }
          .meta { color: #6b7280; font-size: 0.9rem; }
          @media print {
            body { padding: 20px; }
            hr { page-break-after: avoid; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Tarif Peminjaman Kendaraan — ITS</h1>
          <p class="meta">Berdasarkan Keputusan Rektor Tahun 2024</p>
          <p class="meta">Dicetak pada: ${new Date().toLocaleString("id-ID")}</p>
        </div>
        ${printableItems}
        <div style="margin-top: 40px; font-size: 0.8rem; color: #9ca3af; text-align: center;">
          © Institut Teknologi Sepuluh Nopember
        </div>
      </body>
      </html>
    `;

    const win = window.open("", "_blank", "width=1000,height=800");
    if (!win) {
      alert("Popup diblokir. Izinkan popup untuk mencetak PDF.");
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
    setTimeout(() => win.print(), 600);
  }

  return (
    <main className="min-h-screen w-full bg-[#F8FAFC]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* ── Header ───────────────────────────────────────────────────── */}
        <div
          className="relative mb-8 overflow-hidden rounded-2xl shadow-sm"
          style={{ background: `linear-gradient(135deg, ${ITS.secondary2} 0%, ${ITS.primary} 60%, ${ITS.secondary1} 100%)` }}
        >
          <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/5" />
          <div className="pointer-events-none absolute bottom-0 right-24 h-28 w-28 rounded-full bg-white/5" />
          <div className="relative flex flex-col gap-6 px-6 py-7 md:flex-row md:items-center md:justify-between md:px-8">
            <div>
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-widest text-blue-100">
                Biro Manajemen Aset · ITS
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-white md:text-3xl">
                Tarif Peminjaman Kendaraan
              </h1>
              <p className="mt-1.5 text-sm text-blue-100/90">
                Daftar tarif resmi per 12 jam berdasarkan Keputusan Rektor 2024
              </p>
            </div>
            <div className="flex gap-3">
              <Button
                onClick={exportCSV}
                variant="secondary"
                className="gap-2 bg-white/10 text-white hover:bg-white/20"
              >
                <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                Unduh CSV
              </Button>
              <Button
                onClick={exportPDF}
                className="gap-2 font-semibold"
                style={{ backgroundColor: ITS.accent, color: ITS.secondary2 }}
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                Unduh PDF
              </Button>
            </div>
          </div>
        </div>

        {/* ── Filters ──────────────────────────────────────────────────── */}
        <div className="mb-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {/* Category Pills */}
            <div>
              <label className="mb-3 block text-xs font-semibold text-slate-600">
                Kategori Kendaraan
              </label>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((c) => (
                  <button
                    key={c}
                    onClick={() => setCategory(category === c ? "All" : c)}
                    className={cn(
                      "rounded-full px-4 py-2 text-sm font-medium transition-all",
                      category === c
                        ? "text-white shadow-sm"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    )}
                    style={category === c ? { backgroundColor: ITS.primary } : undefined}
                  >
                    {c === "All" ? "Semua" : c}
                  </button>
                ))}
              </div>
            </div>

            {/* Filter & Search */}
            <div className="space-y-3 md:col-span-2">
              <label className="block text-xs font-semibold text-slate-600">
                Filter &amp; Pencarian
              </label>
              <div className="flex flex-col gap-3 sm:flex-row">
                <select
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none focus:ring-2"
                  style={{ ["--tw-ring-color" as string]: `${ITS.primary}33` }}
                  aria-label="Filter jenis layanan"
                >
                  {FILTERS.map((f) => (
                    <option key={f} value={f}>
                      {f === "All" ? "Semua Jenis Layanan" : f}
                    </option>
                  ))}
                </select>
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Cari nama kendaraan..."
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 outline-none focus:ring-2"
                    style={{ ["--tw-ring-color" as string]: `${ITS.primary}33` }}
                    aria-label="Cari nama kendaraan"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Results ──────────────────────────────────────────────────── */}
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-medium text-slate-500">
            {filtered.length} kendaraan ditemukan
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.length === 0 ? (
            <div className="col-span-full flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white py-14 text-center">
              <Search className="mb-2 h-7 w-7 text-slate-300" aria-hidden="true" />
              <p className="text-sm text-slate-400">Tidak ada kendaraan yang sesuai dengan filter.</p>
            </div>
          ) : (
            filtered.map((item, idx) => {
              const tarifs = getTarifDisplay(item);
              const accent = getKategoriAccent(item.kategori);
              return (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
                >
                  <div className="mb-4 flex items-start gap-3">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
                      style={{ backgroundColor: `${accent}14`, color: accent }}
                    >
                      {getIcon(item.kategori)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-[15px] font-semibold text-slate-900">{item.name}</h3>
                      <span
                        className="mt-1 inline-block rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide"
                        style={{ backgroundColor: `${accent}14`, color: accent }}
                      >
                        {item.kategori}
                      </span>
                    </div>
                  </div>

                  {item.kapasitas && (
                    <div className="mb-4 flex items-center gap-2 text-xs text-slate-500">
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Kapasitas: {item.kapasitas} orang</span>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    {Object.entries(tarifs).map(([jenis, val]) => (
                      <div
                        key={jenis}
                        className="flex items-center justify-between rounded-lg px-3 py-2"
                        style={{ backgroundColor: ITS.bgTint }}
                      >
                        <span className="text-xs font-medium text-slate-600">{jenis}</span>
                        <span className="text-sm font-bold tabular-nums text-slate-900">
                          {val ? formatIDR(val) : "-"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* ── Footer Note ──────────────────────────────────────────────── */}
        <div className="my-10 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
          <p className="text-sm text-amber-800">
            <strong>Catatan:</strong> Tarif di atas adalah tarif <strong>per 12 jam</strong>. Biaya
            tambahan seperti pengemudi, BBM, tol, atau parkir dapat dikenakan sesuai ketentuan
            layanan. Hubungi bagian logistik untuk informasi lebih lanjut.
          </p>
        </div>
      </div>
      <Footer />
    </main>
  );
}