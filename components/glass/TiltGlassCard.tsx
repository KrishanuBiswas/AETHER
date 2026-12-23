"use client";

import { useRef, useState } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import type { ReactNode } from "react";
import { cn, hexToRgba } from "@/lib/utils";

interface TiltGlassCardProps {
  children: ReactNode;
  accentColor?: string;
  className?: string;
  maxTilt?: number;
  onClick?: () => void;
  onHoverStart?: () => void;
  onHoverEnd?: () => void;
}

/**
 * Apple TV+ 3D parallax card with compositor-friendly spring tilt,
 * translucent specular border, and mouse-tracked glossy sheen reflection.
 */
export function TiltGlassCard({
  children,
  accentColor = "#38bdf8",
  className,
  maxTilt = 8,
  onClick,
  onHoverStart,
  onHoverEnd,
}: TiltGlassCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const [hovered, setHovered] = useState(false);

  const rotateXRaw = useMotionValue(0);
  const rotateYRaw = useMotionValue(0);
  const sheenX = useMotionValue(50);
  const sheenY = useMotionValue(50);

  const rotateX = useSpring(rotateXRaw, { stiffness: 240, damping: 24, mass: 0.5 });
  const rotateY = useSpring(rotateYRaw, { stiffness: 240, damping: 24, mass: 0.5 });

  const sheenBackground = useMotionTemplate`radial-gradient(320px circle at ${sheenX}% ${sheenY}%, rgba(255,255,255,0.22), transparent 62%)`;

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;

    rotateYRaw.set((px - 0.5) * maxTilt * 2);
    rotateXRaw.set((0.5 - py) * maxTilt * 2);
    sheenX.set(px * 100);
    sheenY.set(py * 100);
  };

  const handleEnter = () => {
    setHovered(true);
    onHoverStart?.();
  };

  const handleLeave = () => {
    setHovered(false);
    rotateXRaw.set(0);
    rotateYRaw.set(0);
    sheenX.set(50);
    sheenY.set(50);
    onHoverEnd?.();
  };

  return (
    <motion.div
      ref={ref}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      onMouseMove={handleMouseMove}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      whileHover={reducedMotion ? undefined : { scale: 1.045, y: -6 }}
      whileTap={reducedMotion ? undefined : { scale: 0.985 }}
      transition={{ type: "spring", stiffness: 360, damping: 28 }}
      style={{
        perspective: 960,
        rotateX: reducedMotion ? 0 : rotateX,
        rotateY: reducedMotion ? 0 : rotateY,
        transformStyle: "preserve-3d",
        willChange: hovered ? "transform" : undefined,
      }}
      className={cn(
        "tv-focus group relative cursor-pointer overflow-hidden rounded-2xl border border-white/15 bg-[#0f121a] shadow-[0_12px_32px_rgba(0,0,0,0.46),inset_0_1px_0_rgba(255,255,255,0.22)] transition-[border-color] duration-250 focus-visible:scale-105 focus-visible:ring-2 focus-visible:ring-white focus-visible:border-white",
        hovered && "border-white/35",
        className
      )}
    >
      {/* Ambient hover rim glow rendered via opacity only */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          boxShadow: `0 18px 46px ${hexToRgba(accentColor, 0.34)}, inset 0 1px 0 rgba(255,255,255,0.45)`,
        }}
      />

      {children}

      {/* Glossy Apple TV+ specular sheen */}
      {!reducedMotion && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 rounded-2xl opacity-0 transition-opacity duration-250 group-hover:opacity-100"
          style={{ background: sheenBackground }}
        />
      )}
    </motion.div>
  );
}
