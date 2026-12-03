"use client";

import {
  Navbar,
  NavBody,
  NavItems,
  MobileNav,
  NavbarLogo,
  NavbarButton,
  MobileNavHeader,
  MobileNavToggle,
  MobileNavMenu,
} from "./resizable-navbar";
import { useState } from "react";

export default function NavbarDemo() {
  const navItems = [
    {
      name: "Beranda",
      link: "/",
    },
    {
      name: "Kendaraan",
      link: "/kendaraan",
    },
    {
      name: "Peminjaman",
      link: "/peminjaman",
    },
    {
      name: "Laporan",
      link: "/laporan",
    },
    {
      name: "SOP",
      link: "/sop",
    },
  ];

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleLogin = () => {
    console.log("Login clicked");
    // Add your login logic here
  };

  const handleBookCall = () => {
    console.log("Book a call clicked");
    // Add your booking logic here
  };

  return (
    <div className="relative w-full">
      <Navbar>
        {/* Desktop Navigation */}
        <NavBody>
          <NavbarLogo />
          <NavItems items={navItems} />
          <div className="flex items-center gap-4">
            <NavbarButton variant="secondary" onClick={handleLogin}>
              Login
            </NavbarButton>
            <NavbarButton variant="primary" onClick={handleBookCall}>
              Hubungi Kami
            </NavbarButton>
          </div>
        </NavBody>

        {/* Mobile Navigation */}
        <MobileNav>
          <MobileNavHeader>
            <NavbarLogo />
            <MobileNavToggle
              isOpen={isMobileMenuOpen}
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            />
          </MobileNavHeader>

          <MobileNavMenu
            isOpen={isMobileMenuOpen}
            onClose={() => setIsMobileMenuOpen(false)}
          >
            {navItems.map((item, idx) => (
              <a
                key={`mobile-link-${idx}`}
                href={item.link}
                onClick={() => setIsMobileMenuOpen(false)}
                className="relative text-white/80 hover:text-white py-2 text-base font-medium transition-colors w-full hover:translate-x-1 duration-200"
              >
                <span className="block">{item.name}</span>
              </a>
            ))}
            <div className="flex w-full flex-col gap-3 mt-4 pt-4 border-t border-white/10">
              <NavbarButton
                onClick={() => {
                  handleLogin();
                  setIsMobileMenuOpen(false);
                }}
                variant="secondary"
                className="w-full"
              >
                Login
              </NavbarButton>
              <NavbarButton
                onClick={() => {
                  handleBookCall();
                  setIsMobileMenuOpen(false);
                }}
                variant="primary"
                className="w-full"
              >
                Hubungi Kami
              </NavbarButton>
            </div>
          </MobileNavMenu>
        </MobileNav>
      </Navbar>
      
      {/* Content to show scrolling effect */}
      <div className="h-[2000px] pt-20">
        <div className="container mx-auto p-8">
          <h1 className="mb-4 text-center text-3xl font-bold text-gray-900 dark:text-white">
            Selamat Datang di MyITS Transportasi
          </h1>
          <p className="mb-10 text-center text-sm text-gray-500 dark:text-gray-400">
            Sistem manajemen kendaraan dan peminjaman untuk institusi ITS
          </p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            {[
              { id: 1, title: "Kendaraan Tersedia", width: "md:col-span-2", height: "h-60" },
              { id: 2, title: "Peminjaman Aktif", width: "md:col-span-2", height: "h-60" },
              { id: 3, title: "Riwayat Peminjaman", width: "md:col-span-4", height: "h-60" },
            ].map((box) => (
              <div
                key={box.id}
                className={`${box.width} ${box.height} bg-gray-100 dark:bg-gray-800 flex items-center justify-center rounded-lg p-4 shadow-sm`}
              >
                <h2 className="text-xl font-medium text-gray-700 dark:text-gray-200">{box.title}</h2>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}