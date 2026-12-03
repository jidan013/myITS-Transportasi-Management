"use client";

import { cn } from "@/lib/utils";
import { IconMenu2, IconX } from "@tabler/icons-react";
import {
  motion,
  AnimatePresence,
  useScroll,
  useMotionValueEvent,
} from "motion/react";
import Link from "next/link";
import React, { useRef, useState } from "react";

interface NavbarProps {
  children: React.ReactNode;
  className?: string;
}

interface NavBodyProps {
  children: React.ReactNode;
  className?: string;
  visible?: boolean;
}

interface MobileNavProps {
  children: React.ReactNode;
  className?: string;
  visible?: boolean;
}

interface MobileNavHeaderProps {
  children: React.ReactNode;
  className?: string;
}

interface MobileNavMenuProps {
  children: React.ReactNode;
  className?: string;
  isOpen: boolean;
  onClose: () => void;
}

interface NavItemsProps {
  items: Array<{ name: string; link: string }>;
  className?: string;
}

export const Navbar = ({ children, className }: NavbarProps): React.ReactElement => {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll();
  const [visible, setVisible] = useState<boolean>(false);

  useMotionValueEvent(scrollY, "change", (latest: number) => {
    setVisible(latest > 20);
  });

  return (
    <motion.div
      ref={ref}
      className={cn("fixed inset-x-0 top-0 z-50 w-full", className)}
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.5, ease: "easeInOut" }}
    >
      {React.Children.map(children, (child) =>
        React.isValidElement(child)
          ? React.cloneElement(child as React.ReactElement<{ visible?: boolean }>, { visible })
          : child
      )}
    </motion.div>
  );
};

export const NavBody = ({ children, className, visible }: NavBodyProps): React.ReactElement => {
  return (
    <motion.div
      animate={{
        backdropFilter: visible ? "blur(12px)" : "none",
        backgroundColor: visible ? "rgba(10, 25, 49, 0.95)" : "rgba(10, 25, 49, 1)",
        boxShadow: visible
          ? "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.05)"
          : "none",
      }}
      transition={{
        duration: 0.2,
        ease: "easeInOut",
      }}
      className={cn(
        "relative z-[60] w-full flex flex-row items-center justify-between bg-[#0A1931] px-4 sm:px-6 py-3 hidden lg:flex border-b border-white/10",
        className
      )}
    >
      {children}
    </motion.div>
  );
};

export const MobileNav = ({ children, className, visible }: MobileNavProps): React.ReactElement => {
  return (
    <motion.div
      animate={{
        backdropFilter: visible ? "blur(12px)" : "none",
        backgroundColor: visible ? "rgba(10, 25, 49, 0.95)" : "rgba(10, 25, 49, 1)",
        boxShadow: visible
          ? "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.05)"
          : "none",
      }}
      transition={{
        duration: 0.2,
        ease: "easeInOut",
      }}
      className={cn(
        "relative z-50 w-full flex flex-col bg-[#0A1931] border-b border-white/10 lg:hidden",
        className
      )}
    >
      {children}
    </motion.div>
  );
};

export const MobileNavHeader = ({
  children,
  className,
}: MobileNavHeaderProps): React.ReactElement => {
  return (
    <div
      className={cn(
        "flex w-full flex-row items-center justify-between px-4 sm:px-6 py-3",
        className
      )}
    >
      {children}
    </div>
  );
};

export const MobileNavMenu = ({
  children,
  className,
  isOpen,
  onClose,
}: MobileNavMenuProps): React.ReactElement => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className={cn(
            "absolute inset-x-0 top-full z-50 flex w-full flex-col items-start justify-start gap-2 bg-[#0A1931] px-4 py-6 shadow-xl border-t border-white/10",
            className
          )}
          onClick={(e) => {
            // Prevent closing when clicking inside the menu
            e.stopPropagation();
          }}
        >
          <div onClick={onClose} className="w-full">
            {children}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export const MobileNavToggle = ({
  isOpen,
  onClick,
}: {
  isOpen: boolean;
  onClick: () => void;
}): React.ReactElement => {
  return (
    <button
      onClick={onClick}
      className="flex items-center justify-center w-8 h-8 rounded-lg hover:bg-white/10 transition-colors"
      aria-label={isOpen ? "Close menu" : "Open menu"}
    >
      {isOpen ? (
        <IconX className="w-5 h-5 text-white" />
      ) : (
        <IconMenu2 className="w-5 h-5 text-white" />
      )}
    </button>
  );
};

export const NavbarLogo = (): React.ReactElement => {
  return (
    <div className="relative z-20 flex items-center transition-opacity hover:opacity-90">
      <Link
        href="/"
        className="text-white text-xl sm:text-2xl font-bold tracking-wider"
      >
        MyITS Transportasi
      </Link>
    </div>
  );
};

export const NavItems = ({ items, className }: NavItemsProps): React.ReactElement => {
  return (
    <div className={cn("flex items-center gap-6", className)}>
      {items.map((item, idx) => (
        <Link
          key={idx}
          href={item.link}
          className="text-white/80 hover:text-white text-sm font-medium transition-colors duration-200 hover:translate-y-[-2px]"
        >
          {item.name}
        </Link>
      ))}
    </div>
  );
};

export const NavbarButton = ({
  href,
  as: Tag = "a",
  children,
  className,
  variant = "primary",
  onClick,
  ...props
}: {
  href?: string;
  as?: React.ElementType;
  children: React.ReactNode;
  className?: string;
  variant?: "primary" | "secondary" | "dark" | "gradient";
  onClick?: () => void;
} & (React.ComponentPropsWithoutRef<"a"> | React.ComponentPropsWithoutRef<"button">)): React.ReactElement => {
  const baseStyles =
    "px-4 py-2 rounded-md text-sm font-bold relative cursor-pointer hover:-translate-y-0.5 transition duration-200 inline-block text-center";

  const variantStyles = {
    primary:
      "bg-[#C9A84C] text-[#0A1931] shadow-md hover:bg-[#d4b05a] hover:shadow-lg",
    secondary: "bg-transparent text-white/80 hover:text-white shadow-none hover:bg-white/10",
    dark: "bg-black text-white shadow-md hover:bg-gray-800",
    gradient:
      "bg-gradient-to-r from-[#C9A84C] to-[#d4b05a] text-[#0A1931] shadow-md hover:shadow-lg",
  };

  const Component = Tag as React.ElementType;

  return (
    <Component
      href={href || undefined}
      onClick={onClick}
      className={cn(baseStyles, variantStyles[variant], className)}
      {...props}
    >
      {children}
    </Component>
  );
};