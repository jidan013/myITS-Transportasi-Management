 "use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  Activity,
  Bus,
  Camera,
  CarFront,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Filter,
  Grid2X2,
  List,
  Search,
  Truck,
  Wrench,
  X,
  ZoomIn,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

/* -------------------------------------------------------------------------- */
/* TYPES                                                                      */
/* -------------------------------------------------------------------------- */

type StatusType = "available" | "borrowed" | "maintenance";
type FilterType = "Bus" | "Dinas" | "Resmi";
type ViewMode = "grid" | "list";

interface Kendaraan {
  id: number;
  nama: string;
  jenis: string;
  plat: string;
  warna: string;
  bbm: string;
  status: StatusType;
  kapasitas: string;
  filter: FilterType;
  badge?: string;
}

/* -------------------------------------------------------------------------- */
/* DATA FOTO                                                                  */
/* Pastikan nama file dan kapitalisasi path sama dengan yang ada di /public.  */
/* -------------------------------------------------------------------------- */

const VEHICLE_IMAGE_MAP: Record<string, string[]> = {
  L7808AE: [
    "/FotoKendaraan/MANDIRI-1.png",
    "/FotoKendaraan/MANDIRI-2.png",
    "/FotoKendaraan/MANDIRI-3.png",
  ],
  L7684AP: [
    "/FotoKendaraan/BNI-1.png",
    "/FotoKendaraan/BNI-2.png",
    "/FotoKendaraan/BNI-3.png",
  ],
  L7151AH: [
    "/FotoKendaraan/SPS-1.png",
    "/FotoKendaraan/SPS-2.png",
    "/FotoKendaraan/SPS-3.png",
  ],
  L7608AP: [
    "/FotoKendaraan/IKOMA-1.png",
    "/FotoKendaraan/IKOMA-2.png",
    "/FotoKendaraan/IKOMA-3.png",
  ],
  L1511EP: [
    "/FotoKendaraan/L1511EP-1.png",
    "/FotoKendaraan/L1511EP-2.png",
    "/FotoKendaraan/L1511EP-3.png",
  ],
  L1502BP: [
    "/FotoKendaraan/L1502BP-1.png",
    "/FotoKendaraan/L1502BP-2.png",
    "/FotoKendaraan/L1502BP-3.png",
  ],
  L1031CP: [
    "/FotoKendaraan/L1031CP-1.png",
    "/FotoKendaraan/L1031CP-2.png",
    "/FotoKendaraan/L1031CP-3.png",
  ],
  L1393DL: [
    "/FotoKendaraan/L1393DL-1.png",
    "/FotoKendaraan/L1393DL-2.png",
    "/FotoKendaraan/L1393DL-3.png",
  ],
  L1843OD: [
    "/FotoKendaraan/HYUNDAI-1.png",
    "/FotoKendaraan/HYUNDAI-2.png",
    "/FotoKendaraan/HYUNDAI-3.png",
  ],
  L1081OE: [
    "/FotoKendaraan/L1081OE-1.png",
    "/FotoKendaraan/L1081OE-2.png",
    "/FotoKendaraan/L1081OE-3.png",
  ],
  L1080OE: [
    "/FotoKendaraan/L1080OE-1.png",
    "/FotoKendaraan/L1080OE-2.png",
    "/FotoKendaraan/L1080OE-3.png",
  ],
  DEFAULT: ["/FotoKendaraan/Default.jpeg"],
};

function normalizePlate(plate: string) {
  return plate.replace(/\s+/g, "").toUpperCase();
}

function resolveImages(plate: string): string[] {
  return VEHICLE_IMAGE_MAP[normalizePlate(plate)] ?? VEHICLE_IMAGE_MAP.DEFAULT;
}

/* -------------------------------------------------------------------------- */
/* DATA KENDARAAN                                                             */
/* Data ini dipertahankan dari source awal. Hubungkan ke API jika diperlukan. */
/* -------------------------------------------------------------------------- */

const VEHICLES: Kendaraan[] = [
  { id: 1, nama: "BUS MANDIRI", jenis: "Bus", plat: "L 7808 AE", warna: "Putih Biru", bbm: "Dexlite", status: "available", kapasitas: "35 Orang", filter: "Bus", badge: "ARMADA BUS" },
  { id: 2, nama: "BUS BNI", jenis: "Bus", plat: "L 7684 AP", warna: "Putih Oren", bbm: "Dexlite", status: "available", kapasitas: "28 Orang", filter: "Bus", badge: "ARMADA BUS" },
  { id: 3, nama: "BUS SPS", jenis: "Bus", plat: "L 7151 AH", warna: "Putih Biru", bbm: "Dexlite", status: "available", kapasitas: "28 Orang", filter: "Bus" },
  { id: 4, nama: "BUS IKOMA", jenis: "Bus", plat: "L 7608 AP", warna: "Putih Biru", bbm: "Dexlite", status: "available", kapasitas: "27 Orang", filter: "Bus" },
  { id: 5, nama: "HAICE", jenis: "Microbus", plat: "L 7010 N", warna: "Hitam", bbm: "Dexlite", status: "available", kapasitas: "14 Orang", filter: "Bus", badge: "LOG PEMELIHARAAN" },
  { id: 6, nama: "HYUNDAI", jenis: "Kendaraan Dinas", plat: "L 1843 OD", warna: "Hitam", bbm: "Dexlite", status: "available", kapasitas: "5 Orang", filter: "Dinas" },
  { id: 7, nama: "SEDAN VIOS XSK ITS", jenis: "Sedan", plat: "L 1069 OD", warna: "Hitam", bbm: "Pertamax", status: "available", kapasitas: "3 Orang", filter: "Resmi", badge: "RESMI" },
  { id: 8, nama: "SEDAN ALTIS XWR4", jenis: "Sedan", plat: "L 1081 OE", warna: "Hitam", bbm: "Pertamax", status: "available", kapasitas: "3 Orang", filter: "Resmi", badge: "RESMI" },
  { id: 9, nama: "SEDAN ALTIS XWR3", jenis: "Sedan", plat: "L 1080 OE", warna: "Hitam", bbm: "Pertamax", status: "borrowed", kapasitas: "3 Orang", filter: "Resmi" },
  { id: 10, nama: "INNOVA XDPP", jenis: "MPV", plat: "L 1511 EP", warna: "Hitam", bbm: "Dexlite", status: "available", kapasitas: "5 Orang", filter: "Dinas" },
  { id: 11, nama: "INNOVA XFTSPK", jenis: "MPV", plat: "L 1852 AP", warna: "Hitam", bbm: "Pertamax", status: "maintenance", kapasitas: "5 Orang", filter: "Dinas", badge: "LOG PEMELIHARAAN" },
  { id: 12, nama: "INNOVA X ELEKTRO", jenis: "MPV", plat: "L 1502 BP", warna: "Abu-abu", bbm: "Pertamax", status: "available", kapasitas: "5 Orang", filter: "Dinas" },
  { id: 13, nama: "INNOVA XDRPM", jenis: "MPV", plat: "L 1059 AP", warna: "Hijau", bbm: "Pertamax", status: "available", kapasitas: "5 Orang", filter: "Dinas" },
  { id: 14, nama: "AVANZA XDKG", jenis: "MPV", plat: "L 1031 CP", warna: "Hitam", bbm: "Pertamax", status: "available", kapasitas: "5 Orang", filter: "Dinas" },
  { id: 15, nama: "AVANZA X INFORMATIKA", jenis: "MPV", plat: "L 6001 DP", warna: "Putih", bbm: "Pertamax", status: "available", kapasitas: "5 Orang", filter: "Dinas" },
  { id: 16, nama: "AVANZA XBURB", jenis: "MPV", plat: "L 1393 DL", warna: "Silver", bbm: "Pertamax", status: "available", kapasitas: "5 Orang", filter: "Dinas" },
  { id: 17, nama: "AVANZA XBK", jenis: "MPV", plat: "L 1068 OD", warna: "Silver", bbm: "Pertamax", status: "available", kapasitas: "5 Orang", filter: "Dinas" },
  { id: 18, nama: "AVANZA XBSP", jenis: "MPV", plat: "L 1171 OD", warna: "Silver", bbm: "Pertamax", status: "available", kapasitas: "5 Orang", filter: "Dinas" },
];

const PAGE_SIZE = 12;
const BLUE = "#013C9E";
const YELLOW = "#FFBD07";

const STATUS_META: Record<StatusType, { label: string; style: string; icon: ReactNode; dot: string }> = {
  available: {
    label: "TERSEDIA",
    style: "border-emerald-200 bg-emerald-50 text-emerald-700",
    icon: <CheckCircle2 className="h-3.5 w-3.5" />,
    dot: "bg-emerald-500",
  },
  borrowed: {
    label: "DIPINJAM",
    style: "border-blue-200 bg-blue-50 text-blue-700",
    icon: <Clock3 className="h-3.5 w-3.5" />,
    dot: "bg-blue-500",
  },
  maintenance: {
    label: "PERAWATAN",
    style: "border-amber-200 bg-amber-50 text-amber-700",
    icon: <Wrench className="h-3.5 w-3.5" />,
    dot: "bg-amber-500",
  },
};

const FILTERS: Array<{ key: "Semua" | FilterType; label: string }> = [
  { key: "Semua", label: "Semua Armada" },
  { key: "Bus", label: "Bus" },
  { key: "Dinas", label: "Dinas" },
  { key: "Resmi", label: "Resmi" },
];

const STATUS_FILTERS: Array<{ key: "Semua" | StatusType; label: string }> = [
  { key: "Semua", label: "Semua Status" },
  { key: "available", label: "Tersedia" },
  { key: "borrowed", label: "Dipinjam" },
  { key: "maintenance", label: "Perawatan" },
];

/* -------------------------------------------------------------------------- */
/* SMALL COMPONENTS                                                           */
/* -------------------------------------------------------------------------- */

function StatusBadge({ status }: { status: StatusType }) {
  const meta = STATUS_META[status];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-[10px] font-extrabold tracking-wide ${meta.style}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
      {children}
    </span>
  );
}

function KpiCard({
  icon,
  label,
  value,
  description,
  tone = "blue",
}: {
  icon: ReactNode;
  label: string;
  value: number;
  description: string;
  tone?: "blue" | "green" | "amber" | "red";
}) {
  const tones = {
    blue: "bg-blue-50 text-[#013C9E]",
    green: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    red: "bg-rose-50 text-rose-700",
  };

  return (
    <div className="min-w-0 flex-1 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl ${tones[tone]}`}>
        {icon}
      </div>
      <p className="mb-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate-400">
        {label}
      </p>
      <p className="text-2xl font-black leading-tight text-slate-900">{value} Unit</p>
      <p className="mt-1 text-xs text-slate-500">{description}</p>
    </div>
  );
}

function FilterSelect({
  icon,
  value,
  options,
  onChange,
}: {
  icon: ReactNode;
  value: string;
  options: Array<{ key: string; label: string }>;
  onChange: (value: string) => void;
}) {
  return (
    <div className="relative flex min-w-0 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
      <span className="shrink-0 text-slate-400">{icon}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full min-w-0 appearance-none bg-transparent pr-5 text-sm font-semibold text-slate-700 outline-none"
      >
        {options.map((option) => (
          <option key={option.key} value={option.key}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-slate-400" />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* VEHICLE CARD                                                               */
/* -------------------------------------------------------------------------- */

function VehicleCard({
  vehicle,
  onOpen,
}: {
  vehicle: Kendaraan;
  onOpen: (vehicle: Kendaraan) => void;
}) {
  const images = resolveImages(vehicle.plat);
  const badgeClass =
    vehicle.badge === "ARMADA BUS"
      ? "bg-[#FFBD07] text-slate-900"
      : vehicle.badge === "LOG PEMELIHARAAN"
        ? "bg-[#013C9E] text-white"
        : "bg-slate-800 text-white";

  return (
    <motion.button
      type="button"
      variants={{
        hidden: { opacity: 0, y: 14 },
        visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
      }}
      whileHover={{ y: -3 }}
      onClick={() => onOpen(vehicle)}
      aria-label={`Lihat galeri foto ${vehicle.nama}`}
      className="group w-full overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-sm transition-shadow hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-[#013C9E]/30"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
        <Image
          src={images[0]}
          alt={`Foto ${vehicle.nama}`}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        />

        {vehicle.badge && (
          <span className={`absolute left-3 top-3 rounded-md px-2.5 py-1 text-[9px] font-extrabold tracking-wide shadow-sm ${badgeClass}`}>
            {vehicle.badge}
          </span>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/55 via-transparent to-transparent opacity-70" />

        {images.length > 1 && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-md bg-black/65 px-2 py-1 text-[10px] font-bold text-white backdrop-blur">
            <Camera className="h-3 w-3" />
            {images.length} Foto
          </span>
        )}

        <span className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-slate-700 opacity-0 shadow-lg transition group-hover:opacity-100">
          <ZoomIn className="h-4 w-4" />
        </span>

        <div className="absolute bottom-3 left-3">
          <p className="text-xs font-bold tracking-wide text-white">{vehicle.plat}</p>
        </div>
      </div>

      <div className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-extrabold text-slate-900">
              {vehicle.nama}
            </h3>
            <p className="mt-1 text-xs text-slate-500">{vehicle.jenis}</p>
          </div>
          <StatusBadge status={vehicle.status} />
        </div>

        <div className="flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
          <Tag>{vehicle.warna}</Tag>
          <Tag>{vehicle.kapasitas}</Tag>
          <Tag>{vehicle.bbm}</Tag>
        </div>

        <div className="flex items-center justify-between text-[11px] font-bold text-[#013C9E]">
          <span>Lihat detail kendaraan</span>
          <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </div>
      </div>
    </motion.button>
  );
}

/* -------------------------------------------------------------------------- */
/* VEHICLE LIST ROW                                                           */
/* -------------------------------------------------------------------------- */

function VehicleRow({
  vehicle,
  onOpen,
}: {
  vehicle: Kendaraan;
  onOpen: (vehicle: Kendaraan) => void;
}) {
  const images = resolveImages(vehicle.plat);

  return (
    <motion.button
      type="button"
      variants={{
        hidden: { opacity: 0, y: 10 },
        visible: { opacity: 1, y: 0, transition: { duration: 0.25 } },
      }}
      whileHover={{ x: 2 }}
      onClick={() => onOpen(vehicle)}
      className="flex w-full items-center gap-4 rounded-2xl border border-slate-200 bg-white p-3 text-left shadow-sm transition hover:shadow-md sm:p-4"
      aria-label={`Lihat detail ${vehicle.nama}`}
    >
      <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:h-24 sm:w-36">
        <Image
          src={images[0]}
          alt={`Foto ${vehicle.nama}`}
          fill
          className="object-cover"
          sizes="144px"
        />
        {images.length > 1 && (
          <span className="absolute bottom-1.5 right-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[9px] font-bold text-white">
            {images.length} foto
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-extrabold text-slate-900">{vehicle.nama}</h3>
            <p className="mt-1 text-xs text-slate-500">{vehicle.plat} · {vehicle.jenis}</p>
          </div>
          <StatusBadge status={vehicle.status} />
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <Tag>{vehicle.warna}</Tag>
          <Tag>{vehicle.kapasitas}</Tag>
          <Tag>{vehicle.bbm}</Tag>
        </div>
      </div>
      <ChevronRight className="hidden h-5 w-5 shrink-0 text-slate-400 sm:block" />
    </motion.button>
  );
}

/* -------------------------------------------------------------------------- */
/* PHOTO GALLERY MODAL                                                        */
/* -------------------------------------------------------------------------- */

function PhotoGalleryModal({
  vehicle,
  onClose,
}: {
  vehicle: Kendaraan;
  onClose: () => void;
}) {
  const images = resolveImages(vehicle.plat);
  const [currentIndex, setCurrentIndex] = useState(0);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousOverflow = useRef("");

  const goPrevious = useCallback(() => {
    setCurrentIndex((index) => (index === 0 ? images.length - 1 : index - 1));
  }, [images.length]);

  const goNext = useCallback(() => {
    setCurrentIndex((index) => (index + 1) % images.length);
  }, [images.length]);

  useEffect(() => {
    previousOverflow.current = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft") goPrevious();
      if (event.key === "ArrowRight") goNext();
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow.current;
    };
  }, [goNext, goPrevious, onClose]);

  const details = [
    { label: "Jenis Kendaraan", value: vehicle.jenis },
    { label: "Nomor Polisi", value: vehicle.plat },
    { label: "Warna", value: vehicle.warna },
    { label: "Kapasitas", value: vehicle.kapasitas },
    { label: "Bahan Bakar", value: vehicle.bbm },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <motion.section
        role="dialog"
        aria-modal="true"
        aria-labelledby="vehicle-gallery-title"
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 18, scale: 0.98 }}
        transition={{ duration: 0.2 }}
        className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#013C9E]">
              Dokumentasi Armada ITS
            </p>
            <h2 id="vehicle-gallery-title" className="truncate text-base font-black text-slate-900">
              {vehicle.nama}
            </h2>
            <p className="text-xs text-slate-500">{vehicle.plat}</p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup galeri"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition hover:bg-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="overflow-y-auto">
          <div className="relative flex aspect-[16/9] max-h-[58vh] w-full items-center justify-center bg-slate-950">
            <AnimatePresence mode="wait">
              <motion.div
                key={images[currentIndex]}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                className="absolute inset-0"
              >
                <Image
                  src={images[currentIndex]}
                  alt={`${vehicle.nama}, foto ${currentIndex + 1}`}
                  fill
                  priority
                  className="object-contain"
                  sizes="(max-width: 1024px) 100vw, 1024px"
                />
              </motion.div>
            </AnimatePresence>

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrevious}
                  aria-label="Foto sebelumnya"
                  className="absolute left-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow-lg transition hover:bg-white sm:left-5 sm:h-12 sm:w-12"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Foto berikutnya"
                  className="absolute right-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow-lg transition hover:bg-white sm:right-5 sm:h-12 sm:w-12"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              </>
            )}

            <span className="absolute bottom-4 right-4 z-10 rounded-lg bg-black/65 px-3 py-1.5 text-xs font-bold text-white backdrop-blur">
              Foto {currentIndex + 1} dari {images.length}
            </span>
          </div>

          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto border-b border-slate-100 bg-slate-50 p-4">
              {images.map((image, index) => (
                <button
                  key={image}
                  type="button"
                  onClick={() => setCurrentIndex(index)}
                  aria-label={`Pilih foto ${index + 1}`}
                  aria-pressed={currentIndex === index}
                  className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                    currentIndex === index
                      ? "border-[#013C9E] opacity-100"
                      : "border-transparent opacity-60 hover:opacity-100"
                  }`}
                >
                  <Image src={image} alt="" fill className="object-cover" sizes="96px" />
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 sm:p-5">
            {details.map((detail) => (
              <div key={detail.label} className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
                <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {detail.label}
                </p>
                <p className="text-sm font-bold text-slate-800">{detail.value}</p>
              </div>
            ))}
            <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
              <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Status
              </p>
              <StatusBadge status={vehicle.status} />
            </div>
          </div>
        </div>
      </motion.section>
    </motion.div>
  );
}

/* -------------------------------------------------------------------------- */
/* MAIN PAGE                                                                  */
/* -------------------------------------------------------------------------- */

export default function GaleriKendaraan() {
  const [selectedVehicle, setSelectedVehicle] = useState<Kendaraan | null>(null);
  const [category, setCategory] = useState<"Semua" | FilterType>("Semua");
  const [status, setStatus] = useState<"Semua" | StatusType>("Semua");
  const [query, setQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [viewMode, setViewMode] = useState<ViewMode>("grid");

  const total = VEHICLES.length;
  const availableCount = VEHICLES.filter((vehicle) => vehicle.status === "available").length;
  const borrowedCount = VEHICLES.filter((vehicle) => vehicle.status === "borrowed").length;
  const maintenanceCount = VEHICLES.filter((vehicle) => vehicle.status === "maintenance").length;

  const filteredVehicles = useMemo(() => {
    const keyword = query.trim().toLowerCase();

    return VEHICLES.filter((vehicle) => {
      const matchCategory = category === "Semua" || vehicle.filter === category;
      const matchStatus = status === "Semua" || vehicle.status === status;
      const matchSearch =
        !keyword ||
        vehicle.nama.toLowerCase().includes(keyword) ||
        vehicle.jenis.toLowerCase().includes(keyword) ||
        vehicle.plat.toLowerCase().includes(keyword) ||
        vehicle.warna.toLowerCase().includes(keyword) ||
        vehicle.bbm.toLowerCase().includes(keyword);

      return matchCategory && matchStatus && matchSearch;
    });
  }, [category, status, query]);

  const visibleVehicles = filteredVehicles.slice(0, visibleCount);
  const hasMore = visibleCount < filteredVehicles.length;
  const activeFilterCount = Number(category !== "Semua") + Number(status !== "Semua");

  const resetFilters = useCallback(() => {
    setCategory("Semua");
    setStatus("Semua");
    setQuery("");
    setVisibleCount(PAGE_SIZE);
  }, []);

  const openVehicle = useCallback((vehicle: Kendaraan) => {
    setSelectedVehicle(vehicle);
  }, []);

  const closeVehicle = useCallback(() => {
    setSelectedVehicle(null);
  }, []);

  const updateCategory = (value: string) => {
    setCategory(value as "Semua" | FilterType);
    setVisibleCount(PAGE_SIZE);
  };

  const updateStatus = (value: string) => {
    setStatus(value as "Semua" | StatusType);
    setVisibleCount(PAGE_SIZE);
  };

  return (
    <MotionConfig reducedMotion="user">
      <main className="w-full space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {/* HEADER - mengikuti pola dashboard utilisasi */}
        <motion.header
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start"
        >
          <div>
            <nav aria-label="Breadcrumb" className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#003F88]">
              <Link href="/" className="transition hover:underline">Dashboard</Link>
              <ChevronRight className="h-3 w-3 text-slate-300" />
              <span>Manajemen Kendaraan</span>
              <ChevronRight className="h-3 w-3 text-slate-300" />
              <span className="text-slate-500">Galeri Foto</span>
            </nav>
            <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
              Galeri Foto Kendaraan
            </h1>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-500">
              Dokumentasi visual armada kendaraan ITS beserta informasi spesifikasi dan status ketersediaan setiap kendaraan.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2 self-start rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-label="Tampilan grid"
              aria-pressed={viewMode === "grid"}
              className={`flex h-9 w-10 items-center justify-center rounded-lg transition ${
                viewMode === "grid" ? "bg-[#013C9E] text-white" : "text-slate-500 hover:bg-slate-100"
              }`}
            >
              <Grid2X2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              aria-label="Tampilan daftar"
              aria-pressed={viewMode === "list"}
              className={`flex h-9 w-10 items-center justify-center rounded-lg transition ${
                viewMode === "list" ? "bg-[#013C9E] text-white" : "text-slate-500 hover:bg-slate-100"
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </motion.header>

        {/* FILTER BAR */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.04 }}
          aria-label="Filter kendaraan"
          className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-sm sm:px-5"
        >
          <div className="mr-1 flex items-center gap-2 text-slate-400">
            <Filter className="h-4 w-4" />
            <span className="text-[11px] font-extrabold uppercase tracking-widest">Filter</span>
            {activeFilterCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#013C9E] px-1 text-[10px] font-bold text-white">
                {activeFilterCount}
              </span>
            )}
          </div>

          <FilterSelect
            icon={<CarFront className="h-4 w-4" />}
            value={category}
            onChange={updateCategory}
            options={FILTERS}
          />
          <FilterSelect
            icon={<Activity className="h-4 w-4" />}
            value={status}
            onChange={updateStatus}
            options={STATUS_FILTERS}
          />

          <div className="flex min-w-[220px] flex-1 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 sm:ml-auto sm:max-w-sm">
            <Search className="h-4 w-4 shrink-0 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              placeholder="Cari nama, plat, jenis, warna..."
              aria-label="Cari kendaraan"
              className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setVisibleCount(PAGE_SIZE);
                }}
                aria-label="Hapus pencarian"
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {activeFilterCount > 0 || query ? (
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-lg px-3 py-2 text-xs font-bold text-[#013C9E] transition hover:bg-blue-50"
            >
              Reset
            </button>
          ) : null}
        </motion.section>

        {/* KPI CARDS */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.08 }}
          className="flex flex-wrap gap-4"
        >
          <KpiCard
            icon={<CarFront className="h-5 w-5" />}
            label="Total Kendaraan"
            value={total}
            description="Seluruh armada terdaftar"
            tone="blue"
          />
          <KpiCard
            icon={<CheckCircle2 className="h-5 w-5" />}
            label="Tersedia"
            value={availableCount}
            description="Siap digunakan"
            tone="green"
          />
          <KpiCard
            icon={<Bus className="h-5 w-5" />}
            label="Dipinjam"
            value={borrowedCount}
            description="Sedang digunakan"
            tone="amber"
          />
          <KpiCard
            icon={<Wrench className="h-5 w-5" />}
            label="Perawatan"
            value={maintenanceCount}
            description="Dalam pemeliharaan"
            tone="red"
          />
        </motion.section>

        {/* SECTION TITLE + COUNT */}
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-base font-black text-slate-900">Dokumentasi Armada</h2>
            <p className="mt-1 text-xs text-slate-500">
              Pilih kartu kendaraan untuk melihat seluruh foto dan spesifikasinya.
            </p>
          </div>
          <p className="text-xs text-slate-500" aria-live="polite">
            Menampilkan <span className="font-bold text-slate-800">{visibleVehicles.length}</span> dari{" "}
            <span className="font-bold text-slate-800">{filteredVehicles.length}</span> kendaraan
          </p>
        </div>

        {/* VEHICLE GRID / LIST */}
        {visibleVehicles.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center shadow-sm">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <Search className="h-6 w-6" />
            </div>
            <h3 className="font-bold text-slate-900">Kendaraan tidak ditemukan</h3>
            <p className="mt-1 text-sm text-slate-500">Coba ubah kata kunci atau filter kendaraan.</p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 rounded-lg bg-[#013C9E] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#012f80]"
            >
              Reset Filter
            </button>
          </div>
        ) : viewMode === "grid" ? (
          <motion.div
            key="vehicle-grid"
            initial="hidden"
            animate="visible"
            variants={{
              hidden: { opacity: 0 },
              visible: { opacity: 1, transition: { staggerChildren: 0.045, delayChildren: 0.03 } },
            }}
            className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
          >
            {visibleVehicles.map((vehicle) => (
              <VehicleCard key={vehicle.id} vehicle={vehicle} onOpen={openVehicle} />
            ))}
          </motion.div>
        ) : (
          <motion.div
            key="vehicle-list"
            initial="hidden"
            animate="visible"
            variants={{
              hidden: { opacity: 0 },
              visible: { opacity: 1, transition: { staggerChildren: 0.04 } },
            }}
            className="space-y-3"
          >
            {visibleVehicles.map((vehicle) => (
              <VehicleRow key={vehicle.id} vehicle={vehicle} onOpen={openVehicle} />
            ))}
          </motion.div>
        )}

        {/* LOAD MORE */}
        {hasMore && (
          <div className="flex flex-col items-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
              className="rounded-xl bg-[#013C9E] px-7 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#012f80]"
            >
              Muat Lebih Banyak
            </button>
            <p className="text-xs text-slate-400">
              {visibleVehicles.length} dari {filteredVehicles.length} kendaraan ditampilkan
            </p>
          </div>
        )}

        {/* FOOTNOTE */}
        <div className="flex items-center gap-2 border-t border-slate-200 pt-4 text-[11px] text-slate-400">
          <Camera className="h-3.5 w-3.5" />
          <span>Foto dan informasi kendaraan ditampilkan berdasarkan data yang tersedia pada aplikasi.</span>
        </div>
      </main>

      <AnimatePresence>
        {selectedVehicle && (
          <PhotoGalleryModal
            key={selectedVehicle.id}
            vehicle={selectedVehicle}
            onClose={closeVehicle}
          />
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
