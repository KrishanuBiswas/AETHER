"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface GlassPillProps {
  children: ReactNode;
  active?: boolean;
  onClick?: () => void;
  layoutId?: string;
  className?: string;
}

export function GlassPill({
  children,
  active = false,
  onClick,
  layoutId,
  className,
}: GlassPillProps) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={{ scale: 1.04 }}
      whileTap={{ scale: 0.96 }}
      transition={{ type: "spring", stiffness: 440, damping: 30 }}
      className={cn(
        "relative cursor-pointer rounded-full px-4 py-1.5 text-xs font-medium tracking-wide whitespace-nowrap transition-colors duration-200",
        active ? "text-[#06070a]" : "border border-white/14 bg-white/[0.06] text-white/80 hover:bg-white/[0.12] hover:text-white",
        className
      )}
    >
      {active && layoutId ? (
        <motion.span
          layoutId={layoutId}
          className="absolute inset-0 -z-10 rounded-full bg-white shadow-[0_6px_18px_rgba(255,255,255,0.22)]"
          transition={{ type: "spring", stiffness: 460, damping: 34 }}
        />
      ) : active ? (
        <span className="absolute inset-0 -z-10 rounded-full bg-white shadow-[0_6px_18px_rgba(255,255,255,0.22)]" />
      ) : null}
      <span className="relative z-10 inline-flex items-center gap-1.5">{children}</span>
    </motion.button>
  );
}
