"use client";

import { useState } from "react";
import {
  IconDownload,
  IconCircleCheck,
  IconLoader2,
} from "@tabler/icons-react";
import { downloadESuratAuto } from "@/lib/services/booking-service";

export type BorrowStatus = "menunggu" | "disetujui" | "ditolak";

export interface TimelineItem {
  key: string;
  label: string;
  time: string | null;
}

interface BorrowCardProps {
  id: number;
  nama: string;
  nrp: string;
  unitKerja: string;
  keperluan: string;
  tanggalPinjam: string;
  tanggalKembali: string;
  kendaraan: string;
  status: BorrowStatus;
  timeline: TimelineItem[];
}

const statusConfig: Record<BorrowStatus, { label: string; bg: string; text: string }> = {
  menunggu:  { label: "Menunggu",  bg: "bg-yellow-100", text: "text-yellow-700" },
  disetujui: { label: "Disetujui", bg: "bg-green-100",  text: "text-green-700"  },
  ditolak:   { label: "Ditolak",   bg: "bg-red-100",    text: "text-red-700"    },
};

function dotColor(key: string, done: boolean): string {
  if (!done) return "bg-gray-300";
  if (key === "ditolak") return "bg-red-500";
  if (key === "disetujui" || key === "esurat") return "bg-emerald-500";
  return "bg-[#002D72]";
}

function formatDate(d: string) {
  try {
    return new Date(d).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  } catch {
    return d;
  }
}

export default function BorrowCard({
  id,
  nama,
  nrp,
  unitKerja,
  keperluan,
  tanggalPinjam,
  tanggalKembali,
  kendaraan,
  status,
  timeline,
}: BorrowCardProps) {
  const cfg = statusConfig[status];
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  async function handleDownload() {
    setDownloading(true);
    setDownloadError(null);
    try {
      await downloadESuratAuto(id, nrp, `e-surat_${nrp}_${id}.pdf`);
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : "Gagal mengunduh e-surat");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden">
      {/* Header */}
      <div className="bg-[#002D72] px-5 py-4 flex items-center justify-between">
        <div>
          <p className="text-white font-semibold text-base">{nama}</p>
          <p className="text-blue-200 text-xs mt-0.5">
            NRP: {nrp} &middot; {unitKerja}
          </p>
        </div>
        <span
          className={`text-xs font-semibold px-3 py-1 rounded-full ${cfg.bg} ${cfg.text}`}
        >
          {cfg.label}
        </span>
      </div>

      {/* Info */}
      <div className="px-5 py-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm border-b border-gray-100">
        <div>
          <p className="text-gray-400 text-xs">Kendaraan</p>
          <p className="font-medium text-gray-700">{kendaraan}</p>
        </div>
        <div>
          <p className="text-gray-400 text-xs">Keperluan</p>
          <p className="font-medium text-gray-700">{keperluan}</p>
        </div>
        <div>
          <p className="text-gray-400 text-xs">Tanggal Pinjam</p>
          <p className="font-medium text-gray-700">{formatDate(tanggalPinjam)}</p>
        </div>
        <div>
          <p className="text-gray-400 text-xs">Tanggal Kembali</p>
          <p className="font-medium text-gray-700">{formatDate(tanggalKembali)}</p>
        </div>
      </div>

      {/* Timeline */}
      <div className="px-5 py-4">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
          Status Peminjaman
        </p>
        <div className="relative">
          {timeline.map((step, idx) => {
            const done = step.time !== null;
            const isLast = idx === timeline.length - 1;

            return (
              <div key={step.key} className="flex gap-3">
                {/* Dot + connector line */}
                <div className="flex flex-col items-center">
                  <div
                    className={`w-3 h-3 rounded-full mt-0.5 flex-shrink-0 ${dotColor(step.key, done)}`}
                  />
                  {!isLast && (
                    <div
                      className={`w-0.5 flex-1 min-h-[24px] mt-1 ${
                        done ? "bg-[#002D72]" : "bg-gray-200"
                      }`}
                    />
                  )}
                </div>

                {/* Label + waktu */}
                <div className="pb-4">
                  <p
                    className={`text-sm font-medium leading-tight ${
                      done ? "text-gray-800" : "text-gray-400"
                    }`}
                  >
                    {step.label}
                  </p>
                  <p
                    className={`text-xs mt-0.5 ${
                      done ? "text-gray-500" : "text-gray-300 italic"
                    }`}
                  >
                    {done ? step.time : "Menunggu..."}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* E-Surat — hanya jika disetujui */}
      {status === "disetujui" && (
        <div className="mx-5 mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <IconCircleCheck size={20} className="text-emerald-600" />
              <div>
                <p className="text-sm font-semibold text-emerald-700">
                  E-Surat Tersedia
                </p>
                <p className="text-xs text-emerald-500">
                  Surat peminjaman kendaraan resmi
                </p>
              </div>
            </div>
            <button
              onClick={handleDownload}
              disabled={downloading}
              className="flex items-center gap-1.5 bg-[#002D72] text-white text-xs font-semibold px-3 py-2 rounded-lg hover:bg-[#001a4d] transition disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {downloading ? (
                <>
                  <IconLoader2 size={14} className="animate-spin" />
                  Mengunduh...
                </>
              ) : (
                <>
                  <IconDownload size={14} />
                  Unduh
                </>
              )}
            </button>
          </div>
          {downloadError && (
            <p className="mt-2 text-xs text-red-500">{downloadError}</p>
          )}
        </div>
      )}
    </div>
  );
}