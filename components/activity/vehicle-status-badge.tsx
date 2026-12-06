import type { ReactElement } from "react";
import type { VehicleLiveStatus } from "@/types/vehicle";

const CONFIG: Record<
  VehicleLiveStatus,
  { dot: string; cls: string; label: string }
> = {
  available: {
    dot: "bg-emerald-500",
    cls: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
    label: "Tersedia",
  },
  borrowed: {
    dot: "bg-blue-500",
    cls: "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300",
    label: "Sedang digunakan",
  },
  maintenance: {
    dot: "bg-amber-500",
    cls: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
    label: "Perawatan",
  },
};

export function VehicleStatusBadge({
  status,
}: {
  status: VehicleLiveStatus;
}): ReactElement {
  const cfg = CONFIG[status] ?? CONFIG.maintenance;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${cfg.cls}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} aria-hidden="true" />
      {cfg.label}
    </span>
  );
}