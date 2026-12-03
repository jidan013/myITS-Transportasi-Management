"use client";

import { Suspense, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import axios from "axios";
import { toast } from "sonner";

import { loginAdmin, saveAuth } from "@/lib/services/auth-service";
import type { LoginPayload } from "@/types/auth";

const DEFAULT_NEXT = "/adminbma/dashboard";

// Bentuk dekoratif yang sama dengan landing & dashboard
const SHAPES = [
  "M80 90C80 30 20 30 20 100C20 170 90 180 150 120",
  "M220 60L420 260",
  "M520 40C580 10 650 70 720 150",
  "M760 230C820 300 900 300 960 240",
  "M300 330L420 420",
];

const fieldClass =
  "w-full rounded-xl border bg-background py-3 pl-11 pr-4 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground hover:border-foreground/30 focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground";

// Hanya izinkan path internal agar ?next= tidak bisa dipakai untuk redirect ke situs lain
function safeNext(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return DEFAULT_NEXT;
  return raw;
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNext(searchParams.get("next"));

  const [credentials, setCredentials] = useState<LoginPayload>({
    email: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (e: ChangeEvent<HTMLInputElement>): void => {
    const { name, value } = e.target;
    setCredentials((prev) => ({ ...prev, [name]: value }));
    if (error) setError(null);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    if (loading) return;

    if (!credentials.email.trim() || !credentials.password) {
      setError("Email dan kata sandi wajib diisi.");
      return;
    }

    setLoading(true);
    setError(null);

    const toastId = toast.loading("Sedang masuk...", {
      description: "Mohon tunggu sebentar.",
    });

    try {
      const response = await loginAdmin({
        email: credentials.email.trim(),
        password: credentials.password,
      });
      saveAuth(response.token);

      toast.success("Login berhasil", {
        id: toastId,
        description: "Selamat datang di Admin BMA.",
      });

      router.replace(next);
    } catch (err: unknown) {
      if (axios.isAxiosError<{ message?: string }>(err)) {
        const message =
          err.response?.data?.message ??
          "Login gagal. Periksa kembali email dan kata sandi.";
        setError(message);
        toast.error("Login gagal", { id: toastId, description: message });
      } else {
        setError("Terjadi kesalahan koneksi ke server.");
        toast.error("Koneksi gagal", {
          id: toastId,
          description: "Tidak dapat terhubung ke server.",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background px-4 py-10">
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

      <div className="relative z-10 w-full max-w-md">
        <div className="mb-8 text-center">
          <h2 className="mb-4 text-xl font-bold text-foreground md:text-2xl">
            Selamat Datang
          </h2>

          <h1 className="text-2xl font-extrabold tracking-tight text-foreground md:text-3xl">
            myITS Transportasi
          </h1>

          <p className="mt-1 text-sm font-semibold uppercase tracking-widest text-[#013880]">
            Management System
          </p>

          <p className="mt-4 text-sm text-muted-foreground">
            Silakan masuk untuk mengakses sistem transportasi
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            Biro Manajemen Aset · Institut Teknologi Sepuluh Nopember
          </p>
        </div>

        {/* KARTU */}
        <div className="rounded-2xl border bg-card p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="text-lg font-bold tracking-tight text-foreground">
              Login Administrator
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Masukkan kredensial Anda untuk mengakses portal admin.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {/* EMAIL */}
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-bold text-foreground"
              >
                Email
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground">
                  <Mail className="h-4 w-4" aria-hidden="true" />
                </span>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  placeholder="contoh@its.ac.id"
                  value={credentials.email}
                  onChange={handleChange}
                  disabled={loading}
                  className={fieldClass}
                />
              </div>
            </div>

            {/* PASSWORD */}
            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-bold text-foreground"
              >
                Kata sandi
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground">
                  <Lock className="h-4 w-4" aria-hidden="true" />
                </span>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={credentials.password}
                  onChange={handleChange}
                  disabled={loading}
                  className={`${fieldClass} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? "Sembunyikan kata sandi"
                      : "Tampilkan kata sandi"
                  }
                  className="absolute inset-y-0 right-3 flex items-center rounded-lg px-1 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {/* TOMBOL */}
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-primary px-5 py-3.5 text-sm font-bold text-primary-foreground transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? (
                <>
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  Sedang masuk...
                </>
              ) : (
                "Masuk"
              )}
            </button>
          </form>

          <p className="mt-6 border-t pt-4 text-center text-xs text-muted-foreground">
            Akses khusus administrator BMA ITS
          </p>
        </div>

        <p className="mt-6 text-center text-xs leading-relaxed text-muted-foreground">
          © {new Date().getFullYear()} Institut Teknologi Sepuluh Nopember
          <br />
          Biro Manajemen Aset
        </p>
      </div>
    </div>
  );
}

// useSearchParams wajib dibungkus Suspense agar build Next.js tidak error
export default function AdminLoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
