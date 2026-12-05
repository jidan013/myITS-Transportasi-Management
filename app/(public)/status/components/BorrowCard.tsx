"use client";

import { useEffect, useState } from "react";
import { IconDownload, IconCircleCheck, IconLoader2 } from "@tabler/icons-react";
import { downloadESuratAuto, checkBookingByNRP } from "@/lib/services/booking-service";

export type BorrowStatus = "menunggu" | "disetujui" | "ditolak";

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
  // Waktu tiap tahap (ISO string dari API). Semua opsional.
  createdAt?: string | null;
  reviewedAt?: string | null;
  approvedAt?: string | null;
  rejectedAt?: string | null;
}

interface Progress {
  status: BorrowStatus;
  createdAt?: string | null;
  reviewedAt?: string | null;
  approvedAt?: string | null;
  rejectedAt?: string | null;
}

interface Polled {
  key: string;
  progress: Progress;
  checkedAt: Date;
}

interface Step {
  key: string;
  label: string;
  done: boolean;
  time: string | null;
}

const POLL_INTERVAL_MS = 15_000;

const statusConfig: Record<BorrowStatus, { label: string; bg: string; text: string }> = {
  menunggu: { label: "Menunggu", bg: "bg-yellow-100", text: "text-yellow-700" },
  disetujui: { label: "Disetujui", bg: "bg-green-100", text: "text-green-700" },
  ditolak: { label: "Ditolak", bg: "bg-red-100", text: "text-red-700" },
};

// Tanggal pinjam/kembali disimpan sebagai tanggal (UTC tengah malam) -> tampilkan di UTC
function formatDate(d: string): string {
  const date = new Date(d);
  if (isNaN(date.getTime())) return d;
  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

// Waktu kejadian (timestamp) -> tampilkan dalam WIB
function formatDateTime(d?: string | null): string | null {
  if (!d) return null;
  const date = new Date(d);
  if (isNaN(date.getTime())) return null;
  const tanggal = date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
  const jam = date.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  });
  return `${tanggal} pukul ${jam}`;
}

// Status adalah sumber kebenaran; timestamp hanya keterangan waktu.
function buildTimeline(p: Progress): Step[] {
  const reviewTime = p.reviewedAt ?? p.approvedAt ?? p.rejectedAt;
  const reviewed = p.status !== "menunggu";

  const steps: Step[] = [
    { key: "diajukan", label: "Diajukan", done: true, time: formatDateTime(p.createdAt) },
    { key: "ditinjau", label: "Ditinjau Admin", done: reviewed, time: formatDateTime(reviewTime) },
  ];

  if (p.status === "ditolak") {
    steps.push({ key: "ditolak", label: "Ditolak", done: true, time: formatDateTime(p.rejectedAt) });
  } else {
    steps.push({
      key: "disetujui",
      label: "Disetujui",
      done: p.status === "disetujui",
      time: formatDateTime(p.approvedAt),
    });
    steps.push({
      key: "esurat",
      label: "E-surat Diterbitkan",
      done: p.status === "disetujui",
      time: formatDateTime(p.approvedAt),
    });
  }
  return steps;
}

function dotColor(key: string, done: boolean): string {
  if (!done) return "bg-gray-300";
  if (key === "ditolak") return "bg-red-500";
  if (key === "disetujui" || key === "esurat") return "bg-emerald-500";
  return "bg-[#002D72]";
}

export default function BorrowCard(props: BorrowCardProps) {
  const { id, nama, nrp, unitKerja, keperluan, tanggalPinjam, tanggalKembali, kendaraan } = props;

  // Kunci data dari induk: kalau berubah, hasil polling lama otomatis tidak dipakai
  const propsKey = `${id}|${props.status}|${props.reviewedAt ?? ""}|${props.approvedAt ?? ""}|${props.rejectedAt ?? ""}`;

  const [polled, setPolled] = useState<Polled | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const fresh = polled && polled.key === propsKey ? polled : null;

  const progress: Progress = fresh?.progress ?? {
    status: props.status,
    createdAt: props.createdAt,
    reviewedAt: props.reviewedAt,
    approvedAt: props.approvedAt,
    rejectedAt: props.rejectedAt,
  };
  const lastChecked = fresh?.checkedAt ?? null;

  const status = progress.status;
  const cfg = statusConfig[status];
  const steps = buildTimeline(progress);

  // Realtime: cek ulang selama masih menunggu keputusan admin
  useEffect(() => {
    if (status !== "menunggu") return;
    let cancelled = false;

    const poll = async (): Promise<void> => {
      if (document.visibilityState !== "visible") return;
      try {
        const list = await checkBookingByNRP(nrp);
        const latest = list.find((b) => b.id === id);
        if (!latest || cancelled) return;
        setPolled({
          key: propsKey,
          progress: {
            status: latest.status,
            createdAt: latest.created_at,
            reviewedAt: latest.reviewed_at,
            approvedAt: latest.approved_at,
            rejectedAt: latest.rejected_at,
          },
          checkedAt: new Date(),
        });
      } catch {
        // gagal sesaat: coba lagi pada siklus berikutnya
      }
    };

    const timer = setInterval(poll, POLL_INTERVAL_MS);
    const onVisible = (): void => {
      if (document.visibilityState === "visible") void poll();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [status, nrp, id, propsKey]);

  async function handleDownload(): Promise<void> {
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
    <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-md">
      {/* Header */}
      <div className="flex items-center justify-between bg-[#002D72] px-5 py-4">
        <div>
          <p className="text-base font-semibold text-white">{nama}</p>
          <p className="mt-0.5 text-xs text-blue-200">
            NRP: {nrp} &middot; {unitKerja}
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${cfg.bg} ${cfg.text}`}>
          {cfg.label}
        </span>
      </div>

      {/* Info */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-2 border-b border-gray-100 px-5 py-4 text-sm">
        <div>
          <p className="text-xs text-gray-400">Kendaraan</p>
          <p className="font-medium text-gray-700">{kendaraan}</p>
        </div>
        <div>
          <p className="text-xs text-gray-400">Keperluan</p>
          <p className="font-medium text-gray-700">{keperluan}</p>
        </div>
        <div>
          <p className="text-xs text-gray-400">Tanggal Pinjam</p>
          <p className="font-medium text-gray-700">{formatDate(tanggalPinjam)}</p>
        </div>
        <div>
          <p className="text-xs text-gray-400">Tanggal Kembali</p>
          <p className="font-medium text-gray-700">{formatDate(tanggalKembali)}</p>
        </div>
      </div>

      {/* Timeline */}
      <div className="px-5 py-4">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Status Peminjaman
          </p>
          {status === "menunggu" && (
            <span className="inline-flex items-center gap-1.5 text-[11px] text-gray-400" aria-live="polite">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              Diperbarui otomatis
              {lastChecked &&
                ` · ${lastChecked.toLocaleTimeString("id-ID", {
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                  timeZone: "Asia/Jakarta",
                })}`}
            </span>
          )}
        </div>

        <div className="relative">
          {steps.map((step, idx) => {
            const isLast = idx === steps.length - 1;
            const nextDone = !isLast && steps[idx + 1].done;
            return (
              <div key={step.key} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <div
                    className={`mt-0.5 h-3 w-3 flex-shrink-0 rounded-full ${dotColor(step.key, step.done)}`}
                  />
                  {!isLast && (
                    <div
                      className={`mt-1 min-h-[24px] w-0.5 flex-1 ${nextDone ? "bg-[#002D72]" : "bg-gray-200"}`}
                    />
                  )}
                </div>

                <div className="pb-4">
                  <p
                    className={`text-sm font-medium leading-tight ${
                      step.done ? "text-gray-800" : "text-gray-400"
                    }`}
                  >
                    {step.label}
                  </p>
                  <p
                    className={`mt-0.5 text-xs ${
                      step.done ? "text-gray-500" : "italic text-gray-300"
                    }`}
                  >
                    {step.done ? (step.time ?? "Selesai") : "Menunggu..."}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* E-Surat: hanya jika disetujui */}
      {status === "disetujui" && (
        <div className="mx-5 mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <IconCircleCheck size={20} className="text-emerald-600" />
              <div>
                <p className="text-sm font-semibold text-emerald-700">E-Surat Tersedia</p>
                <p className="text-xs text-emerald-500">Surat peminjaman kendaraan resmi</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              className="flex items-center gap-1.5 rounded-lg bg-[#002D72] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#001a4d] disabled:cursor-not-allowed disabled:opacity-60"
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
          {downloadError && <p className="mt-2 text-xs text-red-500">{downloadError}</p>}
        </div>
      )}
    </div>
  );
}