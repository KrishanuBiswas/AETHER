"use client";

import { motion } from "motion/react";
import { hexToRgba } from "@/lib/utils";

interface AmbientGlowProps {
  accentColor: string;
  secondaryAccent?: string;
}

/**
 * Casts an ultra-soft ambient color bleed behind glass surfaces using
 * zero-blur radial gradients so GPU compositing stays jitter-free at 120fps.
 */
export function AmbientGlow({
  accentColor,
  secondaryAccent = "#6366f1",
}: AmbientGlowProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden transform-gpu"
    >
      <motion.div
        key={`primary-${accentColor}`}
        initial={{ opacity: 0.45 }}
        animate={{ opacity: 0.9 }}
        transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
        className="absolute -top-[18vh] -left-[16vw] h-[95vh] w-[82vw] will-change-[opacity]"
        style={{
          background: `radial-gradient(closest-side, ${hexToRgba(accentColor, 0.28)} 0%, ${hexToRgba(accentColor, 0.12)} 38%, ${hexToRgba(accentColor, 0.03)} 68%, transparent 100%)`,
        }}
      />
      <motion.div
        key={`secondary-${secondaryAccent}`}
        initial={{ opacity: 0.4 }}
        animate={{ opacity: 0.8 }}
        transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        className="absolute -top-[10vh] -right-[16vw] h-[85vh] w-[76vw] will-change-[opacity]"
        style={{
          background: `radial-gradient(closest-side, ${hexToRgba(secondaryAccent, 0.22)} 0%, ${hexToRgba(secondaryAccent, 0.09)} 42%, ${hexToRgba(secondaryAccent, 0.02)} 70%, transparent 100%)`,
        }}
      />
    </div>
  );
}
