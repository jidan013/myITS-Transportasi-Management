"use client";

import React, { useEffect, useSyncExternalStore } from "react";
import { useRouter, usePathname } from "next/navigation";
import { SidebarLayouts } from "@/components/layouts/SidebarLayouts";

function readToken(): string | undefined {
  if (typeof document === "undefined") return undefined;
  const token = document.cookie
    .split("; ")
    .find((row) => row.startsWith("token="))
    ?.split("=")[1];
  // cookie lama yang rusak (token=undefined) dianggap tidak ada
  return token && token !== "undefined" ? token : undefined;
}

// Cookie tidak punya event perubahan; cukup dibaca ulang tiap render.
const subscribe = () => () => {};
const getServerSnapshot = (): string | undefined => undefined;

function AuthLoading(): React.ReactElement {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <div className="relative h-10 w-10">
          <div className="absolute inset-0 rounded-full border-[3px] border-muted" />
          <div className="absolute inset-0 animate-spin rounded-full border-[3px] border-transparent border-t-primary" />
        </div>
        <p className="text-xs font-medium tracking-wide text-primary">Memeriksa sesi…</p>
      </div>
    </div>
  );
}

const DEFAULT_ADMIN_HOME = "/adminbma/dashboard";
const PUBLIC_PATHS = ["/adminbma/login"];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  const router = useRouter();
  const pathname = usePathname();

  const isPublic = PUBLIC_PATHS.some((p) => pathname?.startsWith(p));
  const isAdminRoot = pathname === "/adminbma" || pathname === "/adminbma/";

  const token = useSyncExternalStore(subscribe, readToken, getServerSnapshot);

  useEffect(() => {
    if (isPublic) return;

    const currentToken = readToken(); // baca langsung dari cookie, bukan dari snapshot

    if (!currentToken) {
      const next = encodeURIComponent(
        isAdminRoot ? DEFAULT_ADMIN_HOME : (pathname ?? DEFAULT_ADMIN_HOME)
      );
      router.replace(`/adminbma/login?next=${next}`);
      return;
    }

    if (isAdminRoot) router.replace(DEFAULT_ADMIN_HOME);
  }, [pathname, isPublic, isAdminRoot, router]);

  // Halaman login: tanpa sidebar
  if (isPublic) return <div className="w-full">{children}</div>;

  // Belum ada token / sedang redirect
  if (!token || isAdminRoot) return <AuthLoading />;

  // Sama persis dengan (public)/layout.tsx
  return <SidebarLayouts>{children}</SidebarLayouts>;
}