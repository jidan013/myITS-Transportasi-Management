"use client";
import { motion, LazyMotion, domAnimation } from "framer-motion";
import {
  IconMail,
  IconMapPin,
  IconPhone,
  IconBrandFacebook,
  IconBrandInstagram,
  IconBrandLinkedin,
  IconBrandYoutube,
} from "@tabler/icons-react";

export default function Footer() {
  const socialLinks = [
    { icon: IconBrandFacebook,  href: "#", label: "Facebook"  },
    { icon: IconBrandInstagram, href: "#", label: "Instagram" },
    { icon: IconBrandLinkedin,  href: "#", label: "LinkedIn"  },
    { icon: IconBrandYoutube,   href: "#", label: "YouTube"   },
  ];

  const navLinks = ["Peminjaman Kendaraan", "Jadwal Maintenance", "Laporan Penggunaan", "Bantuan"];

  return (
    <LazyMotion features={domAnimation}>
      <footer className="bg-[#071526] text-white py-14 px-4 sm:px-6 relative overflow-hidden">
        {/* Dot grid — sama persis dengan HeroSection & CTASection */}
        <div className="absolute inset-0 opacity-[0.06] bg-[radial-gradient(#93c5fd_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none" />
        {/* Glow accent kiri bawah */}
        <div className="absolute -left-40 bottom-0 w-[400px] h-[400px] bg-blue-700/10 rounded-full blur-[100px] pointer-events-none" />

        <div className="max-w-7xl mx-auto relative z-10">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10">

            {/* Logo & deskripsi */}
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-900/40">
                  <span className="text-sm font-extrabold text-white tracking-tight">ITS</span>
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-white tracking-tight">myITS Transportasi</h3>
                  <p className="text-[10px] text-blue-400 uppercase tracking-widest">Biro Manajemen Aset</p>
                </div>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Sistem peminjaman kendaraan dinas ITS dengan teknologi modern
                untuk efisiensi maksimal.
              </p>
            </div>

            {/* Layanan */}
            <div>
              <h4 className="text-[10px] font-bold tracking-[0.2em] text-blue-400 uppercase mb-4">
                Layanan
              </h4>
              <ul className="space-y-2.5">
                {navLinks.map((item) => (
                  <li key={item}>
                    <a
                      href="#"
                      className="text-xs text-slate-400 hover:text-white transition-colors focus:outline-none focus:text-white"
                    >
                      {item}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Kontak */}
            <div>
              <h4 className="text-[10px] font-bold tracking-[0.2em] text-blue-400 uppercase mb-4">
                Kontak
              </h4>
              <ul className="space-y-3">
                <li className="flex items-start gap-2.5">
                  <IconMapPin className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" aria-hidden="true" />
                  <span className="text-xs text-slate-400 leading-relaxed">
                    Kampus ITS Sukolilo, Surabaya 60111
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <IconPhone className="w-4 h-4 text-blue-500 flex-shrink-0" aria-hidden="true" />
                  <span className="text-xs text-slate-400">(031) 599-1234</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <IconMail className="w-4 h-4 text-blue-500 flex-shrink-0" aria-hidden="true" />
                  <span className="text-xs text-slate-400">transportasi@its.ac.id</span>
                </li>
              </ul>
            </div>

            {/* Media Sosial */}
            <div>
              <h4 className="text-[10px] font-bold tracking-[0.2em] text-blue-400 uppercase mb-4">
                Ikuti Kami
              </h4>
              <div className="flex gap-2.5">
                {socialLinks.map((social, i) => (
                  <motion.a
                    key={`social-${i}`}
                    href={social.href}
                    whileHover={{ scale: 1.12, rotate: 4 }}
                    className="w-9 h-9 bg-slate-800 border border-slate-700 rounded-xl flex items-center justify-center hover:bg-blue-600 hover:border-blue-600 transition-all focus:outline-none focus:ring-2 focus:ring-blue-500"
                    aria-label={`Ikuti kami di ${social.label}`}
                  >
                    <social.icon className="w-4 h-4 text-slate-300" aria-hidden="true" />
                  </motion.a>
                ))}
              </div>
            </div>
          </div>

          {/* Divider + copyright */}
          <div className="mt-12 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2 text-center">
            <p className="text-[11px] text-slate-500">
              © 2025{" "}
              <span className="text-blue-400 font-semibold">
                Institut Teknologi Sepuluh Nopember
              </span>
              . Hak Cipta Dilindungi.
            </p>
            <p className="text-[11px] text-slate-600">
              Sistem Peminjaman Kendaraan · Biro Manajemen Aset 
            </p>
          </div>
        </div>
      </footer>
    </LazyMotion>
  );
}