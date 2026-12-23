"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  Check,
  ExternalLink,
  Film,
  Image as ImageIcon,
  Loader2,
  Play,
  Plus,
  Sparkles,
  Star,
  Tv,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { MediaDetails, MediaItem, RegionCode, WatchProvider } from "@/types/media";
import { getMediaDetails } from "@/lib/tmdb";
import { GlassButton, getGlassButtonClasses } from "@/components/glass/GlassButton";
import { ProviderLogo } from "@/components/ProviderLogo";
import { buildWatchHref } from "@/lib/release";
import { lockBodyScroll } from "@/lib/scroll-lock";
import { formatMatchScore, formatRuntime, hexToRgba } from "@/lib/utils";

interface DetailModalProps {
  item: MediaItem | null;
  region?: RegionCode;
  onClose: () => void;
  isInList: (id: string) => boolean;
  onToggleList: (item: MediaItem) => void;
  onSelectSimilar: (item: MediaItem) => void;
}

export function DetailModal({
  item,
  region = "IN",
  onClose,
  isInList,
  onToggleList,
  onSelectSimilar,
}: DetailModalProps) {
  const reducedMotion = useReducedMotion();
  const scrollRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const [detailState, setDetailState] = useState<{
    id: string;
    data: MediaDetails;
  } | null>(null);
  const [loadedForId, setLoadedForId] = useState<string | null>(null);
  const [selectedTrailerKey, setSelectedTrailerKey] = useState<string | null>(null);
  const [trailerDismissedForId, setTrailerDismissedForId] = useState<string | null>(null);
  const [trailerLoadedKey, setTrailerLoadedKey] = useState<string | null>(null);
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    if (!item) return;

    const unlockScroll = lockBodyScroll();
    scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    let active = true;

    getMediaDetails(item, region)
      .then((res) => {
        if (active) {
          setDetailState({ id: `${item.id}:${region}`, data: res });
          setLoadedForId(`${item.id}:${region}`);
        }
      })
      .catch(() => {
        if (active) setLoadedForId(`${item.id}:${region}`);
      });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);

    return () => {
      active = false;
      window.removeEventListener("keydown", onKey);
      unlockScroll();
    };
  }, [item, region, onClose]);

  const toggleTrailerMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    const win = iframeRef.current?.contentWindow;
    if (win) {
      win.postMessage(
        JSON.stringify({
          event: "command",
          func: nextMuted ? "mute" : "unMute",
          args: [],
        }),
        "*"
      );
    }
  };

  const activeKey = item ? `${item.id}:${region}` : null;
  const details = activeKey && detailState?.id === activeKey ? detailState.data : null;
  const loading = Boolean(activeKey && loadedForId !== activeKey);
  const current = details ?? (item ? { ...item, cast: [], trailers: [], similar: [] } : null);
  const trailers = details?.trailers ?? [];
  const primaryTrailerKey = trailers[0]?.key ?? item?.trailerKey ?? null;

  // Automatically play the official YouTube trailer whenever available (unless user toggled backdrop)
  const isTrailerDismissed = Boolean(item && trailerDismissedForId === item.id);
  const chosenKey =
    selectedTrailerKey &&
    (trailers.some((t) => t.key === selectedTrailerKey) || selectedTrailerKey === primaryTrailerKey)
      ? selectedTrailerKey
      : primaryTrailerKey;
  const activeTrailerKey = !isTrailerDismissed && !reducedMotion ? chosenKey : null;
  const isIframeReady = Boolean(activeTrailerKey && trailerLoadedKey === activeTrailerKey);
  const saved = item ? isInList(item.id) : false;

  return (
    <AnimatePresence>
      {item && current && (
        <motion.div
          ref={scrollRef}
          key="detail-fullscreen"
          role="dialog"
          aria-modal="true"
          aria-label={current.title}
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.99 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.99 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="glass-scrollbar fixed inset-0 z-50 overflow-x-hidden overflow-y-auto bg-[#05070c] scroll-smooth"
        >
          {/* Full-Viewport Ambient Blurred Artwork & Brand Color Bleed */}
          <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
            <img
              src={current.backdropUrl}
              alt=""
              className="h-full w-full scale-110 object-cover opacity-28 blur-[80px] saturate-[160%] transition-opacity duration-700"
            />
            <div
              className="absolute inset-0 transition-opacity duration-700"
              style={{
                background: `radial-gradient(60% 50% at 22% 18%, ${hexToRgba(current.accentColor, 0.32)} 0%, transparent 72%), radial-gradient(50% 45% at 82% 80%, ${hexToRgba(current.secondaryAccent || current.accentColor, 0.22)} 0%, transparent 74%), linear-gradient(180deg, rgba(5,7,12,0.4) 0%, rgba(5,7,12,0.72) 55%, rgba(5,7,12,0.88) 100%)`,
              }}
            />
          </div>

          {/* Floating Edge-to-Edge Top Glass Controls */}
          <div className="pointer-events-none fixed inset-x-0 top-0 z-40 bg-gradient-to-b from-black/62 via-black/22 to-transparent">
            <div className="mx-auto flex w-full max-w-[1760px] items-center justify-between gap-3 px-4 py-4 sm:px-8 lg:px-12">
              <div className="pointer-events-auto flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Back to catalog"
                  className="tv-focus glass-pill-control inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-white"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back</span>
                </button>

                {activeTrailerKey && (
                  <>
                    <span className="hidden h-10 items-center gap-1.5 rounded-full border border-white/22 bg-black/48 px-3.5 text-[10px] font-semibold tracking-[0.14em] text-white uppercase backdrop-blur-xl sm:inline-flex">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                      Official Trailer
                    </span>
                    <button
                      type="button"
                      onClick={toggleTrailerMute}
                      aria-label={muted ? "Unmute trailer" : "Mute trailer"}
                      className="tv-focus glass-pill-control inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-white"
                    >
                      {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTrailerLoadedKey(null);
                        setTrailerDismissedForId(item.id);
                      }}
                      aria-label="Show backdrop image"
                      className="tv-focus glass-pill-control inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-white/90"
                    >
                      <ImageIcon className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Art</span>
                    </button>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close details modal"
                className="tv-focus glass-pill-control pointer-events-auto flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Main Full-Width Content Wrapper (re-keys smoothly on title switch) */}
          <motion.div
            key={`detail-${item.id}`}
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 280, damping: 28, mass: 0.9 }}
            className="relative z-10 min-h-full w-full"
          >
            {/* Full-Bleed Edge-to-Edge Cinematic Hero */}
            <div className="relative w-full bg-gradient-to-b from-[#05070c] via-[#05070c]/82 to-transparent sm:bg-none">
              <div className="relative isolate aspect-[16/9] w-full overflow-hidden bg-black sm:aspect-auto sm:h-[78vh] sm:min-h-[520px] sm:max-h-[860px]">
                {/* Crisp Full-Bleed Backdrop underneath so zero black flash ever occurs */}
                <img
                  src={current.backdropUrl}
                  alt={current.title}
                  className="h-full w-full object-cover object-center transition-transform duration-700 ease-out"
                />

                {/* Auto-playing Official YouTube Trailer covers full hero width with no black bars */}
                {activeTrailerKey && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: isIframeReady ? 1 : 0 }}
                    transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute inset-0 z-10 overflow-hidden"
                  >
                    <iframe
                      ref={iframeRef}
                      key={activeTrailerKey}
                      src={`https://www.youtube-nocookie.com/embed/${activeTrailerKey}?autoplay=1&mute=1&controls=0&playsinline=1&rel=0&modestbranding=1&cc_load_policy=0&iv_load_policy=3&loop=1&playlist=${activeTrailerKey}&enablejsapi=1`}
                      title={`${current.title} Official Trailer`}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      onLoad={() => setTrailerLoadedKey(activeTrailerKey)}
                      className="detail-hero-iframe"
                    />
                  </motion.div>
                )}

                {/* Smooth Multi-Stop Gradients melting hero seamlessly into the ambient glass canvas */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-[#05070c]/95 via-[#05070c]/28 to-black/15"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-20 hidden bg-gradient-to-r from-[#05070c]/86 via-[#05070c]/26 to-transparent sm:block"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-28 bg-gradient-to-t from-[#05070c] to-transparent sm:h-32 sm:from-[#05070c]/95"
                />
              </div>

              {/* Hero Title & CTAs: stacked cleanly below trailer on mobile, overlaid on sm+ */}
              <div className="relative z-30 -mt-3 sm:absolute sm:inset-x-0 sm:bottom-0 sm:mt-0">
                <div className="mx-auto flex w-full max-w-[1760px] items-end gap-6 px-5 pb-4 sm:px-8 sm:pb-10 lg:px-12 lg:pb-12">
                  <img
                    src={current.posterUrl}
                    alt={`${current.title} poster`}
                    className="hidden aspect-[2/3] w-28 shrink-0 rounded-2xl border border-white/25 object-cover shadow-[0_22px_50px_rgba(0,0,0,0.75)] sm:block md:w-32 lg:w-36"
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-white/88 sm:text-[13px]">
                      {current.isOriginal && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-white/22 bg-white/14 px-2.5 py-0.5 text-[10px] font-semibold tracking-widest uppercase backdrop-blur-md">
                          <Sparkles className="h-3 w-3" style={{ color: current.accentColor }} />
                          {current.isOpenMovie ? "Open Movie" : "Original"}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/48 px-2.5 py-0.5 font-medium backdrop-blur-md">
                        <Star className="h-3 w-3 fill-amber-300 text-amber-300" />
                        {current.rating.toFixed(1)}
                      </span>
                      <span className="font-semibold text-emerald-300">
                        {formatMatchScore(current.rating)}% Match
                      </span>
                      <span>{current.releaseYear}</span>
                      <span className="rounded border border-white/28 px-1.5 py-0.5 text-[10px]">
                        {current.maturityRating}
                      </span>
                      <span>
                        {current.seasons
                          ? `${current.seasons} Season${current.seasons > 1 ? "s" : ""}`
                          : formatRuntime(current.runtimeMinutes)}
                      </span>
                    </div>

                    <h2 className="mt-2.5 max-w-4xl text-3xl font-bold tracking-[-0.035em] text-white hero-text-shadow sm:text-5xl lg:text-6xl">
                      {current.title}
                    </h2>

                    {current.tagline && (
                      <p
                        className="mt-2 max-w-2xl text-sm font-medium sm:text-base"
                        style={{ color: hexToRgba(current.accentColor, 0.96) }}
                      >
                        &ldquo;{current.tagline}&rdquo;
                      </p>
                    )}

                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      <Link
                        href={buildWatchHref(current)}
                        onClick={onClose}
                        className={getGlassButtonClasses("primary")}
                      >
                        <Play className="h-4 w-4 fill-[#06070a]" />
                        Play Stream
                      </Link>

                      <GlassButton variant="glass" onClick={() => onToggleList(current)}>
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

                      {!activeTrailerKey && primaryTrailerKey && (
                        <GlassButton
                          variant="glass"
                          onClick={() => {
                            setTrailerLoadedKey(null);
                            setTrailerDismissedForId(null);
                            setSelectedTrailerKey(primaryTrailerKey);
                          }}
                        >
                          <Film className="h-4 w-4" />
                          Play Trailer
                        </GlassButton>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Full-Width Translucent Liquid Glass Body */}
            <motion.div
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
              className="mx-auto w-full max-w-[1760px] space-y-8 px-5 pb-16 pt-6 sm:px-8 lg:px-12"
            >
              {/* Synopsis & Glass Metadata Row */}
              <div className="grid gap-5 lg:grid-cols-12">
                <div className="space-y-3 rounded-3xl border border-white/14 bg-white/[0.055] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-2xl lg:col-span-8">
                  <h3 className="text-xs font-semibold tracking-[0.14em] text-white/50 uppercase">
                    Overview
                  </h3>
                  <p className="text-sm leading-relaxed text-white/86 sm:text-[15.5px]">
                    {current.overview}
                  </p>
                </div>

                <div className="space-y-3 rounded-3xl border border-white/14 bg-white/[0.065] p-6 text-xs text-white/78 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] backdrop-blur-2xl sm:text-[13px] lg:col-span-4">
                  <div>
                    <span className="text-white/48">Genres: </span>
                    <span className="text-white/95">
                      {current.genres.map((g) => g.name).join(", ")}
                    </span>
                  </div>
                  <div>
                    <span className="text-white/48">Rating: </span>
                    <span className="text-white/95">
                      {current.rating.toFixed(1)} / 10 ({current.voteCount.toLocaleString()} votes)
                    </span>
                  </div>
                  <div>
                    <span className="text-white/48">Demo Stream: </span>
                    <span className="text-sky-300">{current.stream.label}</span>
                  </div>
                  <div>
                    <span className="text-white/48">License: </span>
                    <span className="text-emerald-300/95">Legal Open Test Stream</span>
                  </div>
                  {current.qualityBadges && current.qualityBadges.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {current.qualityBadges.map((badge) => (
                        <span
                          key={badge}
                          className="rounded-full border border-white/16 bg-white/[0.07] px-2.5 py-0.5 text-[10px] font-medium text-white/80"
                        >
                          {badge}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Where to Watch ("Available On") Full-Width Glass Strip */}
              <section className="rounded-3xl border border-white/14 bg-white/[0.055] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] backdrop-blur-2xl">
                <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Tv className="h-4 w-4 text-sky-300" />
                    <h3 className="text-sm font-semibold tracking-tight text-white sm:text-base">
                      Available On ({details?.availability?.region ?? region})
                    </h3>
                  </div>
                  {details?.availability?.link && (
                    <a
                      href={details.availability.link}
                      target="_blank"
                      rel="noreferrer"
                      className="tv-focus inline-flex items-center gap-1 rounded-full border border-white/16 bg-white/[0.08] px-3 py-1 text-[10px] font-medium text-sky-200 hover:bg-white/16"
                    >
                      Where to Watch
                      <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                  )}
                </div>

                {details?.availability ? (
                  <div className="space-y-3">
                    {(
                      [
                        { label: "Stream", list: details.availability.stream },
                        { label: "Rent", list: details.availability.rent },
                        { label: "Buy", list: details.availability.buy },
                      ] as Array<{ label: string; list: WatchProvider[] }>
                    )
                      .filter((group) => group.list.length > 0)
                      .map((group) => (
                        <div key={group.label} className="flex flex-wrap items-center gap-2.5">
                          <span className="w-12 shrink-0 text-[10px] font-semibold tracking-wider text-white/45 uppercase">
                            {group.label}
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {group.list.map((prov) => (
                              <a
                                key={`${group.label}-${prov.providerId}`}
                                href={details.availability?.link}
                                target="_blank"
                                rel="noreferrer"
                                className="tv-focus inline-flex items-center gap-2 rounded-xl border border-white/14 bg-white/[0.07] py-1.5 pl-1.5 pr-3 text-xs font-medium text-white/90 backdrop-blur-md transition-colors hover:border-white/30 hover:bg-white/15"
                              >
                                <ProviderLogo provider={prov} size="sm" />
                                <span>{prov.displayName}</span>
                              </a>
                            ))}
                          </div>
                        </div>
                      ))}

                    {details.availability.stream.length === 0 &&
                      details.availability.rent.length === 0 &&
                      details.availability.buy.length === 0 && (
                        <p className="text-xs text-white/58 sm:text-[13px]">
                          No flatrate, rent, or buy listings found in {region}. You can still test
                          our built-in adaptive HLS player above.
                        </p>
                      )}
                  </div>
                ) : (
                  <p className="text-xs text-white/50">Loading regional availability…</p>
                )}
              </section>

              {/* Official Trailers & Clips Switcher */}
              {trailers.length > 0 && (
                <section>
                  <div className="mb-3 flex items-center gap-2">
                    <Film className="h-4 w-4 text-sky-300" />
                    <h3 className="text-sm font-semibold tracking-tight text-white sm:text-base">
                      Official Trailers &amp; Clips
                    </h3>
                  </div>
                  <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
                    {trailers.map((vid) => {
                      const isPlaying = activeTrailerKey === vid.key;
                      return (
                        <button
                          key={vid.key}
                          type="button"
                          onClick={() => {
                            if (activeTrailerKey !== vid.key) {
                              setTrailerLoadedKey(null);
                            }
                            setTrailerDismissedForId(null);
                            setSelectedTrailerKey(vid.key);
                          }}
                          className={`tv-focus inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-medium backdrop-blur-xl transition-all ${
                            isPlaying
                              ? "border-white bg-white text-[#06070a] shadow-[0_6px_22px_rgba(255,255,255,0.24)]"
                              : "border-white/14 bg-white/[0.06] text-white/85 hover:border-white/30 hover:bg-white/[0.12]"
                          }`}
                        >
                          <Play
                            className={`h-3 w-3 ${isPlaying ? "fill-[#06070a]" : "fill-white"}`}
                          />
                          <span>{vid.name}</span>
                          <span
                            className={`text-[10px] ${
                              isPlaying ? "text-[#06070a]/65" : "text-white/45"
                            }`}
                          >
                            {vid.type}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Scrollable Cast Glass Cards */}
              <section>
                <div className="mb-3.5 flex items-center gap-2">
                  <h3 className="text-sm font-semibold tracking-tight text-white sm:text-base">
                    Cast
                  </h3>
                  {loading && <Loader2 className="h-3.5 w-3.5 animate-spin text-white/50" />}
                </div>
                {current.cast.length > 0 ? (
                  <div className="no-scrollbar flex gap-3.5 overflow-x-auto pb-1">
                    {current.cast.map((member) => (
                      <div
                        key={member.id}
                        className="flex w-32 shrink-0 flex-col items-center rounded-2xl border border-white/12 bg-white/[0.06] p-3.5 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] backdrop-blur-xl transition-colors hover:border-white/28 hover:bg-white/[0.1]"
                      >
                        {member.profilePath ? (
                          <img
                            src={member.profilePath}
                            alt={member.name}
                            className="h-16 w-16 rounded-full object-cover ring-1 ring-white/25"
                          />
                        ) : (
                          <span
                            className="flex h-16 w-16 items-center justify-center rounded-full text-sm font-semibold text-white ring-1 ring-white/25"
                            style={{
                              background: `linear-gradient(135deg, ${hexToRgba(member.avatarColor, 0.85)}, rgba(15,23,42,0.9))`,
                            }}
                          >
                            {member.initials}
                          </span>
                        )}
                        <p className="mt-2.5 w-full truncate text-xs font-medium text-white">
                          {member.name}
                        </p>
                        <p className="w-full truncate text-[10px] text-white/58">
                          {member.character}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-white/50">Cast details loading…</p>
                )}
              </section>

              {/* Expanded Widescreen "More Like This" Liquid Glass Grid (up to 12 titles) */}
              {current.similar.length > 0 && (
                <section>
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <h3 className="text-base font-semibold tracking-tight text-white sm:text-lg">
                      More Like This
                    </h3>
                    <span className="rounded-full border border-white/14 bg-white/[0.07] px-3 py-0.5 text-[11px] font-medium text-white/70">
                      {current.similar.length} titles
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                    {current.similar.map((sim) => (
                      <motion.button
                        key={sim.id}
                        type="button"
                        whileHover={reducedMotion ? undefined : { scale: 1.035, y: -3 }}
                        whileTap={reducedMotion ? undefined : { scale: 0.97 }}
                        transition={{ type: "spring", stiffness: 380, damping: 28 }}
                        onClick={() => {
                          setTrailerLoadedKey(null);
                          setSelectedTrailerKey(null);
                          setTrailerDismissedForId(null);
                          setMuted(true);
                          onSelectSimilar(sim);
                        }}
                        className="tv-focus group cursor-pointer overflow-hidden rounded-2xl border border-white/14 bg-white/[0.06] text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] backdrop-blur-xl transition-colors hover:border-white/32 hover:bg-white/[0.11]"
                      >
                        <div className="relative aspect-[16/10] w-full overflow-hidden">
                          <img
                            src={sim.backdropUrl}
                            alt={sim.title}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/82 via-black/15 to-transparent" />
                          <span className="absolute right-2 top-2 inline-flex items-center gap-0.5 rounded-full border border-white/15 bg-black/55 px-1.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-md">
                            <Star className="h-2.5 w-2.5 fill-amber-300 text-amber-300" />
                            {sim.rating.toFixed(1)}
                          </span>
                        </div>
                        <div className="p-3">
                          <p className="truncate text-xs font-semibold text-white">
                            {sim.title}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1.5 text-[10px] text-white/62">
                            <span className="font-semibold text-emerald-300">
                              {formatMatchScore(sim.rating)}%
                            </span>
                            <span>·</span>
                            <span>{sim.releaseYear}</span>
                          </p>
                        </div>
                      </motion.button>
                    ))}
                  </div>
                </section>
              )}
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
