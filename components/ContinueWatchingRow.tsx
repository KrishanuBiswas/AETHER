"use client";

import Link from "next/link";
import { Play, X } from "lucide-react";
import type { ContinueWatchingEntry } from "@/types/media";
import { MediaRow } from "@/components/MediaRow";
import { TiltGlassCard } from "@/components/glass/TiltGlassCard";
import { buildWatchHref } from "@/lib/release";
import { formatTimestamp } from "@/lib/utils";

interface ContinueWatchingRowProps {
  entries: ContinueWatchingEntry[];
  onRemove: (mediaId: string) => void;
  onHoverAccent?: (accent: string, secondary: string) => void;
}

export function ContinueWatchingRow({
  entries,
  onRemove,
  onHoverAccent,
}: ContinueWatchingRowProps) {
  if (entries.length === 0) return null;

  return (
    <MediaRow
      id="continue-watching"
      title="Continue Watching"
      subtitle="Resume where you left off"
      badge="LocalStorage"
    >
      {entries.map((entry) => {
        const pct =
          entry.duration > 0
            ? Math.min(100, Math.max(4, Math.round((entry.currentTime / entry.duration) * 100)))
            : 18;
        const remaining =
          entry.duration > entry.currentTime
            ? `${formatTimestamp(entry.duration - entry.currentTime)} left`
            : formatTimestamp(entry.currentTime);

        const watchHref = entry.streamUrl
          ? buildWatchHref(entry.mediaId, { customUrl: entry.streamUrl })
          : buildWatchHref(entry.mediaId);

        return (
          <div key={entry.mediaId} className="relative shrink-0 snap-start">
            <TiltGlassCard
              accentColor={entry.accentColor}
              maxTilt={5}
              onHoverStart={() => onHoverAccent?.(entry.accentColor, "#38bdf8")}
              className="aspect-[16/9] w-[300px] sm:w-[360px]"
            >
              <Link href={watchHref} className="block h-full w-full">
                <img
                  src={entry.backdropUrl || "/images/solaris-drift.jpg"}
                  alt={entry.title}
                  className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.05]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/92 via-black/25 to-black/15"
                />

                {/* Center Play Glass Circle */}
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-250 group-hover:opacity-100">
                  <span className="flex h-13 w-13 items-center justify-center rounded-full border border-white/35 bg-white/18 text-white shadow-[0_8px_28px_rgba(0,0,0,0.45)] backdrop-blur-xl">
                    <Play className="h-5 w-5 translate-x-0.5 fill-white" />
                  </span>
                </div>

                {/* Frosted Glass Progress Pill & Timestamp */}
                <div className="absolute inset-x-0 bottom-0 z-10 p-3.5 sm:p-4">
                  <div className="flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-white">
                        {entry.title}
                      </h3>
                      <p className="mt-0.5 text-[11px] text-white/70">
                        Paused at {formatTimestamp(entry.currentTime)}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full border border-white/18 bg-black/50 px-2.5 py-0.5 text-[10px] font-medium text-white/90 backdrop-blur-md">
                      {remaining}
                    </span>
                  </div>

                  {/* Frosted Progress Track */}
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/20 backdrop-blur-md">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        background: `linear-gradient(90deg, ${entry.accentColor}, #ffffff)`,
                      }}
                    />
                  </div>
                </div>
              </Link>

              {/* Remove button */}
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onRemove(entry.mediaId);
                }}
                aria-label={`Remove ${entry.title} from Continue Watching`}
                className="absolute right-2.5 top-2.5 z-20 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/55 text-white/75 opacity-0 backdrop-blur-md transition-all hover:bg-black/80 hover:text-white group-hover:opacity-100 max-md:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </TiltGlassCard>
          </div>
        );
      })}
    </MediaRow>
  );
}
