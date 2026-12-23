"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface MediaRowProps {
  id?: string;
  title: string;
  subtitle?: string;
  badge?: string;
  children: ReactNode;
  className?: string;
}

export function MediaRow({
  id,
  title,
  subtitle,
  badge,
  children,
  className,
}: MediaRowProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;

    const update = () => {
      setCanScrollLeft(el.scrollLeft > 8);
      setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
    };

    const frame = window.requestAnimationFrame(update);
    el.addEventListener("scroll", update, { passive: true });
    const observer =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
    observer?.observe(el);

    return () => {
      window.cancelAnimationFrame(frame);
      el.removeEventListener("scroll", update);
      observer?.disconnect();
    };
  }, [children]);

  const scroll = (direction: "left" | "right") => {
    const el = scrollerRef.current;
    if (!el) return;
    const distance = Math.max(320, el.clientWidth * 0.78);
    el.scrollBy({
      left: direction === "right" ? distance : -distance,
      behavior: "smooth",
    });
  };

  return (
    <section id={id} className={cn("group/row relative scroll-mt-28 py-5 sm:py-6", className)}>
      <div className="mx-auto mb-3.5 flex max-w-[1440px] items-end justify-between gap-3 px-6 sm:px-10 lg:px-14">
        <div className="flex min-w-0 flex-wrap items-baseline gap-2.5">
          <h2 className="text-lg font-semibold tracking-[-0.02em] text-white sm:text-xl">
            {title}
          </h2>
          {badge && (
            <span className="rounded-full border border-white/15 bg-white/[0.06] px-2 py-0.5 text-[10px] font-medium tracking-wider text-white/65 uppercase">
              {badge}
            </span>
          )}
          {subtitle && (
            <p className="text-xs text-white/50 sm:text-[13px]">{subtitle}</p>
          )}
        </div>

        {/* Always-Visible Compact Frosted-Glass Slider Buttons in Every Section Header */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => scroll("left")}
            disabled={!canScrollLeft}
            aria-label={`Slide ${title} left`}
            className={cn(
              "tv-focus glass-pill-control flex h-8 w-8 items-center justify-center rounded-full text-white transition-all duration-200",
              canScrollLeft
                ? "cursor-pointer opacity-90 hover:scale-105 hover:opacity-100"
                : "cursor-default opacity-30"
            )}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scroll("right")}
            disabled={!canScrollRight}
            aria-label={`Slide ${title} right`}
            className={cn(
              "tv-focus glass-pill-control flex h-8 w-8 items-center justify-center rounded-full text-white transition-all duration-200",
              canScrollRight
                ? "cursor-pointer opacity-90 hover:scale-105 hover:opacity-100"
                : "cursor-default opacity-30"
            )}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="relative">
        {/* Floating Side Glass Arrow Control (Left) */}
        <button
          type="button"
          onClick={() => scroll("left")}
          disabled={!canScrollLeft}
          aria-label={`Scroll ${title} left`}
          className={cn(
            "tv-focus glass-pill-control absolute left-3 top-1/2 z-30 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-white transition-all duration-200 md:flex lg:left-5",
            canScrollLeft
              ? "cursor-pointer opacity-75 hover:scale-105 hover:opacity-100"
              : "pointer-events-none opacity-0"
          )}
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        {/* Horizontal Snap Scroller */}
        <div
          ref={scrollerRef}
          className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-4 pt-2 sm:gap-5 sm:px-10 lg:px-14"
        >
          {children}
        </div>

        {/* Floating Side Glass Arrow Control (Right) */}
        <button
          type="button"
          onClick={() => scroll("right")}
          disabled={!canScrollRight}
          aria-label={`Scroll ${title} right`}
          className={cn(
            "tv-focus glass-pill-control absolute right-3 top-1/2 z-30 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-white transition-all duration-200 md:flex lg:right-5",
            canScrollRight
              ? "cursor-pointer opacity-75 hover:scale-105 hover:opacity-100"
              : "pointer-events-none opacity-0"
          )}
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </section>
  );
}
