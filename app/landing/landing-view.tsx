"use client";

import React, { useState, useRef, useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CalendarDays, Loader2, Moon, Sun } from "lucide-react";

/** Ubah tujuan tombol di sini sesuai route halaman publikmu. */
const ROUTES = {
  masuk: "/beranda",
  jadwal: "/jadwal",
} as const;

const THEME_KEY = "landing-theme";
const THEME_EVENT = "landing-theme-change";

/** Bentuk dekoratif latar belakang (garis tebal berujung bulat), viewBox 1600x760. */
const SHAPES = [
  "M130 200C130 120 40 120 40 220C40 320 140 330 230 250",
  "M330 150C330 60 520 40 560 120",
  "M640 110C700 70 780 140 880 250L1070 460",
  "M980 120L1230 380",
  "M1130 440C1230 560 1400 560 1470 480",
  "M1580 420C1500 330 1420 300 1340 380",
  "M360 520L600 760",
  "M820 640C720 700 700 780 780 800",
  "M1250 740L1500 520C1580 460 1500 380 1420 440",
];

const LIGHT = {
  page: "bg-white text-slate-800",
  border: "border-slate-200",
  heading: "text-slate-700",
  muted: "text-slate-500",
  logo: "text-[#0b3b8c]",
  shape: "#f4f4f5",
  toggle: "text-slate-500 hover:bg-slate-100",
};

const DARK = {
  page: "bg-[#0f1115] text-slate-100",
  border: "border-white/10",
  heading: "text-slate-200",
  muted: "text-slate-400",
  logo: "text-sky-300",
  shape: "#181b22",
  toggle: "text-slate-300 hover:bg-white/10",
};

/* ---- Tema: dibaca dari localStorage / preferensi sistem lewat useSyncExternalStore ---- */

function subscribeTheme(onChange: () => void) {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  window.addEventListener("storage", onChange);
  window.addEventListener(THEME_EVENT, onChange);
  media.addEventListener("change", onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(THEME_EVENT, onChange);
    media.removeEventListener("change", onChange);
  };
}

function getThemeSnapshot(): boolean {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved) return saved === "dark";
  } catch {
    /* storage tidak tersedia: ikuti preferensi sistem */
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

const getServerThemeSnapshot = () => false;

export function LandingView() {
  const router = useRouter();
  const [isNavigating, setIsNavigating] = useState<boolean>(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dark = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot,
  );

  // Bersihkan timer apabila komponen ditutup sebelum 2 detik berakhir
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleMasukClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();

    if (isNavigating) return;
    setIsNavigating(true);

    timerRef.current = setTimeout(() => {
      router.push(ROUTES.masuk);
    }, 2000);
  };

  const toggleTheme = () => {
    try {
      localStorage.setItem(THEME_KEY, dark ? "light" : "dark");
    } catch {
      /* abaikan */
    }
    window.dispatchEvent(new Event(THEME_EVENT));
  };

  const t = dark ? DARK : LIGHT;

  return (
    <div className={`flex min-h-screen flex-col ${t.page}`}>
      {/* Header */}
      <header
        className={`flex h-20 items-center justify-between border-b px-6 sm:px-12 ${t.border}`}
      >
        <Link href="/landing" className="flex items-baseline gap-3">
          <span className={`text-3xl font-extrabold tracking-tight ${t.logo}`}>
            myITS
          </span>
          <span className={`hidden text-base font-semibold sm:inline ${t.heading}`}>
            Transportasi Management
          </span>
        </Link>

        <div className="flex items-center gap-3 sm:gap-5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={dark ? "Aktifkan tema terang" : "Aktifkan tema gelap"}
            className={`rounded-full p-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0a84ff] ${t.toggle}`}
          >
            {dark ? <Sun size={20} /> : <Moon size={20} />}
          </button>

          <Link
            href={ROUTES.masuk}
            onClick={handleMasukClick}
            aria-disabled={isNavigating}
            className={`inline-flex items-center gap-2 rounded-xl bg-[#0a84ff] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#0074e6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0a84ff] focus-visible:ring-offset-2 ${
              isNavigating ? "pointer-events-none opacity-75" : ""
            }`}
          >
            {isNavigating ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Memuat...
              </>
            ) : (
              <>
                Masuk
                <ArrowRight size={16} />
              </>
            )}
          </Link>
        </div>
      </header>

      {/* Hero */}
      <main className="relative flex flex-1 items-center overflow-hidden">
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
          viewBox="0 0 1600 760"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
          stroke={t.shape}
          strokeWidth={84}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {SHAPES.map((d) => (
            <path key={d} d={d} />
          ))}
        </svg>

        <div className="relative z-10 px-6 py-24 sm:px-16 lg:px-[120px]">
          <h1 className="max-w-lg text-4xl leading-[1.25] sm:text-5xl">
            <span className={`block font-normal ${t.heading}`}>Welcome to</span>
            <span className="block font-bold text-[#0a84ff]">
              myITS Transportasi Management
            </span>
          </h1>

          <p className={`mt-8 max-w-md text-base leading-7 ${t.muted}`}>
            Sistem informasi pengelolaan transportasi ITS untuk peminjaman
            kendaraan, jadwal reservasi, dan pemantauan status peminjaman.
          </p>

          <Link
            href={ROUTES.masuk}
            onClick={handleMasukClick}
            aria-disabled={isNavigating}
            className={`mt-10 inline-flex items-center gap-3 rounded-2xl bg-[#0a84ff] px-12 py-4 text-sm font-bold text-white transition-colors hover:bg-[#0074e6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0a84ff] focus-visible:ring-offset-2 ${
              isNavigating ? "pointer-events-none opacity-75" : ""
            }`}
          >
            {isNavigating ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Memuat...
              </>
            ) : (
              <>
                Masuk
                <ArrowRight size={16} />
              </>
            )}
          </Link>

          <div className="mt-8 pl-5">
            <Link
              href={ROUTES.jadwal}
              className="inline-flex items-center gap-2 text-sm font-bold text-[#0a84ff] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0a84ff]"
            >
              Jadwal Reservasi
              <CalendarDays size={18} />
            </Link>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer
        className={`flex h-28 items-center justify-between border-t px-6 sm:px-12 ${t.border}`}
      >
        <p className={`text-sm ${t.muted}`}>
          Copyright © {new Date().getFullYear()} Institut Teknologi Sepuluh
          Nopember
        </p>

        {/* Ganti dengan <Image src="/logo-its.png" ... /> bila file logonya ada */}
        <div className="flex items-center gap-2" aria-label="ITS Advancing Humanity">
          <span className="text-[10px] font-bold leading-tight text-[#0a84ff]">
            ADVANCING
            <br />
            HUMANITY
          </span>
          <span className="rounded bg-[#0a84ff] px-2 py-1 text-sm font-extrabold text-white">
            ITS
          </span>
        </div>
      </footer>
    </div>
  );
}
