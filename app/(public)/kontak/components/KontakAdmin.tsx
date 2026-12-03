"use client";

import { useState, useCallback } from "react";
import type { FormEvent, ChangeEvent, ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Mail,
  Phone,
  MapPin,
  Clock,
  Send,
  CheckCircle2,
  AlertCircle,
  MessageCircle,
  User,
  Building2,
  Globe,
  ChevronRight,
  Sparkles,
  ExternalLink,
  Copy,
} from "lucide-react";

// ============================================================
// ITS COLOR SYSTEM
// ============================================================

const ITS_COLORS = {
  primary: "#013C9E",
  primaryDark: "#002B70",
  primaryLight: "#EAF1FF",
  secondary: "#0756B5",
  accent: "#FFBD07",
  success: "#16A34A",
  warning: "#D97706",
  danger: "#DC2626",
  white: "#FFFFFF",
  gray50: "#F8FAFC",
  gray100: "#F1F5F9",
  gray200: "#E2E8F0",
  gray300: "#CBD5E1",
  gray400: "#94A3B8",
  gray500: "#64748B",
  gray600: "#475569",
  gray700: "#334155",
  gray800: "#1E293B",
  gray900: "#0F172A",
};

// ============================================================
// CONSTANTS
// ============================================================

const ADMIN_WA = "6282220222185";

const CONTACT_INFO: {
  icon: ReactNode;
  label: string;
  value: string;
  href?: string;
  type: "link" | "text";
}[] = [
  {
    icon: <Phone className="h-5 w-5" />,
    label: "Telepon",
    value: "(031) 5994251",
    href: "tel:+62315994251",
    type: "link",
  },
  {
    icon: <Mail className="h-5 w-5" />,
    label: "Email",
    value: "bma@its.ac.id",
    href: "mailto:bma@its.ac.id",
    type: "link",
  },
  {
    icon: <MapPin className="h-5 w-5" />,
    label: "Alamat",
    value: "Gedung KPA ITS Lt. 2, Kampus Sukolilo, Surabaya",
    type: "text",
  },
  {
    icon: <Clock className="h-5 w-5" />,
    label: "Jam Operasional",
    value: "Senin - Jumat, 08:00 - 16:00 WIB",
    type: "text",
  },
];

// ============================================================
// ANIMATION
// ============================================================

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35 },
  },
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.07,
      delayChildren: 0.05,
    },
  },
};

const scaleIn = {
  hidden: { opacity: 0, scale: 0.98 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.3 },
  },
};

// ============================================================
// TYPES
// ============================================================

interface ContactForm {
  nama: string;
  email: string;
  pesan: string;
}

interface ContactInputProps {
  label: string;
  name: keyof ContactForm;
  value: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  placeholder: string;
  icon: ReactNode;
  type?: string;
}

// ============================================================
// REUSABLE INPUT
// ============================================================

function ContactInput({
  label,
  name,
  value,
  onChange,
  placeholder,
  icon,
  type = "text",
}: ContactInputProps) {
  return (
    <div>
      <label
        htmlFor={name}
        className="mb-2 block text-sm font-semibold text-slate-700"
      >
        {label} <span className="text-red-500">*</span>
      </label>

      <div className="relative">
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
          {icon}
        </span>

        <input
          id={name}
          type={type}
          name={name}
          value={value}
          onChange={onChange}
          required
          autoComplete={
            name === "nama"
              ? "name"
              : name === "email"
                ? "email"
                : "off"
          }
          placeholder={placeholder}
          className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-800 outline-none transition-all placeholder:text-slate-400 hover:border-slate-300 focus:border-[#013C9E] focus:ring-4 focus:ring-[#013C9E]/10"
        />
      </div>
    </div>
  );
}

// ============================================================
// CONTACT ITEM
// ============================================================

function ContactItem({
  item,
  index,
}: {
  item: (typeof CONTACT_INFO)[number];
  index: number;
}) {
  const content = (
    <motion.div
      variants={fadeUp}
      className="group flex items-start gap-3 rounded-xl p-3 transition-colors hover:bg-white/10"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 transition-colors group-hover:bg-white/20">
        {item.icon}
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-blue-200">
          {item.label}
        </p>

        <p className="mt-1 break-words text-sm font-semibold leading-relaxed text-white transition-colors group-hover:text-[#FFBD07]">
          {item.value}
        </p>
      </div>

      {item.type === "link" && (
        <ExternalLink className="mt-1 h-3.5 w-3.5 shrink-0 text-blue-200 opacity-0 transition-opacity group-hover:opacity-100" />
      )}
    </motion.div>
  );

  if (item.type === "link" && item.href) {
    return (
      <motion.div key={index}>
        <a href={item.href}>{content}</a>
      </motion.div>
    );
  }

  return <div key={index}>{content}</div>;
}

// ============================================================
// MAIN COMPONENT
// ============================================================

export default function KontakAdminPage() {
  const [form, setForm] = useState<ContactForm>({
    nama: "",
    email: "",
    pesan: "",
  });

  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  // ----------------------------------------------------------
  // FORM CHANGE
  // ----------------------------------------------------------

  const handleChange = useCallback(
    (
      event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => {
      const { name, value } = event.target;

      setForm((previous) => ({
        ...previous,
        [name]: value,
      }));

      setError(null);
      setIsSuccess(false);
    },
    []
  );

  // ----------------------------------------------------------
  // FORM VALIDATION
  // ----------------------------------------------------------

  const validateForm = useCallback((): string | null => {
    const nama = form.nama.trim();
    const email = form.email.trim();
    const pesan = form.pesan.trim();

    if (!nama) {
      return "Nama lengkap wajib diisi.";
    }

    if (!email) {
      return "Email wajib diisi.";
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email)) {
      return "Format email tidak valid. Periksa kembali email Anda.";
    }

    if (!pesan) {
      return "Pesan wajib diisi.";
    }

    if (pesan.length < 10) {
      return "Pesan terlalu singkat. Silakan jelaskan kebutuhan Anda.";
    }

    return null;
  }, [form]);

  // ----------------------------------------------------------
  // SUBMIT FORM
  // ----------------------------------------------------------

  const handleSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();

      setError(null);
      setIsSuccess(false);

      const validationError = validateForm();

      if (validationError) {
        setError(validationError);
        return;
      }

      const message = `Halo Admin BMA ITS,

Saya ingin menghubungi admin melalui website kontak.

━━━━━━━━━━━━━━━━━━━━━━━━━━━
DATA PEMOHON
━━━━━━━━━━━━━━━━━━━━━━━━━━━

Nama   : ${form.nama.trim()}
Email  : ${form.email.trim()}

PESAN:
${form.pesan.trim()}

━━━━━━━━━━━━━━━━━━━━━━━━━━━
Dikirim dari: MyTransportasi BMA ITS
━━━━━━━━━━━━━━━━━━━━━━━━━━━

Terima kasih.`;

      const waUrl = `https://wa.me/${ADMIN_WA}?text=${encodeURIComponent(
        message
      )}`;

      // Buka WhatsApp langsung dari interaksi pengguna.
      // Tidak mengklaim pesan terkirim sebelum pengguna
      // menekan tombol kirim di WhatsApp.
      const whatsappWindow = window.open(
        waUrl,
        "_blank",
        "noopener,noreferrer"
      );

      if (!whatsappWindow) {
        setError(
          "WhatsApp tidak dapat dibuka. Izinkan pop-up browser atau salin pesan dan hubungi admin secara langsung."
        );
        return;
      }

      setIsSuccess(true);

      setForm({
        nama: "",
        email: "",
        pesan: "",
      });
    },
    [form, validateForm]
  );

  // ----------------------------------------------------------
  // COPY ADMIN WHATSAPP
  // ----------------------------------------------------------

  const handleCopyWhatsApp = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(`+${ADMIN_WA}`);
      setIsSuccess(true);
      setError(null);
    } catch {
      setError("Nomor WhatsApp tidak dapat disalin secara otomatis.");
    }
  }, []);

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen bg-[#F5F7FB] px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
    >
      <div className="mx-auto max-w-7xl space-y-7">

        {/* ================================================== */}
        {/* PAGE HEADER */}
        {/* ================================================== */}

        <motion.div
          initial="hidden"
          animate="visible"
          variants={fadeUp}
          className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end"
        >
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#013C9E]">
              <span>Dashboard</span>
              <ChevronRight className="h-3 w-3 text-slate-300" />
              <span>Layanan</span>
              <ChevronRight className="h-3 w-3 text-slate-300" />
              <span>Kontak Admin</span>
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Kontak{" "}
              <span className="text-[#013C9E]">
                Administrator
              </span>
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-500">
              Hubungi tim administrasi BMA ITS untuk pertanyaan,
              informasi, maupun kendala terkait layanan peminjaman
              kendaraan.
            </p>
          </div>

          <div className="inline-flex w-fit items-center gap-2 rounded-xl border border-[#013C9E]/10 bg-white px-4 py-2.5 shadow-sm">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
            </span>

            <span className="text-xs font-semibold text-slate-600">
              Layanan Informasi Admin
            </span>
          </div>
        </motion.div>

        {/* ================================================== */}
        {/* MAIN CONTENT */}
        {/* ================================================== */}

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">

          {/* ================================================ */}
          {/* CONTACT FORM */}
          {/* ================================================ */}

          <motion.section
            initial="hidden"
            animate="visible"
            variants={staggerContainer}
            className="lg:col-span-2"
          >
            <motion.div
              variants={scaleIn}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow duration-300 hover:shadow-md"
            >
              {/* FORM HEADER */}

              <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#013C9E]/10">
                    <MessageCircle className="h-5 w-5 text-[#013C9E]" />
                  </div>

                  <div>
                    <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
                      Kirim Pesan ke Admin
                    </h2>

                    <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                      Lengkapi formulir untuk menghubungi tim administrasi.
                    </p>
                  </div>
                </div>
              </div>

              {/* FORM BODY */}

              <form
                onSubmit={handleSubmit}
                className="space-y-5 p-5 sm:p-7"
              >
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

                  <motion.div variants={fadeUp}>
                    <ContactInput
                      label="Nama Lengkap"
                      name="nama"
                      value={form.nama}
                      onChange={handleChange}
                      placeholder="Masukkan nama lengkap"
                      icon={<User className="h-4 w-4" />}
                    />
                  </motion.div>

                  <motion.div variants={fadeUp}>
                    <ContactInput
                      label="Alamat Email"
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      placeholder="contoh@email.com"
                      icon={<Mail className="h-4 w-4" />}
                      type="email"
                    />
                  </motion.div>
                </div>

                {/* MESSAGE */}

                <motion.div variants={fadeUp}>
                  <label
                    htmlFor="pesan"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Pesan <span className="text-red-500">*</span>
                  </label>

                  <textarea
                    id="pesan"
                    name="pesan"
                    value={form.pesan}
                    onChange={handleChange}
                    rows={6}
                    maxLength={2000}
                    required
                    placeholder="Tuliskan pertanyaan, informasi, atau kendala yang ingin Anda sampaikan kepada admin..."
                    className="min-h-[150px] w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition-all placeholder:text-slate-400 hover:border-slate-300 focus:border-[#013C9E] focus:ring-4 focus:ring-[#013C9E]/10"
                  />

                  <div className="mt-2 flex items-center justify-between">
                    <p className="text-[11px] text-slate-400">
                      Jelaskan kebutuhan Anda dengan lengkap.
                    </p>

                    <span className="text-xs font-medium text-slate-400">
                      {form.pesan.length}/2000
                    </span>
                  </div>
                </motion.div>

                {/* ERROR */}

                <AnimatePresence>
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />

                      <span>{error}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* SUCCESS */}

                <AnimatePresence>
                  {isSuccess && (
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />

                      <span>
                        WhatsApp telah dibuka. Silakan periksa kembali
                        pesan dan tekan tombol kirim di WhatsApp.
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* SUBMIT BUTTON */}

                <motion.div variants={fadeUp}>
                  <button
                    type="submit"
                    className="group flex w-full items-center justify-center gap-2 rounded-xl bg-[#013C9E] px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#013C9E]/15 transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#002B70] hover:shadow-xl active:translate-y-0"
                  >
                    <Send className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />

                    Kirim & Hubungi via WhatsApp

                    <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </button>
                </motion.div>
              </form>

              {/* FORM FOOTER */}

              <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-3 sm:px-7">
                <p className="flex items-center justify-center gap-2 text-center text-[11px] text-slate-400">
                  <MessageCircle className="h-3.5 w-3.5 text-emerald-500" />
                  Anda akan diarahkan ke WhatsApp Admin untuk mengirim pesan.
                </p>
              </div>
            </motion.div>
          </motion.section>

          {/* ================================================ */}
          {/* CONTACT INFORMATION */}
          {/* ================================================ */}

          <motion.aside
            initial="hidden"
            animate="visible"
            variants={staggerContainer}
            className="space-y-5"
          >
            {/* CONTACT CARD */}

            <motion.div
              variants={scaleIn}
              className="overflow-hidden rounded-2xl bg-[#013C9E] p-5 text-white shadow-lg shadow-[#013C9E]/15 sm:p-6"
            >
              <div className="mb-5">
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-white/10">
                  <Building2 className="h-5 w-5 text-[#FFBD07]" />
                </div>

                <h3 className="text-lg font-extrabold">
                  Informasi Kontak
                </h3>

                <p className="mt-1 text-xs leading-relaxed text-blue-200">
                  Hubungi Biro Manajemen Aset ITS melalui informasi berikut.
                </p>
              </div>

              <div className="space-y-2">
                {CONTACT_INFO.map((item, index) => (
                  <ContactItem
                    key={item.label}
                    item={item}
                    index={index}
                  />
                ))}
              </div>

              <div className="mt-5 border-t border-white/15 pt-4">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-blue-200">
                  WhatsApp Admin
                </p>

                <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/10 p-3">
                  <div className="flex items-center gap-2">
                    <MessageCircle className="h-4 w-4 text-[#FFBD07]" />

                    <span className="text-sm font-bold">
                      +{ADMIN_WA}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyWhatsApp}
                    aria-label="Salin nomor WhatsApp Admin"
                    className="rounded-lg p-2 text-white transition-colors hover:bg-white/15"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </motion.div>

            {/* ORGANIZATION CARD */}

            <motion.div
              variants={scaleIn}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#013C9E]/10">
                  <Building2 className="h-5 w-5 text-[#013C9E]" />
                </div>

                <div className="min-w-0">
                  <h4 className="text-sm font-extrabold text-slate-900">
                    Biro Manajemen Aset
                  </h4>

                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    Institut Teknologi Sepuluh Nopember
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
                <Globe className="h-4 w-4 shrink-0 text-[#013C9E]" />

                <span className="break-all">
                  my-transportasi-bmaits.vercel.app
                </span>
              </div>
            </motion.div>

            {/* OPERATIONAL HOURS */}

            <motion.div
              variants={scaleIn}
              className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-5 shadow-sm sm:p-6"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100">
                  <Clock className="h-5 w-5 text-amber-600" />
                </div>

                <div>
                  <h4 className="text-sm font-extrabold text-slate-900">
                    Jam Operasional
                  </h4>

                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    Senin - Jumat
                  </p>

                  <p className="mt-1 text-sm font-bold text-amber-700">
                    08:00 - 16:00 WIB
                  </p>
                </div>
              </div>
            </motion.div>

            {/* HELP CARD */}

            <motion.div
              variants={scaleIn}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50">
                  <Sparkles className="h-5 w-5 text-emerald-600" />
                </div>

                <div>
                  <h4 className="text-sm font-extrabold text-slate-900">
                    Butuh Bantuan?
                  </h4>

                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    Sampaikan pertanyaan atau kendala melalui formulir.
                    Tim administrasi akan membantu sesuai jam operasional.
                  </p>
                </div>
              </div>
            </motion.div>
          </motion.aside>
        </div>

        {/* ================================================== */}
        {/* FOOTER */}
        {/* ================================================== */}

        <motion.footer
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="border-t border-slate-200 pt-6 text-center"
        >
          <p className="text-xs font-medium text-slate-400">
            © {new Date().getFullYear()} MyTransportasi BMA ITS
          </p>

          <p className="mt-1 text-[11px] text-slate-400">
            Sistem Peminjaman Kendaraan Dinas
            <span className="mx-1.5">•</span>
            Institut Teknologi Sepuluh Nopember Surabaya
          </p>
        </motion.footer>
      </div>
    </motion.div>
  );
}
