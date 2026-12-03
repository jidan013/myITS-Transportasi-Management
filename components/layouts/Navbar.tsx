"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { useScroll, useMotionValueEvent } from "motion/react";

import { getAdminMe, logoutAdmin } from "@/lib/services/auth-service";
import type { Admin } from "@/types/auth";

import {
  IconChevronDown,
  IconDashboard,
  IconFile,
  IconHistory,
  IconDatabase,
  IconReport,
  IconCurrencyDollar,
  IconPhoto,
  IconCar,
  IconHelp,
  IconLogout,
  IconShield,
  IconClock,
  IconMenu,
  IconX,
} from "@tabler/icons-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// ─────────────────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────────────────

interface NavItem {
  name: string;
  link: string;
  icon: React.ElementType;
}

interface NavItemWithIcon {
  name: string;
  link: string;
  icon: React.ElementType;
}

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────────────────────────────────────

const NAV_CENTER: NavItemWithIcon[] = [
  { name: "Dashboard", link: "/", icon: IconDashboard },
  { name: "Jadwal", link: "/jadwal", icon: IconClock },
  { name: "Peminjaman", link: "/form", icon: IconFile },
  { name: "Status", link: "/status", icon: IconHistory },
];

const NAV_ADMIN: NavItemWithIcon[] = [
  { name: "Permintaan", link: "/adminbma/permintaan", icon: IconDatabase },
  { name: "Laporan", link: "/adminbma/laporan", icon: IconReport },
  { name: "Biaya", link: "/adminbma/biaya", icon: IconCurrencyDollar },
];

const DOCUMENTS: NavItemWithIcon[] = [
  { name: "SOP", link: "/sop", icon: IconReport },
  { name: "Foto Kendaraan", link: "/foto", icon: IconPhoto },
  { name: "Jenis Kendaraan", link: "/jenis-kendaraan", icon: IconCar },
  { name: "Kontak & Bantuan", link: "/kontak", icon: IconHelp },
];

// ─────────────────────────────────────────────────────────────────────────────
// HOOKS
// ─────────────────────────────────────────────────────────────────────────────

function useScrolled(): boolean {
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState<boolean>(false);

  useMotionValueEvent(scrollY, "change", (v: number) => {
    setScrolled(v > 20);
  });

  return scrolled;
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENTS
// ─────────────────────────────────────────────────────────────────────────────

function TopNavLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}): React.ReactElement {
  const pathname = usePathname();
  const isActive = pathname === href || (href !== "/" && pathname.startsWith(href));

  return (
    <Link
      href={href}
      className={`relative text-sm font-medium whitespace-nowrap h-[64px] flex items-center transition-colors duration-150
        ${isActive ? "text-[#C9A84C]" : "text-white/55 hover:text-white"}`}
    >
      {children}
      {isActive && (
        <span className="absolute bottom-0 left-0 right-0 h-[2px] rounded-t-full bg-[#C9A84C]" />
      )}
    </Link>
  );
}

function DashboardNavLink({
  admin,
  loading,
}: {
  admin: Admin | null;
  loading: boolean;
}): React.ReactElement {
  const pathname = usePathname();
  const href = !loading && admin ? "/adminbma/dashboard" : "/";
  const isActive = pathname === href || (href !== "/" && pathname.startsWith(href));

  return (
    <Link
      href={href}
      className={`relative text-sm font-medium whitespace-nowrap h-[64px] flex items-center transition-colors duration-150
        ${isActive ? "text-[#C9A84C]" : "text-white/55 hover:text-white"}`}
    >
      Dashboard
      {isActive && (
        <span className="absolute bottom-0 left-0 right-0 h-[2px] rounded-t-full bg-[#C9A84C]" />
      )}
    </Link>
  );
}

function NavDropdown({
  label,
  items,
  isAdmin = false,
}: {
  label: string;
  items: NavItemWithIcon[];
  isAdmin?: boolean;
}): React.ReactElement {
  const router = useRouter();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={`flex items-center gap-1 text-sm font-medium whitespace-nowrap h-[64px] transition-colors focus:outline-none group
          ${isAdmin ? "text-[#C9A84C] hover:text-[#d4b05a]" : "text-white/55 hover:text-white"}`}
      >
        {isAdmin && (
          <IconShield className="h-3.5 w-3.5 shrink-0 text-[#C9A84C]" />
        )}
        {label}
        <IconChevronDown
          className={`h-3 w-3 transition-transform duration-200 group-data-[state=open]:rotate-180
            ${isAdmin ? "text-[#C9A84C]/50" : "text-white/25"}`}
        />
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="start"
        sideOffset={0}
        className="w-52 rounded-xl border border-white/8 bg-[#0e2040] shadow-2xl shadow-black/40 p-1.5"
      >
        {isAdmin && (
          <div className="px-3 pt-2 pb-1.5 text-[10px] font-bold text-[#C9A84C] uppercase tracking-widest">
            Manajemen Armada
          </div>
        )}
        {items.map((item) => (
          <DropdownMenuItem
            key={item.name}
            onClick={() => router.push(item.link)}
            className="cursor-pointer rounded-lg px-3 py-2.5 text-white/60 hover:text-white hover:bg-white/8 focus:bg-white/8 focus:text-white transition-colors"
          >
            <item.icon className="mr-2.5 h-4 w-4 text-white/30 shrink-0" />
            <span className="text-xs font-medium">{item.name}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function UserAvatar({
  admin,
  loading,
  onLogout,
}: {
  admin: Admin | null;
  loading: boolean;
  onLogout: () => void;
}): React.ReactElement {
  const router = useRouter();
  const initials = admin?.email ? admin.email.slice(0, 2).toUpperCase() : "G";

  if (loading) {
    return <div className="w-9 h-9 rounded-full bg-white/10 animate-pulse" />;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className="relative flex items-center justify-center w-9 h-9 rounded-full overflow-hidden
            border-2 border-white/15 hover:border-[#C9A84C]/60 transition-colors focus:outline-none"
          aria-label="User menu"
        >
          <div
            className={`w-full h-full flex items-center justify-center text-[11px] font-bold
              ${admin ? "bg-[#1E56A0] text-white" : "bg-white/15 text-white/60"}`}
          >
            {initials}
          </div>
          {admin && (
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-400 border-2 border-[#0A1931] rounded-full" />
          )}
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={12}
        className="w-56 rounded-xl border border-white/8 bg-[#0e2040] shadow-2xl shadow-black/40 p-1.5"
      >
        <div className="flex items-center gap-3 px-3 py-2.5 mb-0.5">
          <div
            className={`h-9 w-9 rounded-xl flex items-center justify-center text-[11px] font-bold shrink-0
              ${admin ? "bg-[#1E56A0] text-white" : "bg-white/15 text-white/50"}`}
          >
            {initials}
          </div>
          <div className="flex flex-col overflow-hidden">
            <span className="text-xs font-semibold text-white truncate max-w-[160px]">
              {admin?.email ?? "Tamu"}
            </span>
            <span className="text-[10px] text-white/35">
              {admin ? "Administrator ITS" : "Guest User"}
            </span>
          </div>
        </div>

        <DropdownMenuSeparator className="bg-white/8" />

        {admin ? (
          <>
            <DropdownMenuItem
              onClick={() => router.push("/adminbma/dashboard")}
              className="cursor-pointer rounded-lg mt-1 py-2.5 px-3 text-[#C9A84C] hover:text-[#d4b05a] focus:text-[#d4b05a] focus:bg-white/5 text-xs font-medium"
            >
              <IconShield className="mr-2.5 h-4 w-4 shrink-0" />
              Admin Panel
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={onLogout}
              className="cursor-pointer rounded-lg mt-0.5 py-2.5 px-3 text-red-400 hover:text-red-300 focus:text-red-300 focus:bg-red-500/10 text-xs font-medium"
            >
              <IconLogout className="mr-2.5 h-4 w-4 shrink-0" />
              Keluar dari Sistem
            </DropdownMenuItem>
          </>
        ) : (
          <DropdownMenuItem className="cursor-default py-2.5 px-3 text-white/40 text-xs font-medium">
            <IconShield className="mr-2.5 h-4 w-4 shrink-0" />
            Guest Access
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MOBILE NAV COMPONENTS
// ─────────────────────────────────────────────────────────────────────────────

function MobileMenu({
  isOpen,
  onClose,
  admin,
  loading,
  dashboardHref,
  onLogout,
}: {
  isOpen: boolean;
  onClose: () => void;
  admin: Admin | null;
  loading: boolean;
  dashboardHref: string;
  onLogout: () => void;
}) {
  const NAV_CENTER_WITHOUT_DASHBOARD = NAV_CENTER.filter(
    (item) => item.name !== "Dashboard"
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.3 }}
          className="lg:hidden overflow-hidden bg-[#0d1e36] border-b border-white/8"
        >
          <div className="px-4 pb-6 pt-3">
            {/* Brand Strip */}
            <div className="flex items-center gap-3 px-4 py-3 mb-3 rounded-xl bg-[#0A1931] border border-white/6">
              <span className="w-1 h-7 rounded-full bg-[#C9A84C] shrink-0" />
              <div>
                <p className="text-[11px] font-bold text-white leading-none">
                  MyITS Transportasi
                </p>
                <p className="text-[9px] text-white/35 mt-0.5">
                  Institut Teknologi Sepuluh Nopember
                </p>
              </div>
            </div>

            {/* Main Nav */}
            <div className="flex flex-col gap-0.5">
              <Link
                href={dashboardHref}
                onClick={onClose}
                className="flex items-center gap-3 w-full rounded-xl px-4 py-3 text-white/55 hover:bg-white/6 hover:text-white transition-colors text-sm font-medium"
              >
                <IconDashboard className="h-4 w-4 text-white/25 shrink-0" />
                Dashboard
              </Link>

              {NAV_CENTER_WITHOUT_DASHBOARD.map((item) => (
                <Link
                  key={item.name}
                  href={item.link}
                  onClick={onClose}
                  className="flex items-center gap-3 w-full rounded-xl px-4 py-3 text-white/55 hover:bg-white/6 hover:text-white transition-colors text-sm font-medium"
                >
                  <item.icon className="h-4 w-4 text-white/25 shrink-0" />
                  {item.name}
                </Link>
              ))}
            </div>

            {/* Documents */}
            <div className="mt-4 border-t border-white/6 pt-4">
              <p className="px-4 pb-2 text-[10px] font-bold text-white/30 uppercase tracking-widest">
                Dokumen
              </p>
              {DOCUMENTS.map((doc) => (
                <Link
                  key={doc.name}
                  href={doc.link}
                  onClick={onClose}
                  className="flex items-center gap-3 w-full rounded-xl px-4 py-2.5 text-white/50 hover:bg-white/6 hover:text-white transition-colors text-sm"
                >
                  <doc.icon className="h-4 w-4 text-white/25 shrink-0" />
                  {doc.name}
                </Link>
              ))}
            </div>

            {/* Admin Section */}
            {!loading && admin && (
              <div className="mt-4 border-t border-white/6 pt-4">
                <div className="flex items-center gap-2 px-4 pb-2">
                  <IconShield className="h-3.5 w-3.5 text-[#C9A84C] shrink-0" />
                  <p className="text-[10px] font-bold text-[#C9A84C] uppercase tracking-widest">
                    Admin Panel
                  </p>
                </div>
                {NAV_ADMIN.map((item) => (
                  <Link
                    key={item.name}
                    href={item.link}
                    onClick={onClose}
                    className="flex items-center gap-3 w-full rounded-xl px-4 py-2.5 text-[#C9A84C]/70 hover:bg-white/6 hover:text-[#C9A84C] transition-colors text-sm font-medium"
                  >
                    <item.icon className="h-4 w-4 text-[#C9A84C]/35 shrink-0" />
                    {item.name}
                  </Link>
                ))}
              </div>
            )}

            {/* User Card */}
            <div className="mt-5 pt-4 border-t border-white/6">
              <div className="flex items-center justify-between px-1">
                {loading ? (
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-xl bg-white/10 animate-pulse" />
                    <div className="space-y-1.5">
                      <div className="h-3 w-28 rounded bg-white/10 animate-pulse" />
                      <div className="h-2.5 w-20 rounded bg-white/10 animate-pulse" />
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-3">
                      <div
                        className={`h-9 w-9 rounded-xl flex items-center justify-center text-[11px] font-bold shrink-0
                          ${admin ? "bg-[#1E56A0] text-white" : "bg-white/10 text-white/50"}`}
                      >
                        {admin?.email ? admin.email.slice(0, 2).toUpperCase() : "G"}
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-white truncate max-w-[160px]">
                          {admin?.email ?? "Tamu"}
                        </p>
                        <p className="text-[10px] text-white/35">
                          {admin ? "Administrator ITS" : "Guest Mode"}
                        </p>
                      </div>
                    </div>
                    {admin && (
                      <button
                        onClick={() => {
                          onClose();
                          void onLogout();
                        }}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-red-400 hover:bg-red-500/10 transition text-xs font-medium"
                      >
                        <IconLogout className="h-3.5 w-3.5" />
                        Keluar
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────────────────────────────────────

export function NavbarDemo() {
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isMobileOpen, setIsMobileOpen] = useState<boolean>(false);

  const scrolled = useScrolled();
  const dashboardHref = !loading && admin ? "/adminbma/dashboard" : "/";

  const NAV_CENTER_WITHOUT_DASHBOARD = NAV_CENTER.filter(
    (item) => item.name !== "Dashboard"
  );

  // ── Init ──────────────────────────────────────────────────────────────────

  useEffect(() => {
    const init = async (): Promise<void> => {
      const token = document.cookie
        .split("; ")
        .find((row) => row.startsWith("token="))
        ?.split("=")[1];

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const data = await getAdminMe();
        setAdmin(data);
      } catch {
        document.cookie = "token=; Path=/; Max-Age=0; SameSite=Lax";
        setAdmin(null);
      } finally {
        setLoading(false);
      }
    };

    void init();
  }, []);

  // ── Logout ───────────────────────────────────────────────────────────────

  const handleLogout = useCallback(async (): Promise<void> => {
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

  // ─────────────────────────────────────────────────────────────────────────

  return (
    <motion.nav
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.6 }}
      className={`fixed inset-x-0 top-0 z-50 w-full py-3 transition-all duration-500 ${
        scrolled
          ? "bg-[#0A1931]/90 backdrop-blur-xl shadow-lg border-b border-white/8"
          : "bg-[#0A1931]"
      }`}
    >
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16 lg:h-[64px]">
        {/* Logo */}
        <Link
          href={dashboardHref}
          className="text-white text-lg sm:text-2xl font-bold tracking-wider font-[family-name:var(--font-hanken)] shrink-0"
        >
          myITS Transportasi
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-4 xl:gap-7 h-[64px]">
          <DashboardNavLink admin={admin} loading={loading} />

          {NAV_CENTER_WITHOUT_DASHBOARD.map((item) => (
            <TopNavLink key={item.name} href={item.link}>
              {item.name}
            </TopNavLink>
          ))}

          <NavDropdown label="Dokumen" items={DOCUMENTS} />

          {!loading && admin && (
            <NavDropdown label="Admin" items={NAV_ADMIN} isAdmin />
          )}
        </nav>

        {/* Right Side */}
        <div className="flex items-center gap-2">
          <UserAvatar admin={admin} loading={loading} onLogout={handleLogout} />

          {/* Mobile Toggle */}
          <button
            onClick={() => setIsMobileOpen(!isMobileOpen)}
            className="lg:hidden p-2 rounded-lg hover:bg-white/10 transition-colors text-white"
            aria-label="Toggle menu"
          >
            {isMobileOpen ? (
              <IconX className="w-5 h-5" />
            ) : (
              <IconMenu className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      <MobileMenu
        isOpen={isMobileOpen}
        onClose={() => setIsMobileOpen(false)}
        admin={admin}
        loading={loading}
        dashboardHref={dashboardHref}
        onLogout={handleLogout}
      />
    </motion.nav>
  );
}