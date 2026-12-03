"use client";
import { cn } from "@/lib/utils";
import { IconMenu2, IconX } from "@tabler/icons-react";
import {
  motion,
  AnimatePresence,
  useScroll,
  useMotionValueEvent,
} from "motion/react";
import Image from "next/image";
import Link from "next/link";
import React, { useRef, useState } from "react";

interface NavbarProps   { children: React.ReactNode; className?: string }
interface NavBodyProps  { children: React.ReactNode; className?: string; visible?: boolean }
interface NavItemsProps { items: { name: string; link: string }[]; className?: string; onItemClick?: () => void }
interface MobileNavProps       { children: React.ReactNode; className?: string; visible?: boolean }
interface MobileNavHeaderProps { children: React.ReactNode; className?: string }
interface MobileNavMenuProps   { children: React.ReactNode; className?: string; isOpen: boolean; onClose: () => void }

// ─── Navbar Root ──────────────────────────────────────────────────────────────
export const Navbar = ({ children, className }: NavbarProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll();
  const [visible, setVisible] = useState(false);
  useMotionValueEvent(scrollY, "change", (v) => setVisible(v > 20));

  return (
    <motion.div ref={ref} className={cn("fixed inset-x-0 top-0 z-50 w-full", className)}>
      {React.Children.map(children, (child) =>
        React.isValidElement(child)
          ? React.cloneElement(child as React.ReactElement<{ visible?: boolean }>, { visible })
          : child
      )}
    </motion.div>
  );
};

// ─── NavBody ──────────────────────────────────────────────────────────────────
export const NavBody = ({ children, className, visible }: NavBodyProps) => {
  return (
    <motion.div
      animate={{
        backdropFilter: visible ? "blur(20px)" : "blur(0px)",
        backgroundColor: visible ? "rgba(10, 25, 49, 0.97)" : "rgba(10, 25, 49, 1)",
        borderBottomColor: "rgba(255,255,255,0.07)",
        boxShadow: visible ? "0 4px 32px rgba(0,0,0,0.5)" : "0 1px 0 rgba(255,255,255,0.05)",
      }}
      transition={{ duration: 0.25, ease: "easeInOut" }}
      className={cn(
        "relative z-[60] w-full hidden lg:flex flex-row items-center justify-between border-b px-0 py-0 h-[64px]",
        className
      )}
    >
      {children}
    </motion.div>
  );
};

// ─── NavItems ─────────────────────────────────────────────────────────────────
export const NavItems = ({ items, className, onItemClick }: NavItemsProps) => {
  const [hovered, setHovered] = useState<number | null>(null);
  return (
    <motion.div
      onMouseLeave={() => setHovered(null)}
      className={cn("absolute inset-0 hidden flex-1 flex-row items-center justify-center space-x-2 text-sm font-medium lg:flex", className)}
    >
      {items.map((item, idx) => (
        <a
          key={idx}
          href={item.link}
          onMouseEnter={() => setHovered(idx)}
          onClick={onItemClick}
          className="relative px-4 py-2 text-white/70 hover:text-white"
        >
          {hovered === idx && (
            <motion.div layoutId="hovered" className="absolute inset-0 rounded-full bg-white/10" />
          )}
          <span className="relative z-20">{item.name}</span>
        </a>
      ))}
    </motion.div>
  );
};

// ─── MobileNav ────────────────────────────────────────────────────────────────
export const MobileNav = ({ children, className, visible }: MobileNavProps) => {
  return (
    <motion.div
      animate={{
        backdropFilter: visible ? "blur(20px)" : "blur(0px)",
        backgroundColor: visible ? "rgba(10, 25, 49, 0.98)" : "rgba(10, 25, 49, 1)",
        borderBottomColor: "rgba(255,255,255,0.07)",
        boxShadow: visible ? "0 4px 32px rgba(0,0,0,0.5)" : "0 1px 0 rgba(255,255,255,0.05)",
      }}
      transition={{ duration: 0.25, ease: "easeInOut" }}
      className={cn("relative z-50 w-full flex flex-col border-b lg:hidden", className)}
    >
      {children}
    </motion.div>
  );
};

export const MobileNavHeader = ({ children, className }: MobileNavHeaderProps) => (
  <div className={cn("flex w-full flex-row items-center justify-between px-5 py-3", className)}>
    {children}
  </div>
);

export const MobileNavMenu = ({ children, className, isOpen, onClose }: MobileNavMenuProps) => (
  <AnimatePresence>
    {isOpen && (
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        className={cn(
          "absolute inset-x-0 top-full z-50 flex w-full flex-col bg-[#0d1117]/98 backdrop-blur-xl border-b border-white/5 shadow-2xl",
          className
        )}
      >
        {children}
      </motion.div>
    )}
  </AnimatePresence>
);

export const MobileNavToggle = ({ isOpen, onClick }: { isOpen: boolean; onClick: () => void }) => (
  <button
    onClick={onClick}
    className="flex items-center justify-center w-9 h-9 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors"
    aria-label={isOpen ? "Tutup menu" : "Buka menu"}
  >
    {isOpen ? <IconX className="w-5 h-5" /> : <IconMenu2 className="w-5 h-5" />}
  </button>
);

// ─── NavbarLogo ───────────────────────────────────────────────────────────────
export const NavbarLogo = () => (
  <Link href="/" className="relative z-20 flex items-center transition-opacity hover:opacity-85">
    <div className="relative h-[48px] w-[220px] md:w-[260px]">
      <Image
        src="/Logo.png"
        alt="MyITS Transportasi"
        fill
        sizes="(max-width: 768px) 220px, 260px"
        className="object-contain object-left"
        priority
      />
    </div>
  </Link>
);

// ─── NavbarButton ─────────────────────────────────────────────────────────────
export const NavbarButton = ({
  href,
  as: Tag = "a",
  children,
  className,
  variant = "primary",
  ...props
}: {
  href?: string;
  as?: React.ElementType;
  children: React.ReactNode;
  className?: string;
  variant?: "primary" | "secondary" | "dark" | "gradient" | "gold";
} & (React.ComponentPropsWithoutRef<"a"> | React.ComponentPropsWithoutRef<"button">)) => {
  const base = "px-4 py-2 rounded-lg text-sm font-bold cursor-pointer hover:-translate-y-0.5 transition duration-200 inline-block text-center";
  const variants = {
    primary:  "bg-white text-[#0A1931] shadow-md",
    secondary:"bg-transparent text-white/70 hover:text-white",
    dark:     "bg-[#1a1f2e] text-white border border-white/10",
    gradient: "bg-gradient-to-b from-blue-500 to-blue-700 text-white",
    gold:     "bg-[#C9A84C] text-[#0A1931] hover:bg-[#d4b05a] shadow-md shadow-yellow-900/20",
  };
  return (
    <Tag href={href} className={cn(base, variants[variant], className)} {...props}>
      {children}
    </Tag>
  );
};