"use client";

import { useState, useEffect } from "react";
import { IconSearch, IconLoader2 } from "@tabler/icons-react";
import BorrowCard from "./BorrowCard";
import type { BorrowStatus } from "./BorrowCard";
import type { Booking } from "@/types/booking";
import { checkBookingByNRP, getAllBookings } from "@/lib/services/booking-service";

function mapBookingToBorrowItem(b: Booking) {
  // Fallback: sudah ada keputusan tapi timestamp-nya kosong -> pakai updated_at
  const approvedAt = b.approved_at ?? (b.status === "disetujui" ? b.updated_at : null);
  const rejectedAt = b.rejected_at ?? (b.status === "ditolak" ? b.updated_at : null);

  return {
    id: b.id,
    nama: b.nama,
    nrp: String(b.nrp),
    unitKerja: b.unit_kerja,
    keperluan: b.keperluan,
    tanggalPinjam: b.tanggal_pinjam,
    tanggalKembali: b.tanggal_kembali,
    status: b.status as BorrowStatus,
    kendaraan: b.vehicle
      ? `${b.vehicle.nama_kendaraan} (${b.vehicle.nomor_polisi})`
      : "-",
    createdAt: b.created_at,
    reviewedAt: b.reviewed_at ?? null,
    approvedAt,
    rejectedAt,
  };
}

type BorrowItem = ReturnType<typeof mapBookingToBorrowItem>;

interface BorrowStatProps {
  isAdmin?: boolean;
}

export default function BorrowStat({ isAdmin = false }: BorrowStatProps) {
  const [search, setSearch] = useState("");
  const [items, setItems] = useState<BorrowItem[]>([]);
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
        if (!cancelled) setItems(res.data.map(mapBookingToBorrowItem));
      } catch {
        if (!cancelled) setError("Gagal memuat data peminjaman.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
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
    <div className="mx-auto w-full max-w-2xl space-y-4 px-4 pb-8 pt-20">
      {!isAdmin && (
        <div className="flex gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            placeholder="Masukkan NRP / Nama / NIP..."
            className="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#002D72]"
          />
          <button
            type="button"
            onClick={handleSearch}
            className="flex items-center gap-2 rounded-lg bg-[#002D72] px-4 py-2 text-sm text-white transition hover:bg-[#001a4d]"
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

      {error && !loading && <p className="text-center text-sm text-red-500">{error}</p>}

      {!loading && !error && items.length === 0 && searched && (
        <p className="text-center text-sm text-gray-500">Tidak ada data peminjaman.</p>
      )}

      {!loading && items.map((item) => <BorrowCard key={item.id} {...item} />)}
    </div>
  );
}