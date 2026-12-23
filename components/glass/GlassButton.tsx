"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type GlassButtonVariant = "primary" | "glass" | "subtle" | "icon";

export function getGlassButtonClasses(
  variant: GlassButtonVariant = "glass",
  className?: string
) {
  return cn(
    "tv-focus relative inline-flex cursor-pointer items-center justify-center gap-2 font-medium whitespace-nowrap select-none transition-all duration-200 hover:scale-[1.035] active:scale-[0.96] focus-visible:scale-105 focus-visible:ring-2 focus-visible:ring-white disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:scale-100",
    variant === "primary" &&
      "rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#06070a] shadow-[0_12px_32px_rgba(255,255,255,0.2),0_4px_12px_rgba(0,0,0,0.4)] hover:bg-white/92",
    variant === "glass" &&
      "glass-pill-control rounded-full px-5 py-3 text-sm text-white",
    variant === "subtle" &&
      "rounded-full border border-white/12 bg-white/[0.06] px-4 py-2 text-xs text-white/85 hover:bg-white/[0.12] hover:text-white",
    variant === "icon" &&
      "glass-pill-control h-10 w-10 rounded-full p-0 text-white/90 hover:text-white",
    className
  );
}

interface GlassButtonProps {
  children: ReactNode;
  variant?: GlassButtonVariant;
  className?: string;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  ariaLabel?: string;
  title?: string;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
}

export function GlassButton({
  children,
  variant = "glass",
  className,
  onClick,
  ariaLabel,
  title,
  type = "button",
  disabled = false,
}: GlassButtonProps) {
  return (
    <motion.button
      type={type}
      disabled={disabled}
      onClick={onClick}
      aria-label={ariaLabel}
      title={title}
      whileHover={disabled ? undefined : { scale: 1.035 }}
      whileTap={disabled ? undefined : { scale: 0.96 }}
      transition={{ type: "spring", stiffness: 420, damping: 28 }}
      className={getGlassButtonClasses(variant, className)}
    >
      {children}
    </motion.button>
  );
}
