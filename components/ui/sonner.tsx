
"use client";

import {
  Toaster as Sonner,
  type ToasterProps,
} from "sonner";
import {
  CheckCircle2,
  Info,
  AlertTriangle,
  XCircle,
  Loader2,
  X,
} from "lucide-react";

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      position="top-right"
      richColors={false}
      closeButton
      expand={false}
      visibleToasts={4}
      duration={3500}
      gap={12}
      offset={24}
      icons={{
        success: <CheckCircle2 className="h-5 w-5 text-emerald-600" />,
        info: <Info className="h-5 w-5 text-blue-600" />,
        warning: <AlertTriangle className="h-5 w-5 text-amber-500" />,
        error: <XCircle className="h-5 w-5 text-red-600" />,
        loading: <Loader2 className="h-5 w-5 animate-spin text-blue-600" />,
        close: <X className="h-4 w-4" />,
      }}
      toastOptions={{
        className:
          "!rounded-xl !border !border-slate-200 !bg-white !text-slate-800 !shadow-lg !shadow-slate-900/5 !font-sans",
        classNames: {
          toast:
            "!flex !items-start !gap-3 !p-4 !rounded-xl !border !border-slate-200 !bg-white !shadow-lg",
          title:
            "!text-sm !font-semibold !text-slate-900 !tracking-tight",
          description:
            "!mt-1 !text-xs !leading-relaxed !text-slate-500",
          icon: "!mt-0.5",
          success:
            "!border-emerald-200 !bg-white",
          error:
            "!border-red-200 !bg-white",
          info:
            "!border-blue-200 !bg-white",
          warning:
            "!border-amber-200 !bg-white",
          loading:
            "!border-blue-200 !bg-white",
          default:
            "!border-slate-200 !bg-white",
          closeButton:
            "!border-slate-200 !bg-white !text-slate-500 hover:!bg-slate-100",
          actionButton:
            "!rounded-lg !bg-blue-700 !text-white hover:!bg-blue-800 !text-xs !font-semibold",
          cancelButton:
            "!rounded-lg !bg-slate-100 !text-slate-600 hover:!bg-slate-200 !text-xs",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
