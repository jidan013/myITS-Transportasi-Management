"use client";

import { useState, useEffect } from "react";
import BorrowCard from "./BorrowCard";
import { IconSearch, IconLoader2 } from "@tabler/icons-react";
import type { BorrowStatus, TimelineItem } from "./BorrowCard";
import type { Booking } from "@/types/booking";
import { checkBookingByNRP, getAllBookings } from "@/lib/services/booking-service";

function formatWaktu(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const date = new Date(value);
    return date.toLocaleString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return null;
  }
}

function mapBookingToBorrowItem(b: Booking) {
  const isDitolak = b.status_booking === "ditolak";
  const isDisetujui = b.status_booking === "disetujui";

  // Fallback: jika approved_at/rejected_at null tapi sudah ada keputusan,
  // pakai updated_at sebagai fallback waktu keputusan
  const updatedAt = (b as Booking & { updated_at?: string }).updated_at;
  const approvedTime = b.approved_at ?? (isDisetujui ? updatedAt : null);
  const rejectedTime = b.rejected_at ?? (isDitolak ? updatedAt : null);

  const waktuDiajukan = b.created_at ? formatWaktu(b.created_at) : null;
  const waktuDitinjau = isDitolak
    ? formatWaktu(rejectedTime)
    : formatWaktu(approvedTime);
  const waktuFinal = isDitolak
    ? formatWaktu(rejectedTime)
    : formatWaktu(approvedTime);

  const hasDecision = isDisetujui || isDitolak;

  const timeline: TimelineItem[] = [
    {
      key: "diajukan",
      label: "Diajukan",
      time: waktuDiajukan,
    },
    {
      key: "ditinjau",
      label: "Ditinjau Admin",
      time: hasDecision ? waktuDitinjau : null,
    },
    isDitolak
      ? { key: "ditolak", label: "Ditolak", time: waktuFinal }
      : { key: "disetujui", label: "Disetujui", time: hasDecision ? waktuFinal : null },
    ...(isDitolak
      ? []
      : [
          {
            key: "esurat",
            label: "E-surat Diterbitkan",
            time: isDisetujui ? waktuFinal : null,
          } as TimelineItem,
        ]),
  ];

  return {
    id: b.id,
    nama: b.nama,
    nrp: String(b.nrp),
    unitKerja: b.unit_kerja,
    keperluan: b.keperluan,
    tanggalPinjam: b.tanggal_pinjam,
    tanggalKembali: b.tanggal_kembali,
    status: b.status_booking as BorrowStatus,
    kendaraan: b.vehicle
      ? `${b.vehicle.nama_kendaraan} (${b.vehicle.nomor_polisi})`
      : "-",
    timeline,
  };
}

interface BorrowStatProps {
  isAdmin?: boolean;
}

export default function BorrowStat({ isAdmin = false }: BorrowStatProps) {
  const [search, setSearch] = useState("");
  const [items, setItems] = useState<ReturnType<typeof mapBookingToBorrowItem>[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    if (!isAdmin) return;

    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await getAllBookings();
        if (!cancelled) {
          setItems(res.data.map(mapBookingToBorrowItem));
        }
      } catch {
        if (!cancelled) setError("Gagal memuat data peminjaman.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, [isAdmin]);

  async function handleSearch() {
    if (!search.trim()) return;
    setLoading(true);
    setError(null);
    setSearched(true);
    try {
      const bookings = await checkBookingByNRP(search.trim());
      setItems(bookings.map(mapBookingToBorrowItem));
    } catch {
      setItems([]);
      setError("Data tidak ditemukan untuk NRP tersebut.");
    } finally {
      setLoading(false);
    }
  }

  return (
    // pt-20 untuk hindari nabrak navbar
    <div className="w-full max-w-2xl mx-auto space-y-4 pt-20 px-4 pb-8">
      {!isAdmin && (
        <div className="flex gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            placeholder="Masukkan NRP..."
            className="flex-1 border border-gray-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#002D72]"
          />
          <button
            onClick={handleSearch}
            className="bg-[#002D72] text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm hover:bg-[#001a4d] transition"
          >
            <IconSearch size={16} />
            Cari
          </button>
        </div>
      )}

      {loading && (
        <div className="flex justify-center py-8">
          <IconLoader2 size={32} className="animate-spin text-[#002D72]" />
        </div>
      )}

      {error && !loading && (
        <p className="text-center text-sm text-red-500">{error}</p>
      )}

      {!loading && !error && items.length === 0 && searched && (
        <p className="text-center text-sm text-gray-500">
          Tidak ada data peminjaman.
        </p>
      )}

      {!loading && items.map((item) => <BorrowCard key={item.id} {...item} />)}
    </div>
  );
}