"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import axios from "axios";
import {
  IconCar,
  IconClock,
  IconDatabase,
  IconCurrencyDollar,
  IconFile,
  IconHelp,
  IconHistory,
  IconLayoutDashboard,
  IconLogout,
  IconMenu2,
  IconPhoto,
  IconReport,
  IconShield,
  IconX,
} from "@tabler/icons-react";

import { getAdminMe, logoutAdmin } from "@/lib/services/auth-service";
import type { Admin } from "@/types/auth";

// ─────────────────────────────────────────────────────────────────────────────
// TYPES & CONSTANTS
// ─────────────────────────────────────────────────────────────────────────────

interface NavItem {
  name: string;
  link: string;
  icon: React.ElementType;
  /** Tujuan khusus saat admin login (kalau beda dari link publik) */
  adminLink?: string;
  /** Disembunyikan saat admin login (fitur khusus pengguna publik) */
  publicOnly?: boolean;
}

interface NavSection {
  label?: string;
  items: NavItem[];
}

const SIDEBAR_WIDTH = 280; // px, samakan dengan w-[280px] & lg:pl-[280px]

const DASHBOARD_ITEM: NavItem = {
  name: "Dashboard",
  link: "/beranda",
  adminLink: "/adminbma/dashboard",
  icon: IconLayoutDashboard,
};

const NAV_MENU: NavItem[] = [
  { name: "Jadwal", link: "/jadwal", icon: IconClock },
  { name: "Peminjaman", link: "/form", icon: IconFile, publicOnly: true },
  { name: "Status", link: "/status", icon: IconHistory, publicOnly: true },
];

const NAV_DOCUMENTS: NavItem[] = [
  { name: "SOP", link: "/sop", icon: IconReport },
  { name: "Foto Kendaraan", link: "/foto", icon: IconPhoto },
  { name: "Jenis Kendaraan", link: "/jenis-kendaraan", icon: IconCar },
  { name: "Kontak & Bantuan", link: "/kontak", icon: IconHelp },
];

const NAV_ADMIN: NavItem[] = [
  { name: "Permintaan", link: "/adminbma/permintaan", icon: IconDatabase },
  { name: "Laporan", link: "/adminbma/laporan", icon: IconReport },
  { name: "Biaya", link: "/adminbma/biaya", icon: IconCurrencyDollar },
];

/** Susun menu sesuai peran: publik atau admin. */
function buildSections(isAdmin: boolean): NavSection[] {
  const resolve = (item: NavItem): NavItem => ({
    ...item,
    link: isAdmin && item.adminLink ? item.adminLink : item.link,
  });
  const visible = (items: NavItem[]): NavItem[] =>
    (isAdmin ? items.filter((i) => !i.publicOnly) : items).map(resolve);

  const sections: NavSection[] = [{ items: [resolve(DASHBOARD_ITEM)] }];
  if (isAdmin) sections.push({ label: "Admin", items: NAV_ADMIN });
  sections.push({ label: "Menu", items: visible(NAV_MENU) });
  sections.push({ label: "Dokumen", items: visible(NAV_DOCUMENTS) });
  return sections;
}

// ─────────────────────────────────────────────────────────────────────────────
// HOOK: sesi admin
// ─────────────────────────────────────────────────────────────────────────────

function readToken(): string | undefined {
  const token = document.cookie
    .split("; ")
    .find((row) => row.startsWith("token="))
    ?.split("=")[1];
  return token && token !== "undefined" ? token : undefined;
}

function useAdminSession() {
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // setState hanya dipanggil di dalam callback async (bukan di body effect).
  useEffect(() => {
    let cancelled = false;

    const request: Promise<Admin | null> = readToken()
      ? getAdminMe().catch((err: unknown) => {
          // Hapus cookie hanya jika token memang ditolak (401).
          // Error jaringan / 500 tidak boleh membuat admin ter-logout.
          if (axios.isAxiosError(err) && err.response?.status === 401) {
            document.cookie = "token=; Path=/; Max-Age=0; SameSite=Lax";
          }
          return null;
        })
      : Promise.resolve(null);

    request.then((result) => {
      if (cancelled) return;
      setAdmin(result);
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    const toastId = toast.loading("Sedang keluar...", {
      description: "Mohon tunggu sebentar.",
    });

    try {
      await logoutAdmin();
      toast.success("Logout berhasil", {
        id: toastId,
        description: "Anda telah keluar dari sistem.",
      });
      window.location.replace("/");
    } catch {
      toast.error("Logout gagal", {
        id: toastId,
        description: "Terjadi kesalahan, coba lagi.",
      });
    }
  }, []);

  return { admin, loading, logout };
}

// ─────────────────────────────────────────────────────────────────────────────
// LOGO (sama dengan halaman landing myITS Transportasi Management)
// ─────────────────────────────────────────────────────────────────────────────

function MyITSMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 56 20"
      focusable="false"
      aria-label="myITS"
      role="img"
      className={className}
    >
      <path
        fill="currentColor"
        d="M30.634.323v2.693h-3.01c.185-.277.29-.353.455-.473.073-.053.157-.114.265-.205.226-.19.528-.476.845-.775.551-.52 1.144-1.08 1.445-1.24ZM56 10.536v.638a4.806 4.806 0 0 1-.728 2.207c-1.068 1.71-3.623 2.561-5.829 2.561-1.517 0-2.334-.198-3.396-.455-.274-.066-.564-.136-.886-.208-.135-.03-.236-.044-.315-.054-.254-.035-.27-.037-.37-.445a6.784 6.784 0 0 1-.092-.48c-.029-.173-.059-.35-.099-.514a13.73 13.73 0 0 0-.137-.501c-.132-.457-.287-.996-.294-1.329.344.08.686.167 1.03.254 1.402.353 2.84.716 4.56.716 1.28 0 3.224-.371 3.224-1.616 0-1.607-2.023-2.034-3.865-2.423-.642-.136-1.263-.267-1.768-.441-1.821-.63-2.905-1.6-2.992-3.453-.024-.51.03-.886.076-1.21.028-.196.054-.374.058-.551h-4.515v10.556c0 1.014.169 1.199.401 1.454.107.118.228.25.352.485h-4.837c.027-.33.109-.378.208-.437.122-.072.272-.16.382-.803.093-.549.167-1.185.165-1.773-.002-.368-.001-.616 0-.865v-.86l-.11-7.757h-5.375v11.31c0 .407.153.544.315.69.127.114.26.233.33.495H26.55c.078-.291.2-.387.32-.481.124-.098.246-.193.314-.5.194-.875.15-7.823.127-11.318v-.002c-.005-.768-.009-1.37-.009-1.703 0-.85-.175-1.043-.432-1.325-.097-.107-.205-.226-.32-.398h29.343c-.088.33-.427.715-.743 1.074-.09.1-.176.2-.256.295-.17.203-.34.364-.512.525-.2.189-.4.377-.593.63a38.92 38.92 0 0 0-.053.069c-.449.592-.52.686-1.606.644-.185-.008-.426-.03-.7-.055-1.505-.137-4.028-.367-4.028 1.234 0 .67 1.418 1.066 3.057 1.524 1.708.477 3.655 1.021 4.486 2.012.64.762.99 1.662 1.056 2.584ZM2.472 7.325c-.036-.156-.083-.304-.13-.452-.083-.263-.166-.527-.192-.841-.229 0-.463-.01-.689-.02C.681 5.98 0 5.95 0 6.355v9.372h2.795v-5.279c0-1.924.776-2.37 2.042-2.37.859 0 1.182.952 1.182 1.832v5.816h2.687V10.88c0-2.11.559-2.8 2.15-2.8 1.07 0 1.182 1.476 1.182 2.585v5.063h2.688V9.802c0-1.987-.66-3.878-2.903-3.878h-.15c-.973-.002-1.891-.004-2.69.817l-.6.584c-.252-.186-.402-.374-.541-.548-.38-.474-.682-.853-2.79-.853-1.324 0-2.037.805-2.39 1.204a1.6 1.6 0 0 1-.19.197Zm14.08 10.34 1.183.108c.692 0 1.146-.369 1.446-.813.743-1.1.58-1.47.16-2.425a19.92 19.92 0 0 1-.285-.67c-.07-.177-.213-.524-.399-.979-.846-2.068-2.6-6.355-2.642-6.854h2.795c.2.38.36.883.505 1.344.043.136.085.269.126.393a959.957 959.957 0 0 0 .565 1.696c.054.162.12.35.193.554.32.903.76 2.145.76 3.015h.108c0-.787.702-2.839 1.283-4.538.394-1.151.732-2.14.76-2.464h2.902c-.068.291-.15.496-.242.73-.047.117-.096.242-.148.388-.15.42-.246.672-.409 1.098l-2.41 6.418c-.07.187-.138.378-.208.57-.932 2.578-1.999 5.528-6.042 4.584v-2.154Z"
      />
    </svg>
  );
}

function BrandBlock({ href }: { href: string }) {
  return (
    <Link
      href={href}
      className="flex flex-col items-center gap-1 rounded-lg"
      aria-label="myITS Transportasi Management"
    >
      <MyITSMark className="h-auto w-[92px] text-[#013880] dark:text-primary" />
      <span className="text-[15px] font-semibold leading-tight text-foreground">
        Transportasi Management
      </span>
    </Link>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SIDEBAR
// ─────────────────────────────────────────────────────────────────────────────

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function SidebarLink({
  item,
  onNavigate,
}: {
  item: NavItem;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const active = isRouteActive(pathname, item.link);

  return (
    <Link
      href={item.link}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`-mx-3 flex h-11 items-center gap-4 rounded-lg px-3 text-sm font-semibold transition-colors
        ${
          active
            ? "bg-muted text-primary"
            : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
        }`}
    >
      <item.icon className="h-[22px] w-[22px] shrink-0" stroke={1.5} />
      <span className="truncate">{item.name}</span>
    </Link>
  );
}

function NavSkeleton() {
  return (
    <div className="mt-6 space-y-6 border-t pt-6" aria-hidden="true">
      {[3, 4].map((rows) => (
        <div key={rows} className="space-y-3">
          <div className="h-3 w-16 animate-pulse rounded bg-muted" />
          {Array.from({ length: rows }).map((_, i) => (
            <div key={i} className="h-9 animate-pulse rounded-lg bg-muted/70" />
          ))}
        </div>
      ))}
    </div>
  );
}

function SidebarFooter({
  admin,
  loading,
  onLogout,
}: {
  admin: Admin | null;
  loading: boolean;
  onLogout: () => void;
}) {
  const initials = admin?.email ? admin.email.slice(0, 2).toUpperCase() : "G";

  return (
    <div className="shrink-0 border-t px-6 py-5">
      {loading ? (
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 animate-pulse rounded-full bg-muted" />
          <div className="space-y-1.5">
            <div className="h-3 w-28 animate-pulse rounded bg-muted" />
            <div className="h-2.5 w-20 animate-pulse rounded bg-muted" />
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-3">
            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border bg-muted text-xs font-bold text-primary">
              {initials}
              {admin && (
                <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-sidebar bg-emerald-500" />
              )}
            </div>
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-xs font-semibold text-foreground">
                {admin?.email ?? "Tamu"}
              </span>
              <span className="text-[11px] text-muted-foreground">
                {admin ? "Administrator ITS" : "Akses tamu"}
              </span>
            </div>
          </div>

          {admin && (
            <button
              type="button"
              onClick={onLogout}
              className="mt-4 flex h-11 w-full items-center gap-4 rounded-lg px-3 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/10"
            >
              <IconLogout className="h-[22px] w-[22px] shrink-0" stroke={1.5} />
              Keluar
            </button>
          )}
        </>
      )}
    </div>
  );
}

function SidebarContent({
  admin,
  loading,
  dashboardHref,
  onLogout,
  onNavigate,
}: {
  admin: Admin | null;
  loading: boolean;
  dashboardHref: string;
  onLogout: () => void;
  onNavigate?: () => void;
}) {
  const sections = buildSections(Boolean(admin));
  // Saat sesi masih dicek, tampilkan hanya Dashboard + skeleton
  // supaya menu tidak "berubah bentuk" setelah status admin diketahui.
  const visibleSections = loading ? sections.slice(0, 1) : sections;

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 flex-col items-center px-10 pb-6 pt-12">
        <BrandBlock href={dashboardHref} />
      </div>

      <nav
        aria-label="Navigasi utama"
        className="flex-1 overflow-y-auto px-10 pb-6"
      >
        {visibleSections.map((section, index) => (
          <div
            key={section.label ?? "root"}
            className={index === 0 ? "pt-4" : "mt-6 border-t pt-6"}
          >
            {section.label && (
              <p className="mb-3 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                {section.label === "Admin" && (
                  <IconShield className="h-3.5 w-3.5" stroke={1.75} />
                )}
                {section.label}
              </p>
            )}
            <div className="flex flex-col gap-1">
              {section.items.map((item) => (
                <SidebarLink key={item.name} item={item} onNavigate={onNavigate} />
              ))}
            </div>
          </div>
        ))}
        {loading && <NavSkeleton />}
      </nav>

      <SidebarFooter admin={admin} loading={loading} onLogout={onLogout} />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SHELL (sidebar + konten, tanpa top bar)
// ─────────────────────────────────────────────────────────────────────────────

export function SidebarLayouts({ children }: { children?: React.ReactNode }) {
  const { admin, loading, logout } = useAdminSession();
  const pathname = usePathname();

  // Drawer dianggap terbuka hanya selama path-nya sama dengan saat dibuka,
  // jadi otomatis tertutup saat pindah halaman (tanpa effect).
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const mobileOpen = openedAt === pathname;

  const openMobile = useCallback(() => setOpenedAt(pathname), [pathname]);
  const closeMobile = useCallback(() => setOpenedAt(null), []);

  const dashboardHref = !loading && admin ? "/adminbma/dashboard" : "/beranda";

  const handleLogout = useCallback(() => {
    closeMobile();
    void logout();
  }, [closeMobile, logout]);

  // Escape menutup drawer, scroll body dikunci saat terbuka
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeMobile();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [mobileOpen, closeMobile]);

  return (
    <div className="min-h-screen bg-background">
      {/* Sidebar desktop */}
      <aside
        className="fixed inset-y-0 left-0 z-40 hidden w-[280px] border-r bg-sidebar lg:block"
        aria-label="Sidebar"
      >
        <SidebarContent
          admin={admin}
          loading={loading}
          dashboardHref={dashboardHref}
          onLogout={handleLogout}
        />
      </aside>

      {/* Tombol buka menu (mobile saja, melayang tanpa top bar) */}
      <button
        type="button"
        onClick={openMobile}
        aria-label="Buka menu"
        aria-expanded={mobileOpen}
        className="fixed left-4 top-4 z-30 flex h-11 w-11 items-center justify-center rounded-xl border bg-card/90 text-foreground shadow-md backdrop-blur transition-colors hover:bg-muted lg:hidden"
      >
        <IconMenu2 className="h-6 w-6" />
      </button>

      {/* Sidebar mobile (drawer) */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              key="overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-50 bg-black/40 lg:hidden"
              onClick={closeMobile}
              aria-hidden="true"
            />
            <motion.aside
              key="drawer"
              initial={{ x: -SIDEBAR_WIDTH }}
              animate={{ x: 0 }}
              exit={{ x: -SIDEBAR_WIDTH }}
              transition={{ type: "tween", duration: 0.25, ease: "easeOut" }}
              className="fixed inset-y-0 left-0 z-50 w-[280px] border-r bg-sidebar lg:hidden"
              role="dialog"
              aria-modal="true"
              aria-label="Menu navigasi"
            >
              <button
                type="button"
                onClick={closeMobile}
                aria-label="Tutup menu"
                className="absolute right-3 top-3 rounded-lg p-2 text-muted-foreground hover:bg-muted"
              >
                <IconX className="h-5 w-5" />
              </button>
              <SidebarContent
                admin={admin}
                loading={loading}
                dashboardHref={dashboardHref}
                onLogout={handleLogout}
                onNavigate={closeMobile}
              />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Konten halaman: mobile diberi ruang untuk tombol menu, desktop mulai dari atas */}
      <main className="pt-16 lg:pl-[280px] lg:pt-0">{children}</main>
    </div>
  );
}

/** Alias agar import lama `NavbarDemo` tetap berjalan. */
export const NavbarDemo = SidebarLayouts;