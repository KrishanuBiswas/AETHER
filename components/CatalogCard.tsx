"use client";

import Link from "next/link";
import { Check, Info, Play, Plus, Star } from "lucide-react";
import type { MediaItem } from "@/types/media";
import { TiltGlassCard } from "@/components/glass/TiltGlassCard";
import { buildWatchHref } from "@/lib/release";
import { cn, formatMatchScore, formatRuntime, hexToRgba } from "@/lib/utils";

interface CatalogCardProps {
  item: MediaItem;
  variant?: "landscape" | "poster" | "original";
  isInList: boolean;
  onToggleList: (item: MediaItem) => void;
  onOpenDetails: (item: MediaItem) => void;
  onHoverAccent?: (accent: string, secondary: string) => void;
  className?: string;
}

export function CatalogCard({
  item,
  variant = "landscape",
  isInList,
  onToggleList,
  onOpenDetails,
  onHoverAccent,
  className,
}: CatalogCardProps) {
  const match = formatMatchScore(item.rating);
  const imageSrc = variant === "poster" ? item.posterUrl : item.backdropUrl;

  return (
    <TiltGlassCard
      accentColor={item.accentColor}
      maxTilt={variant === "original" ? 5 : 7}
      onClick={() => onOpenDetails(item)}
      onHoverStart={() => onHoverAccent?.(item.accentColor, item.secondaryAccent)}
      className={cn(
        variant === "poster"
          ? "aspect-[2/3] w-[178px] sm:w-[205px]"
          : variant === "original"
            ? "aspect-[16/9] w-[320px] sm:w-[410px] lg:w-[460px]"
            : "aspect-[16/10] w-[268px] sm:w-[308px]",
        "shrink-0 snap-start",
        className
      )}
    >
      <img
        src={imageSrc}
        alt={item.title}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.06]"
      />

      {/* Base subtle gradient so titles stay razor-legible */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/88 via-black/20 to-transparent"
      />

      {/* Accent bleed on hover */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: `linear-gradient(180deg, transparent 35%, ${hexToRgba(item.accentColor, 0.2)} 100%)`,
        }}
      />

      {/* Top micro badges */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex items-center justify-between gap-2">
        {item.isOpenMovie ? (
          <span className="rounded-full border border-emerald-300/35 bg-black/68 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-emerald-200 uppercase">
            Free HLS
          </span>
        ) : item.isOriginal && variant === "original" ? (
          <span className="rounded-full border border-white/25 bg-black/62 px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.14em] text-white/95 uppercase">
            Original
          </span>
        ) : (
          <span />
        )}

        <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/68 px-2 py-0.5 text-[10px] font-medium text-white/90">
          <Star className="h-2.5 w-2.5 fill-amber-300 text-amber-300" />
          {item.rating.toFixed(1)}
        </span>
      </div>

      {/* Bottom Info & Quick-Preview Hover Action Pills */}
      <div className="absolute inset-x-0 bottom-0 z-10 p-3.5 sm:p-4">
        <div className="transition-transform duration-300 ease-out group-hover:-translate-y-1">
          <h3 className="truncate text-sm font-semibold tracking-[-0.015em] text-white sm:text-[15px]">
            {item.title}
          </h3>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-white/70">
            <span className="font-semibold text-emerald-300">{match}%</span>
            <span>·</span>
            <span>{item.releaseYear}</span>
            <span>·</span>
            <span className="truncate">
              {item.genres[0]?.name ?? (item.mediaType === "tv" ? "Series" : "Film")}
            </span>
          </div>
        </div>

        {/* Hover Quick-Action Glass Pills (GPU transform/opacity only) */}
        <div className="mt-2.5 flex items-center gap-1.5 opacity-0 translate-y-2 transition-[opacity,transform] duration-220 ease-out group-hover:translate-y-0 group-hover:opacity-100 max-md:opacity-100 max-md:translate-y-0">
          <Link
            href={buildWatchHref(item)}
            onClick={(e) => e.stopPropagation()}
            aria-label={`Play ${item.title}`}
            className="tv-focus inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] font-semibold text-[#06070a] shadow-sm transition-transform hover:scale-105"
          >
            <Play className="h-3 w-3 fill-[#06070a]" />
            Play
          </Link>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleList(item);
            }}
            aria-label={isInList ? `Remove ${item.title} from My List` : `Add ${item.title} to My List`}
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-[#0a0d14]/78 text-white transition-colors hover:bg-white/22"
          >
            {isInList ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Plus className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenDetails(item);
            }}
            aria-label={`More details for ${item.title}`}
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-[#0a0d14]/78 text-white transition-colors hover:bg-white/22"
          >
            <Info className="h-3.5 w-3.5" />
          </button>

          <span className="ml-auto hidden text-[10px] text-white/60 sm:inline">
            {item.seasons ? `${item.seasons}S` : formatRuntime(item.runtimeMinutes)}
          </span>
        </div>
      </div>
    </TiltGlassCard>
  );
}
