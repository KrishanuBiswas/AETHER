"use client";

import Link from "next/link";
import { Play, Star } from "lucide-react";
import type { MediaItem } from "@/types/media";
import { MediaRow } from "@/components/MediaRow";
import { TiltGlassCard } from "@/components/glass/TiltGlassCard";
import { buildWatchHref } from "@/lib/release";
import { hexToRgba } from "@/lib/utils";

interface TopTenRowProps {
  id?: string;
  title?: string;
  subtitle?: string;
  badge?: string;
  accentColor?: string;
  rankLabel?: string;
  items: MediaItem[];
  onOpenDetails: (item: MediaItem) => void;
  onHoverAccent?: (accent: string, secondary: string) => void;
}

export function TopTenRow({
  id = "top-ten",
  title = "Top 10 Today",
  subtitle = "Most watched in adaptive 4K",
  badge,
  accentColor,
  rankLabel = "Today",
  items,
  onOpenDetails,
  onHoverAccent,
}: TopTenRowProps) {
  if (items.length === 0) return null;

  return (
    <MediaRow id={id} title={title} subtitle={subtitle} badge={badge}>
      {items.slice(0, 10).map((item, idx) => {
        const strokeColor = accentColor ?? item.accentColor;
        const isDoubleDigit = idx >= 9;

        return (
          <div
            key={`${id}-${item.id}`}
            className={`relative flex shrink-0 snap-start items-end ${
              isDoubleDigit ? "pl-[4.75rem] sm:pl-[6rem]" : "pl-12 sm:pl-16"
            } ${idx === 0 ? "ml-1 sm:ml-2" : ""}`}
          >
            {/* Large stylized translucent outlined numeral behind poster */}
            <span
              aria-hidden="true"
              className={`top-ten-number pointer-events-none absolute -bottom-2 left-1 z-0 leading-none font-extrabold tracking-[-0.08em] ${
                isDoubleDigit
                  ? "text-[106px] sm:text-[128px]"
                  : "text-[122px] sm:text-[148px]"
              }`}
              style={{
                WebkitTextStrokeColor: hexToRgba(strokeColor, 0.56),
              }}
            >
              {idx + 1}
            </span>

            <TiltGlassCard
              accentColor={strokeColor}
              maxTilt={7}
              onClick={() => onOpenDetails(item)}
              onHoverStart={() =>
                onHoverAccent?.(strokeColor, item.secondaryAccent)
              }
              className="relative z-10 aspect-[2/3] w-[166px] sm:w-[192px]"
            >
              <img
                src={item.posterUrl}
                alt={`#${idx + 1} ${item.title}`}
                loading="lazy"
                className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.06]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-transparent"
              />
              <div className="absolute right-2.5 top-2.5 z-10 inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/55 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-md">
                <Star className="h-2.5 w-2.5 fill-amber-300 text-amber-300" />
                {item.rating.toFixed(1)}
              </div>

              <div className="absolute inset-x-0 bottom-0 z-10 p-3">
                <p className="text-[10px] font-semibold tracking-[0.14em] text-white/65 uppercase">
                  #{idx + 1} {rankLabel}
                </p>
                <h3 className="mt-0.5 truncate text-sm font-semibold text-white">
                  {item.title}
                </h3>
                <div className="mt-2 flex items-center gap-2 opacity-0 translate-y-1.5 transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100 max-md:opacity-100 max-md:translate-y-0">
                  <Link
                    href={buildWatchHref(item)}
                    onClick={(e) => e.stopPropagation()}
                    className="tv-focus inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-[#06070a]"
                  >
                    <Play className="h-2.5 w-2.5 fill-[#06070a]" />
                    Play
                  </Link>
                  <span className="truncate text-[10px] text-white/65">
                    {item.genres[0]?.name}
                  </span>
                </div>
              </div>
            </TiltGlassCard>
          </div>
        );
      })}
    </MediaRow>
  );
}
