"use client";

import React, { useState, useRef, useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CalendarDays, Loader2, Moon, Sun } from "lucide-react";

import { getAdminMe } from "@/lib/services/auth-service";

/** Ubah tujuan tombol di sini sesuai route halaman publikmu. */
const ROUTES = {
  masuk: "/beranda",
  admin: "/adminbma/dashboard",
  jadwal: "/jadwal",
} as const;

const THEME_KEY = "landing-theme";
const THEME_EVENT = "landing-theme-change";
const NAVIGATE_DELAY_MS = 2000;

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
  logo: "text-[#013880]",
  accent: "text-[#013880]",
  shape: "#f4f4f5",
  toggle: "text-slate-500 hover:bg-slate-100",
  link: "text-slate-700 hover:bg-slate-100",
};

const DARK = {
  page: "bg-[#0f1115] text-slate-100",
  border: "border-white/10",
  heading: "text-slate-200",
  muted: "text-slate-400",
  logo: "text-sky-300",
  accent: "text-sky-300",
  shape: "#181b22",
  toggle: "text-slate-300 hover:bg-white/10",
  link: "text-slate-200 hover:bg-white/10",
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

/* ---- Sesi admin ---- */

function hasToken(): boolean {
  const token = document.cookie
    .split("; ")
    .find((row) => row.startsWith("token="))
    ?.split("=")[1];
  return Boolean(token) && token !== "undefined";
}

/**
 * true hanya jika cookie token ada DAN server menyatakan token valid.
 * setState hanya dipanggil di callback promise, bukan di body effect.
 */
function useIsAdmin(): boolean {
  const [isAdmin, setIsAdmin] = useState<boolean>(false);

  useEffect(() => {
    if (!hasToken()) return;
    let cancelled = false;

    getAdminMe()
      .then((admin) => {
        if (!cancelled) setIsAdmin(Boolean(admin));
      })
      .catch(() => {
        /* token ditolak atau jaringan gagal: perlakukan sebagai pengunjung biasa */
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return isAdmin;
}

/* ---- Tombol Masuk / Dashboard Admin (dipakai di header dan hero) ---- */

interface MasukButtonProps {
  href: string;
  label: string;
  isNavigating: boolean;
  onClick: (e: React.MouseEvent<HTMLAnchorElement>) => void;
  className: string;
}

function MasukButton({ href, label, isNavigating, onClick, className }: MasukButtonProps) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-disabled={isNavigating}
      className={`inline-flex items-center bg-[#013880] font-bold text-white transition-colors hover:bg-[#0074e6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0a84ff] focus-visible:ring-offset-2 ${
        isNavigating ? "pointer-events-none opacity-75" : ""
      } ${className}`}
    >
      {isNavigating ? (
        <>
          <Loader2 size={16} className="animate-spin" aria-hidden="true" />
          Memuat...
        </>
      ) : (
        <>
          {label}
          <ArrowRight size={16} aria-hidden="true" />
        </>
      )}
    </Link>
  );
}

export function LandingView() {
  const router = useRouter();
  const [isNavigating, setIsNavigating] = useState<boolean>(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isAdmin = useIsAdmin();
  const target = isAdmin ? ROUTES.admin : ROUTES.masuk;
  const label = isAdmin ? "Dashboard Admin" : "Masuk";

  const dark = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot,
  );

  // Bersihkan timer apabila komponen ditutup sebelum jeda navigasi berakhir
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  // Jika halaman dipulihkan dari cache browser (tombol Back), buka kembali tombolnya
  useEffect(() => {
    const onPageShow = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      if (timerRef.current) clearTimeout(timerRef.current);
      setIsNavigating(false);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  const handleMasukClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    // Biarkan perilaku bawaan untuk buka di tab baru (Ctrl/Cmd/Shift-klik, klik tengah)
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;

    e.preventDefault();

    if (isNavigating) return;
    setIsNavigating(true);

    timerRef.current = setTimeout(() => {
      router.push(target);
    }, NAVIGATE_DELAY_MS);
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
        <Link
          href="/landing"
          aria-label="myITS Transportasi Management"
          className="flex items-baseline gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0a84ff]"
        >
          <span className={`text-3xl font-extrabold tracking-tighter ${t.logo}`}>
            myITS
          </span>
          <span
            className={`hidden text-lg font-semibold tracking-tight sm:inline ${t.heading}`}
          >
            Transportasi Management
          </span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-4">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={dark ? "Aktifkan tema terang" : "Aktifkan tema gelap"}
            className={`rounded-full p-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0a84ff] ${t.toggle}`}
          >
            {dark ? <Sun size={20} /> : <Moon size={20} />}
          </button>

          {/* Jadwal Reservasi: di samping tombol Masuk (hanya ikon di layar kecil) */}
          <Link
            href={ROUTES.jadwal}
            aria-label="Jadwal Reservasi"
            className={`inline-flex items-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0a84ff] ${t.link}`}
          >
            <CalendarDays size={18} aria-hidden="true" />
            <span className="hidden sm:inline">Jadwal Reservasi</span>
          </Link>

          <MasukButton
            href={target}
            label={label}
            isNavigating={isNavigating}
            onClick={handleMasukClick}
            className="gap-2 rounded-xl px-5 py-3 text-sm sm:px-6"
          />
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
          <h1 className="max-w-xl text-3xl leading-[1.25] sm:text-4xl">
            <span className={`block font-normal ${t.heading}`}>Welcome to</span>
            <span className={`block ${t.accent}`}>
              <span className="font-extrabold tracking-tighter">myITS</span>{" "}
              <span className="font-semibold tracking-tight">Transportasi</span>
              <span className="block font-semibold tracking-tight">Management</span>
            </span>
          </h1>

          <p className={`mt-8 max-w-md text-base leading-7 ${t.muted}`}>
            Sistem informasi pengelolaan transportasi ITS untuk peminjaman
            kendaraan, jadwal reservasi, dan pemantauan status peminjaman.
          </p>

          <MasukButton
            href={target}
            label={label}
            isNavigating={isNavigating}
            onClick={handleMasukClick}
            className="mt-10 gap-3 rounded-2xl px-12 py-4 text-sm"
          />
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