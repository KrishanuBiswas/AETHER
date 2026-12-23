"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Hls from "hls.js";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Info,
  Play,
  Plus,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { MediaItem, WatchProvider } from "@/types/media";
import { GlassButton, getGlassButtonClasses } from "@/components/glass/GlassButton";
import { ProviderLogo } from "@/components/ProviderLogo";
import { buildWatchHref } from "@/lib/release";
import { cn, formatMatchScore, formatRuntime, hexToRgba } from "@/lib/utils";

interface HeroBannerProps {
  items: MediaItem[];
  activeIndex: number;
  providers?: WatchProvider[];
  onChangeIndex: (index: number) => void;
  isInList: (id: string) => boolean;
  onToggleList: (item: MediaItem) => void;
  onOpenDetails: (item: MediaItem) => void;
}

export function HeroBanner({
  items,
  activeIndex,
  providers = [],
  onChangeIndex,
  isInList,
  onToggleList,
  onOpenDetails,
}: HeroBannerProps) {
  const active = items[activeIndex] ?? items[0];
  const reducedMotion = useReducedMotion();
  const [previewEnabled, setPreviewEnabled] = useState(true);
  const [muted, setMuted] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [readyPreviewId, setReadyPreviewId] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const videoReady = Boolean(previewEnabled && active && readyPreviewId === active.id);

  const goPrev = () => {
    if (items.length <= 1) return;
    onChangeIndex((activeIndex - 1 + items.length) % items.length);
  };

  const goNext = () => {
    if (items.length <= 1) return;
    onChangeIndex((activeIndex + 1) % items.length);
  };

  // Gentle auto-rotation across the 5 latest releases (pauses on hover / reduced motion)
  useEffect(() => {
    if (isHovered || reducedMotion || items.length <= 1) return;
    const timer = window.setInterval(() => {
      onChangeIndex((activeIndex + 1) % items.length);
    }, 10500);
    return () => window.clearInterval(timer);
  }, [activeIndex, isHovered, items.length, onChangeIndex, reducedMotion]);

  // Attach HLS preview stream only when toggled ON
  useEffect(() => {
    const video = videoRef.current;
    if (!previewEnabled || !video || !active) return;

    const url = active.stream.url;
    const currentId = active.id;
    let hls: Hls | null = null;

    const onCanPlay = () => {
      setReadyPreviewId(currentId);
      video.play().catch(() => {});
    };

    video.addEventListener("canplay", onCanPlay);

    if (Hls.isSupported() && active.stream.format === "hls") {
      hls = new Hls({
        enableWorker: true,
        startLevel: 0,
        maxBufferLength: 10,
      });
      hls.loadSource(url);
      hls.attachMedia(video);
    } else if (video.canPlayType("application/vnd.apple.mpegurl") || active.stream.format === "mp4") {
      video.src = url;
    }

    return () => {
      video.removeEventListener("canplay", onCanPlay);
      hls?.destroy();
      video.removeAttribute("src");
      video.load();
    };
  }, [previewEnabled, active]);

  if (!active) return null;

  const saved = isInList(active.id);
  const match = formatMatchScore(active.rating);
  const heroProviders = (active.providerIds ?? [])
    .map((pid) => providers.find((p) => p.providerId === pid))
    .filter((p): p is WatchProvider => Boolean(p))
    .slice(0, 3);

  return (
    <section
      aria-label="Featured title"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="group/hero relative min-h-[78vh] w-full overflow-hidden sm:min-h-[86vh] lg:min-h-[90vh]"
    >
      {/* Full-bleed Backdrop Artwork */}
      <AnimatePresence mode="sync">
        <motion.div
          key={active.id}
          initial={{ opacity: 0, scale: reducedMotion ? 1 : 1.035 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-0"
        >
          <img
            src={active.backdropUrl}
            alt={active.title}
            className="h-full w-full object-cover object-center"
          />
        </motion.div>
      </AnimatePresence>

      {/* Optional Muted Background Stream Preview */}
      {previewEnabled && (
        <div
          className={cn(
            "absolute inset-0 transition-opacity duration-700",
            videoReady ? "opacity-100" : "opacity-0"
          )}
        >
          <video
            ref={videoRef}
            autoPlay
            muted={muted}
            loop
            playsInline
            preload="auto"
            className="h-full w-full object-cover"
          />
        </div>
      )}

      {/* Ambient Accent Vignette + Multi-Stop Cinematic Scrims */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(65% 58% at 72% 28%, ${hexToRgba(active.accentColor, 0.14)} 0%, transparent 70%)`,
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06070a] via-[#06070a]/35 to-[#06070a]/45"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#06070a]/92 via-[#06070a]/52 to-transparent"
      />

      {/* Floating Glass Left / Right Slider Buttons on Hero Preview */}
      {items.length > 1 && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous latest release"
            className="tv-focus glass-pill-control absolute left-2 top-[44%] z-30 hidden h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-white opacity-85 transition-all duration-200 hover:scale-105 hover:opacity-100 md:flex lg:left-3"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next latest release"
            className="tv-focus glass-pill-control absolute right-2 top-[44%] z-30 hidden h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-white opacity-85 transition-all duration-200 hover:scale-105 hover:opacity-100 md:flex lg:right-3"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </>
      )}

      {/* Content Layer */}
      <div className="relative z-10 mx-auto flex min-h-[82vh] max-w-[1440px] flex-col justify-end px-6 pb-28 pt-32 sm:min-h-[88vh] sm:px-10 sm:pb-32 lg:min-h-[92vh] lg:px-14">
        <div className="max-w-2xl">
          {/* Eyebrow Pill */}
          <motion.div
            key={`meta-${active.id}`}
            initial={{ opacity: 0, y: reducedMotion ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="mb-4 flex flex-wrap items-center gap-2.5"
          >
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/30 bg-sky-400/15 px-3 py-1 text-[10px] font-semibold tracking-[0.14em] text-sky-200 uppercase backdrop-blur-md">
              Latest Release {activeIndex + 1}/{items.length}
            </span>
            {active.isOriginal && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/[0.1] px-3 py-1 text-[11px] font-semibold tracking-[0.14em] text-white uppercase backdrop-blur-md">
                <Sparkles className="h-3 w-3" style={{ color: active.accentColor }} />
                {active.isOpenMovie ? "Open Movie" : "Aether Original"}
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-full border border-white/14 bg-black/35 px-2.5 py-1 text-xs font-medium text-white/90 backdrop-blur-md">
              <Star className="h-3 w-3 fill-amber-300 text-amber-300" />
              {active.rating.toFixed(1)}
            </span>
            <span className="text-xs font-semibold text-emerald-300">{match}% Match</span>
            <span className="text-xs text-white/70">{active.releaseYear}</span>
            <span className="rounded border border-white/25 px-1.5 py-0.5 text-[10px] font-medium text-white/80">
              {active.maturityRating}
            </span>
            <span className="text-xs text-white/70">
              {active.seasons
                ? `${active.seasons} Season${active.seasons > 1 ? "s" : ""}`
                : formatRuntime(active.runtimeMinutes)}
            </span>
            {heroProviders.length > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/18 bg-black/45 py-0.5 pl-1 pr-2.5 text-[11px] font-medium text-white/90 backdrop-blur-md">
                <span className="flex -space-x-1">
                  {heroProviders.map((p) => (
                    <ProviderLogo key={p.providerId} provider={p} size="xs" />
                  ))}
                </span>
                <span>{heroProviders[0].displayName}</span>
                {heroProviders.length > 1 && (
                  <span className="text-white/55">+{heroProviders.length - 1}</span>
                )}
              </span>
            )}
          </motion.div>

          {/* Display Title (no blocking exit wait so fast slide switches never show a blank gap) */}
          <motion.div
            key={`title-${active.id}`}
            initial={{ opacity: 0, y: reducedMotion ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          >
            <h1 className="hero-text-shadow text-4xl font-bold tracking-[-0.04em] text-white sm:text-6xl lg:text-[4.6rem] lg:leading-[1.02]">
              {active.title}
            </h1>
            {active.tagline && (
              <p
                className="mt-3 text-sm font-medium tracking-wide sm:text-base"
                style={{ color: hexToRgba(active.accentColor, 0.95) }}
              >
                {active.tagline}
              </p>
            )}
            <p className="hero-text-shadow mt-3.5 line-clamp-3 max-w-xl text-sm leading-relaxed text-white/78 sm:text-[15px]">
              {active.overview}
            </p>
          </motion.div>

          {/* Genre Tags & Quality Badges */}
          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-white/65">
            {active.genres.map((g, i) => (
              <span key={g.id} className="inline-flex items-center gap-2">
                {i > 0 && <span className="h-1 w-1 rounded-full bg-white/30" />}
                <span>{g.name}</span>
              </span>
            ))}
            {active.qualityBadges?.slice(0, 2).map((badge) => (
              <span
                key={badge}
                className="ml-1 rounded-md border border-white/15 bg-white/[0.06] px-2 py-0.5 text-[10px] font-medium tracking-wider text-white/80 uppercase"
              >
                {badge}
              </span>
            ))}
          </div>

          {/* Floating Glass Action Controls */}
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              href={buildWatchHref(active)}
              className={getGlassButtonClasses("primary", "px-7 py-3.5")}
            >
              <Play className="h-4 w-4 fill-[#06070a]" />
              Play
            </Link>

            <GlassButton
              variant="glass"
              onClick={() => onToggleList(active)}
              ariaLabel={saved ? "Remove from My List" : "Add to My List"}
              className="py-3.5"
            >
              {saved ? (
                <>
                  <Check className="h-4 w-4 text-emerald-300" />
                  In My List
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  My List
                </>
              )}
            </GlassButton>

            <GlassButton
              variant="glass"
              onClick={() => onOpenDetails(active)}
              className="py-3.5"
            >
              <Info className="h-4 w-4" />
              More Info
            </GlassButton>
          </div>
        </div>

        {/* Bottom Right Controls: Preview Toggle, Mute, Carousel Dots */}
        <div className="mt-6 flex flex-col items-start gap-3 sm:mt-0 sm:items-end sm:self-end md:absolute md:bottom-32 md:right-10 lg:right-14">
          <div className="flex items-center gap-2">
            <GlassButton
              variant="subtle"
              onClick={() => setPreviewEnabled((prev) => !prev)}
              className={cn(
                "py-2",
                previewEnabled && "border-white/40 bg-white/18 text-white"
              )}
              ariaLabel={previewEnabled ? "Turn off live stream preview" : "Turn on live stream preview"}
            >
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  previewEnabled ? "bg-emerald-400 shadow-[0_0_8px_#34d399]" : "bg-white/40"
                )}
              />
              {previewEnabled ? "Preview On" : "Preview Off"}
            </GlassButton>

            {previewEnabled && (
              <GlassButton
                variant="icon"
                onClick={() => setMuted((prev) => !prev)}
                ariaLabel={muted ? "Unmute preview" : "Mute preview"}
                className="h-9 w-9"
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </GlassButton>
            )}
          </div>

          {/* Slide Indicators + Prev/Next Slider Pills */}
          {items.length > 1 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous slide"
                className="tv-focus glass-pill-control flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white transition-transform hover:scale-105"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <div
                className="flex items-center gap-1.5 rounded-full border border-white/15 bg-black/35 px-2.5 py-1.5 backdrop-blur-md"
                role="tablist"
                aria-label="Latest 5 releases"
              >
                {items.map((slide, idx) => {
                  const isCurrent = idx === activeIndex;
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      role="tab"
                      aria-selected={isCurrent}
                      aria-label={`Show ${slide.title}`}
                      onClick={() => onChangeIndex(idx)}
                      className="group cursor-pointer py-1"
                    >
                      <span
                        className={cn(
                          "block h-1.5 rounded-full transition-all duration-300",
                          isCurrent
                            ? "w-7 bg-white shadow-[0_0_12px_rgba(255,255,255,0.65)]"
                            : "w-2 bg-white/35 group-hover:bg-white/70"
                        )}
                      />
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={goNext}
                aria-label="Next slide"
                className="tv-focus glass-pill-control flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white transition-transform hover:scale-105"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
