"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Check, ChevronLeft, ChevronRight, Compass, Globe2, Layers, X } from "lucide-react";
import type { RegionCode, WatchProvider } from "@/types/media";
import { SUPPORTED_REGIONS } from "@/lib/providers";
import { ProviderLogo } from "@/components/ProviderLogo";
import { cn, hexToRgba } from "@/lib/utils";

interface StreamingHubsBarProps {
  region: RegionCode;
  onChangeRegion: (region: RegionCode) => void;
  providers: WatchProvider[];
  selectedProviderIds: number[];
  onToggleProvider: (providerId: number) => void;
  onClearProviders: () => void;
  loading?: boolean;
}

/**
 * Floating frosted-glass Streaming Hubs dock locked to the bottom of the viewport.
 */
export function StreamingHubsBar({
  region,
  onChangeRegion,
  providers,
  selectedProviderIds,
  onToggleProvider,
  onClearProviders,
  loading = false,
}: StreamingHubsBarProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;

    const update = () => {
      setCanScrollLeft(el.scrollLeft > 4);
      setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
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
  }, [providers.length]);

  const scrollHubs = (direction: "left" | "right") => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction === "right" ? 300 : -300,
      behavior: "smooth",
    });
  };

  const isAllActive = selectedProviderIds.length === 0;
  const browseQuery =
    selectedProviderIds.length > 0
      ? `/browse/?region=${region}&providers=${selectedProviderIds.join("|")}`
      : `/browse/?region=${region}`;

  return (
    <section
      aria-label="Streaming Hubs"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3 pb-3 pt-1 sm:px-6 sm:pb-4"
    >
      <div
        className="liquid-glass-dark pointer-events-auto mx-auto flex max-w-[1440px] items-center gap-2 rounded-3xl bg-[#080b12]/72 px-2.5 py-2 shadow-[0_18px_52px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(255,255,255,0.22)] sm:gap-3 sm:px-3.5"
        style={{
          WebkitBackdropFilter: "blur(28px) saturate(175%)",
          backdropFilter: "blur(28px) saturate(175%)",
        }}
      >
        {/* Left Slider Button */}
        <button
          type="button"
          onClick={() => scrollHubs("left")}
          disabled={!canScrollLeft}
          aria-label="Scroll streaming apps left"
          className={cn(
            "tv-focus glass-pill-control relative z-10 hidden h-8 w-8 shrink-0 items-center justify-center rounded-full text-white transition-all sm:inline-flex",
            canScrollLeft
              ? "cursor-pointer opacity-90 hover:scale-105 hover:opacity-100"
              : "cursor-default opacity-30"
          )}
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        {/* Scrollable OTT App Tiles */}
        <div
          ref={scrollerRef}
          className="no-scrollbar relative z-10 flex min-w-0 flex-1 snap-x snap-mandatory items-center gap-1.5 overflow-x-auto py-0.5 sm:gap-2"
        >
          {/* All Apps Tile */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            onClick={onClearProviders}
            aria-pressed={isAllActive}
            className={cn(
              "tv-focus relative flex shrink-0 snap-start cursor-pointer items-center gap-2 rounded-2xl border px-3 py-1.5 text-left transition-colors duration-200",
              isAllActive
                ? "border-white/55 bg-white text-[#06070a] shadow-[0_6px_20px_rgba(255,255,255,0.22)]"
                : "border-white/14 bg-white/[0.07] text-white/85 hover:border-white/28 hover:bg-white/[0.12]"
            )}
          >
            <span
              className={cn(
                "flex h-7 w-7 items-center justify-center rounded-lg",
                isAllActive
                  ? "bg-[#06070a] text-white"
                  : "border border-white/15 bg-white/[0.08] text-white"
              )}
            >
              <Layers className="h-3.5 w-3.5" />
            </span>
            <span className="pr-0.5 text-xs font-semibold whitespace-nowrap">All Apps</span>
          </motion.button>

          {/* Individual OTT Provider Tiles */}
          {providers.slice(0, 12).map((provider) => {
            const active = selectedProviderIds.includes(provider.providerId);
            return (
              <motion.button
                key={provider.providerId}
                type="button"
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => onToggleProvider(provider.providerId)}
                aria-pressed={active}
                title={active ? `Remove ${provider.displayName} filter` : `Filter by ${provider.displayName}`}
                className={cn(
                  "tv-focus relative flex shrink-0 snap-start cursor-pointer items-center gap-2 rounded-2xl border px-2.5 py-1.5 text-left transition-all duration-200",
                  active
                    ? "bg-white/[0.18] text-white"
                    : "border-white/12 bg-white/[0.06] text-white/85 hover:border-white/28 hover:bg-white/[0.12]"
                )}
                style={
                  active
                    ? {
                        borderColor: hexToRgba(provider.accentColor, 0.85),
                        boxShadow: `0 6px 22px ${hexToRgba(provider.accentColor, 0.36)}, inset 0 1px 0 rgba(255,255,255,0.3)`,
                      }
                    : undefined
                }
              >
                <ProviderLogo provider={provider} size="sm" />
                <span className="hidden pr-0.5 text-xs font-semibold whitespace-nowrap text-white sm:inline">
                  {provider.displayName}
                </span>
                {active && (
                  <span
                    className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-white"
                    style={{ backgroundColor: provider.accentColor }}
                  >
                    <Check className="h-2.5 w-2.5 stroke-[3]" />
                  </span>
                )}
              </motion.button>
            );
          })}
        </div>

        {/* Right Slider Button */}
        <button
          type="button"
          onClick={() => scrollHubs("right")}
          disabled={!canScrollRight}
          aria-label="Scroll streaming apps right"
          className={cn(
            "tv-focus glass-pill-control relative z-10 hidden h-8 w-8 shrink-0 items-center justify-center rounded-full text-white transition-all sm:inline-flex",
            canScrollRight
              ? "cursor-pointer opacity-90 hover:scale-105 hover:opacity-100"
              : "cursor-default opacity-30"
          )}
        >
          <ChevronRight className="h-4 w-4" />
        </button>

        <span className="relative z-10 h-6 w-px shrink-0 bg-white/15" aria-hidden="true" />

        {/* Right Controls: Active Count Clear + Region + Browse */}
        <div className="relative z-10 flex shrink-0 items-center gap-1.5 sm:gap-2">
          {selectedProviderIds.length > 0 && (
            <button
              type="button"
              onClick={onClearProviders}
              aria-label={`Clear ${selectedProviderIds.length} selected apps`}
              className="tv-focus hidden cursor-pointer items-center gap-1 rounded-full border border-sky-300/35 bg-sky-400/18 px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap text-sky-200 transition-colors hover:bg-sky-400/28 md:inline-flex"
            >
              <span>{selectedProviderIds.length}</span>
              <X className="h-3 w-3" />
            </button>
          )}

          {loading && (
            <span className="hidden text-[10px] text-white/50 xl:inline">Syncing…</span>
          )}

          <label className="glass-pill-control tv-focus inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs text-white">
            <Globe2 className="h-3.5 w-3.5 text-sky-300" />
            <span className="sr-only">Streaming region</span>
            <select
              value={region}
              onChange={(e) => onChangeRegion(e.target.value as RegionCode)}
              aria-label="Select streaming region"
              className="cursor-pointer bg-transparent text-[11px] font-semibold text-white focus:outline-none"
            >
              {SUPPORTED_REGIONS.map((opt) => (
                <option key={opt.code} value={opt.code} className="bg-[#0b0e16] text-white">
                  {opt.flag}
                </option>
              ))}
            </select>
          </label>

          <Link
            href={browseQuery}
            aria-label="Browse all streaming apps"
            className="glass-pill-control tv-focus inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium text-white/90 hover:text-white"
          >
            <Compass className="h-3.5 w-3.5 text-sky-300" />
            <span className="hidden md:inline">Browse</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
