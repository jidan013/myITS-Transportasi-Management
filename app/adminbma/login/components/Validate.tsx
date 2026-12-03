"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, CheckCircle2, XCircle } from "lucide-react";

const DASHBOARD_PATH = "/adminbma/dashboard";
const LOGIN_PATH = "/adminbma/login";
const REDIRECT_DELAY_MS = 3000;
const MAX_MESSAGE = 200;

// Bentuk dekoratif yang sama dengan landing, dashboard, dan login
const SHAPES = [
  "M80 90C80 30 20 30 20 100C20 170 90 180 150 120",
  "M220 60L420 260",
  "M520 40C580 10 650 70 720 150",
  "M760 230C820 300 900 300 960 240",
  "M300 330L420 420",
];

function ValidationContent() {
  const params = useSearchParams();
  const router = useRouter();

  const isSuccess = params.get("status") === "success";
  const message = params.get("message")?.slice(0, MAX_MESSAGE);

  // Sukses: otomatis ke dashboard setelah jeda singkat
  useEffect(() => {
    if (!isSuccess) return;
    const timer = setTimeout(() => router.replace(DASHBOARD_PATH), REDIRECT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [isSuccess, router]);

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-10">
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full text-foreground/[0.04]"
        viewBox="0 0 1000 420"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        stroke="currentColor"
        strokeWidth={60}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {SHAPES.map((d) => (
          <path key={d} d={d} />
        ))}
      </svg>

      <div
        role="status"
        aria-live="polite"
        className="relative z-10 w-full max-w-md rounded-2xl border bg-card p-6 text-center sm:p-8"
      >
        {isSuccess ? (
          <>
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
              <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-foreground">
              Login <span className="text-primary">berhasil</span>
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Autentikasi administrator berhasil. Anda akan diarahkan ke dashboard.
            </p>

            <button
              type="button"
              onClick={() => router.replace(DASHBOARD_PATH)}
              className="mt-7 flex w-full items-center justify-center gap-2 rounded-2xl bg-primary px-5 py-3.5 text-sm font-bold text-primary-foreground transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              Ke dashboard
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </>
        ) : (
          <>
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-300">
              <XCircle className="h-8 w-8" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-foreground">
              Login <span className="text-red-600 dark:text-red-400">gagal</span>
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {message || "Akses administrator ditolak."}
            </p>

            <button
              type="button"
              onClick={() => router.replace(LOGIN_PATH)}
              className="mt-7 flex w-full items-center justify-center gap-2 rounded-2xl bg-primary px-5 py-3.5 text-sm font-bold text-primary-foreground transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              Kembali ke login
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// useSearchParams wajib dibungkus Suspense agar build Next.js tidak error
export default function ValidationPage() {
  return (
    <Suspense fallback={null}>
      <ValidationContent />
    </Suspense>
  );
}