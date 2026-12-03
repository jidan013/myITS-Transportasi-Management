"use client";

import { motion } from "framer-motion";
import BorrowForm from "@/app/(public)/form/components/BorrowForm";

export default function PeminjamanPage() {
  return (
    <main className="w-full min-h-screen bg-gradient-to-br from-[#F7F9FC] via-white to-[#EDF1F5] py-12 px-4">
      <div className="container mx-auto max-w-4xl">
        {/* Header Section */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-8"
        >
          {/* Badge */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.4, type: "spring", stiffness: 300 }}
            className="inline-flex items-center gap-2 bg-[#003F88]/10 text-[#003F88] px-4 py-2 rounded-full mb-4 border border-[#003F88]/10"
          >
            <span className="w-2 h-2 bg-[#003F88] rounded-full animate-pulse" />
            <span className="text-xs font-bold tracking-[0.15em] uppercase">
              Biro Manajemen Aset · ITS Surabaya
            </span>
          </motion.div>

          {/* Title */}
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-3 tracking-tight">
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
          className="h-px bg-gradient-to-r from-transparent via-[#003F88]/30 to-transparent mb-8"
        />

        {/* Form Container */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
        >
          <BorrowForm />
        </motion.div>

        {/* Footer Info */}
        {/* <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8, duration: 0.5 }}
          className="text-center mt-8 pt-6 border-t border-gray-200/50"
        >
          <p className="text-xs text-gray-400">
            © 2026 MyTransportasi BMA ITS — Sistem Peminjaman Kendaraan Dinas
          </p>
          <p className="text-xs text-gray-400 mt-1">
            Institut Teknologi Sepuluh Nopember Surabaya
          </p>
          <div className="flex items-center justify-center gap-4 mt-3">
            <span className="text-[10px] text-gray-300">•</span>
            <span className="text-[10px] text-gray-300">Dilindungi oleh sistem keamanan</span>
            <span className="text-[10px] text-gray-300">•</span>
            <span className="text-[10px] text-gray-300">Data terenkripsi</span>
            <span className="text-[10px] text-gray-300">•</span>
          </div>
        </motion.div> */}
      </div>
    </main>
  );
}