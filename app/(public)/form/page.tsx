"use client";

import { motion } from "framer-motion";
import BorrowForm from "@/app/(public)/form/components/BorrowForm";

export default function PeminjamanPage() {
  return (
    <div className="min-h-screen w-full min-w-0 bg-gradient-to-br from-[#F7F9FC] via-white to-[#EDF1F5] px-4 pb-12 pt-4 sm:px-6 lg:pt-8">
      {/* Header Section */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="mb-5 text-center sm:mb-6"
      >
        {/* Badge */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.4, type: "spring", stiffness: 300 }}
          className="mb-4 inline-flex max-w-full items-center gap-2 rounded-full border border-[#003F88]/10 bg-[#003F88]/10 px-3 py-2 text-[#003F88] sm:px-4"
        >
          <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#003F88]" />
          <span className="text-[10px] font-bold uppercase tracking-wider sm:text-xs sm:tracking-[0.15em]">
            Biro Manajemen Aset · ITS Surabaya
          </span>
        </motion.div>

        {/* Title */}
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-900 mb-3 tracking-tight">
          <span className="text-[#003F88]">Form</span> Peminjaman Kendaraan
        </h1>

        {/* Description */}
        <p className="text-gray-500 max-w-2xl mx-auto text-sm md:text-base leading-relaxed">
          Ajukan peminjaman kendaraan dinas dengan mudah dan cepat.
          Isi formulir di bawah ini untuk memulai proses peminjaman.
        </p>
      </motion.div>

      {/* Decorative Line */}
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: "100%" }}
        transition={{ duration: 0.8, delay: 0.2 }}
        className="h-px bg-gradient-to-r from-transparent via-[#003F88]/30 to-transparent mb-5 sm:mb-6"
      />

      {/* SidebarLayouts sudah mengatur ruang sidebar. Padding halaman cukup di pembungkus terluar. */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.3 }}
      >
        <BorrowForm />
      </motion.div>
    </div>
  );
}
