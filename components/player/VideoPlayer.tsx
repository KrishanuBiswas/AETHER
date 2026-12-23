"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Hls from "hls.js";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  ArrowLeft,
  Gauge,
  Link2,
  Loader2,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Settings,
  Subtitles,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { MediaItem, StreamSource } from "@/types/media";
import { LEGAL_STREAMS, detectStreamFormat, isValidStreamUrl } from "@/lib/streams";
import { useContinueWatching } from "@/hooks/useContinueWatching";
import { CustomStreamModal } from "@/components/player/CustomStreamModal";
import { cn, formatTimestamp, hexToRgba } from "@/lib/utils";

interface QualityOption {
  index: number; // -1 = Auto
  label: string;
  height?: number;
  bitrate?: number;
}

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2];

interface VideoPlayerProps {
  item: MediaItem;
  initialCustomUrl?: string | null;
}

export function VideoPlayer({ item, initialCustomUrl }: VideoPlayerProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const timelineRef = useRef<HTMLDivElement>(null);

  const { getProgress, saveProgress, hydrated } = useContinueWatching();
  const hasAttemptedResumeRef = useRef(false);

  const initialStream: StreamSource =
    initialCustomUrl && isValidStreamUrl(initialCustomUrl)
      ? {
          id: "query-custom",
          label: "Custom Stream",
          url: initialCustomUrl,
          format: detectStreamFormat(initialCustomUrl),
          sourceLabel: "Custom URL Stream",
          licenseNote: "User-provided stream URL.",
          subtitleUrl: "/subtitles/aether-demo.vtt",
          subtitleLabel: "English (Info)",
        }
      : item.stream;

  const [activeStream, setActiveStream] = useState<StreamSource>(initialStream);
  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(initialStream.durationHint ?? 0);
  const [bufferedEnd, setBufferedEnd] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [muted, setMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [captionsEnabled, setCaptionsEnabled] = useState(false);
  const [activeCueText, setActiveCueText] = useState<string>("");
  const [controlsVisible, setControlsVisible] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [engineLabel, setEngineLabel] = useState<string>("hls.js ABR");

  const [qualityLevels, setQualityLevels] = useState<QualityOption[]>([
    { index: -1, label: "Auto" },
  ]);
  const [selectedQuality, setSelectedQuality] = useState<number>(-1);
  const [activeAutoHeight, setActiveAutoHeight] = useState<number | null>(null);

  const [openMenu, setOpenMenu] = useState<"quality" | "speed" | null>(null);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [resumeToast, setResumeToast] = useState<number | null>(null);
  const resumeTimerRef = useRef<number | null>(null);
  const [hoverTime, setHoverTime] = useState<{ x: number; time: number } | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const revealControls = useCallback(() => {
    setControlsVisible(true);
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = window.setTimeout(() => {
      const video = videoRef.current;
      if (video && !video.paused && !openMenu && !customModalOpen) {
        setControlsVisible(false);
      }
    }, 3200);
  }, [openMenu, customModalOpen]);

  const effectiveControlsVisible =
    controlsVisible || !playing || Boolean(openMenu) || customModalOpen;

  const resetStreamState = useCallback((nextStream: StreamSource) => {
    setError(null);
    setBuffering(true);
    setPlaying(false);
    setCurrentTime(0);
    setBufferedEnd(0);
    setDuration(nextStream.durationHint ?? 0);
    setQualityLevels([{ index: -1, label: "Auto" }]);
    setSelectedQuality(-1);
    setActiveAutoHeight(null);
  }, []);

  // Attach hls.js or native HTML5 playback
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const url = activeStream.url;
    const isHls = activeStream.format === "hls" || url.toLowerCase().includes(".m3u8");

    if (isHls && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        backBufferLength: 90,
      });
      hlsRef.current = hls;

      hls.loadSource(url);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
        setEngineLabel("hls.js ABR");
        const mapped: QualityOption[] = [{ index: -1, label: "Auto" }];
        const seenHeights = new Set<number>();

        data.levels
          .map((lvl, idx) => ({ lvl, idx }))
          .sort((a, b) => (b.lvl.height || 0) - (a.lvl.height || 0))
          .forEach(({ lvl, idx }) => {
            const height = lvl.height || 0;
            if (height > 0 && !seenHeights.has(height)) {
              seenHeights.add(height);
              mapped.push({
                index: idx,
                label: `${height}p`,
                height,
                bitrate: lvl.bitrate,
              });
            }
          });

        if (mapped.length === 1 && data.levels.length > 0) {
          data.levels.forEach((lvl, idx) => {
            mapped.push({
              index: idx,
              label: `${Math.round(lvl.bitrate / 1000)} kbps`,
              bitrate: lvl.bitrate,
            });
          });
        }

        setQualityLevels(mapped);
        setBuffering(false);
        video.play().catch(() => {
          // Autoplay may be blocked by browser policy
        });
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (_event, data) => {
        const lvl = hls.levels[data.level];
        if (lvl?.height) {
          setActiveAutoHeight(lvl.height);
        }
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (!data.fatal) return;
        if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
          setError("Network error while loading the HLS stream. Check the URL or CORS headers.");
          setBuffering(false);
        } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
          hls.recoverMediaError();
        } else {
          setError("Fatal playback error. Try switching to another legal test stream.");
          setBuffering(false);
          hls.destroy();
        }
      });
    } else if (isHls && video.canPlayType("application/vnd.apple.mpegurl")) {
      video.addEventListener(
        "loadedmetadata",
        () => setEngineLabel("Native HLS"),
        { once: true }
      );
      video.src = url;
    } else {
      video.addEventListener(
        "loadedmetadata",
        () => setEngineLabel("HTML5 Video"),
        { once: true }
      );
      video.src = url;
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      video.removeAttribute("src");
      video.load();
    };
  }, [activeStream, reloadNonce]);

  // Restore saved playback position once hydrated
  useEffect(() => {
    if (!hydrated || hasAttemptedResumeRef.current) return;
    const saved = getProgress(item.id);
    const video = videoRef.current;
    const onResumeToast = (secs: number) => {
      setResumeToast(secs);
      if (resumeTimerRef.current) window.clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = window.setTimeout(() => setResumeToast(null), 5000);
    };

    if (saved && saved.currentTime >= 5 && video) {
      hasAttemptedResumeRef.current = true;
      const applyResume = () => {
        if (video.duration > 0 && saved.currentTime < video.duration - 6) {
          video.currentTime = saved.currentTime;
          onResumeToast(saved.currentTime);
        }
      };
      if (video.readyState >= 1) applyResume();
      else video.addEventListener("loadedmetadata", applyResume, { once: true });
    }
    return () => {
      if (resumeTimerRef.current) window.clearTimeout(resumeTimerRef.current);
    };
  }, [hydrated, getProgress, item.id]);

  // Persist current playback position every 5 seconds
  useEffect(() => {
    const isCustomStream =
      activeStream.id.startsWith("custom-") || activeStream.id === "query-custom";
    const persistNow = () => {
      const video = videoRef.current;
      if (!video || !Number.isFinite(video.currentTime) || video.currentTime < 3) return;
      saveProgress({
        mediaId: item.id,
        title: isCustomStream ? activeStream.label : item.title,
        backdropUrl: item.backdropUrl,
        mediaType: item.mediaType,
        currentTime: video.currentTime,
        duration: Number.isFinite(video.duration) && video.duration > 0 ? video.duration : duration,
        accentColor: item.accentColor,
        streamUrl: isCustomStream ? activeStream.url : undefined,
      });
    };

    const interval = window.setInterval(() => {
      if (videoRef.current && !videoRef.current.paused) {
        persistNow();
      }
    }, 5000);

    window.addEventListener("beforeunload", persistNow);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("beforeunload", persistNow);
      persistNow();
    };
  }, [activeStream, duration, item, saveProgress]);

  // Drive floating Liquid Glass subtitle pill cleanly from WebVTT cues (avoids dock overlap)
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const tracks = video.textTracks;
    for (let i = 0; i < tracks.length; i += 1) {
      tracks[i].mode = "hidden";
    }
    const track = tracks[0];
    if (!track || !captionsEnabled) {
      const frame = window.requestAnimationFrame(() => setActiveCueText(""));
      return () => window.cancelAnimationFrame(frame);
    }

    const syncCue = () => {
      const active = track.activeCues;
      if (!active || active.length === 0) {
        setActiveCueText("");
        return;
      }
      const lines: string[] = [];
      for (let i = 0; i < active.length; i += 1) {
        const cue = active[i] as VTTCue;
        if (typeof cue.text === "string" && cue.text.trim()) {
          lines.push(cue.text.trim());
        }
      }
      setActiveCueText(lines.join("\n"));
    };

    const frame = window.requestAnimationFrame(syncCue);
    track.addEventListener("cuechange", syncCue);
    return () => {
      window.cancelAnimationFrame(frame);
      track.removeEventListener("cuechange", syncCue);
    };
  }, [captionsEnabled, activeStream]);

  // Fullscreen listener
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
    revealControls();
  }, [revealControls]);

  const skip = useCallback(
    (delta: number) => {
      const video = videoRef.current;
      if (!video) return;
      const target = Math.min(video.duration || duration || Infinity, Math.max(0, video.currentTime + delta));
      video.currentTime = target;
      setCurrentTime(target);
      revealControls();
    },
    [duration, revealControls]
  );

  const handleVolumeChange = useCallback((nextVolume: number) => {
    const video = videoRef.current;
    const clamped = Math.min(1, Math.max(0, nextVolume));
    setVolume(clamped);
    if (video) {
      video.volume = clamped;
      video.muted = clamped === 0;
    }
    setMuted(clamped === 0);
  }, []);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !video.muted;
    video.muted = nextMuted;
    setMuted(nextMuted);
    if (!nextMuted && volume === 0) {
      setVolume(0.5);
      video.volume = 0.5;
    }
  }, [volume]);

  const handleQualityChange = (levelIndex: number) => {
    setSelectedQuality(levelIndex);
    if (hlsRef.current) {
      hlsRef.current.currentLevel = levelIndex;
    }
    setOpenMenu(null);
  };

  const handleSpeedChange = (rate: number) => {
    setPlaybackRate(rate);
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
    setOpenMenu(null);
  };

  const toggleFullscreen = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    if (!document.fullscreenElement) {
      container.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const handleScrub = (event: React.MouseEvent<HTMLDivElement>) => {
    const rect = timelineRef.current?.getBoundingClientRect();
    const video = videoRef.current;
    if (!rect || !video || !duration) return;
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    video.currentTime = ratio * duration;
    setCurrentTime(ratio * duration);
  };

  const handleTimelineHover = (event: React.MouseEvent<HTMLDivElement>) => {
    const rect = timelineRef.current?.getBoundingClientRect();
    if (!rect || !duration) return;
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    setHoverTime({ x: ratio * 100, time: ratio * duration });
  };

  // Keyboard & Android TV Remote / D-Pad Shortcuts
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (customModalOpen) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      switch (event.key.toLowerCase()) {
        case " ":
        case "k":
          event.preventDefault();
          togglePlay();
          break;
        case "enter": {
          // Let focused dock buttons/links fire normally; otherwise toggle Play/Pause on TV remotes
          const isControlFocused = tag === "BUTTON" || tag === "A";
          if (!isControlFocused) {
            event.preventDefault();
            togglePlay();
          }
          break;
        }
        case "arrowleft":
          event.preventDefault();
          skip(-10);
          break;
        case "arrowright":
          event.preventDefault();
          skip(10);
          break;
        case "arrowup":
        case "arrowdown":
          event.preventDefault();
          revealControls();
          break;
        case "m":
          toggleMute();
          break;
        case "f":
          toggleFullscreen();
          break;
        case "c":
          setCaptionsEnabled((prev) => !prev);
          break;
        case "escape":
        case "backspace":
          event.preventDefault();
          if (openMenu) {
            setOpenMenu(null);
          } else if (typeof window !== "undefined" && window.history.length > 1) {
            router.back();
          } else {
            router.push("/");
          }
          break;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    customModalOpen,
    openMenu,
    revealControls,
    router,
    skip,
    toggleFullscreen,
    toggleMute,
    togglePlay,
  ]);

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const bufferedPct = duration > 0 ? Math.min(100, (bufferedEnd / duration) * 100) : 0;
  const activeQualityLabel =
    selectedQuality === -1
      ? activeAutoHeight
        ? `Auto (${activeAutoHeight}p)`
        : "Auto"
      : qualityLevels.find((q) => q.index === selectedQuality)?.label ?? "Auto";

  return (
    <div
      ref={containerRef}
      data-spatial-nav-root="player"
      tabIndex={-1}
      onMouseMove={revealControls}
      onClick={() => {
        if (openMenu) setOpenMenu(null);
      }}
      className="relative flex h-screen w-screen items-center justify-center overflow-hidden bg-[#040507] text-white select-none"
    >
      {/* Subtle Ambient Accent Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          background: `radial-gradient(60% 55% at 50% 50%, ${hexToRgba(item.accentColor, 0.22)} 0%, transparent 72%)`,
        }}
      />

      {/* Video Surface (no crossOrigin="anonymous" so TMDB poster art never hits CORS) */}
      <video
        ref={videoRef}
        playsInline
        poster={item.backdropUrl}
        onClick={togglePlay}
        onDoubleClick={toggleFullscreen}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onWaiting={() => setBuffering(true)}
        onCanPlay={() => setBuffering(false)}
        onPlaying={() => setBuffering(false)}
        onLoadedMetadata={(e) => {
          const v = e.currentTarget;
          if (Number.isFinite(v.duration) && v.duration > 0) setDuration(v.duration);
          v.volume = volume;
          v.playbackRate = playbackRate;
        }}
        onTimeUpdate={(e) => {
          const v = e.currentTarget;
          setCurrentTime(v.currentTime);
          if (Number.isFinite(v.duration) && v.duration > 0) setDuration(v.duration);
          if (v.buffered.length > 0) {
            setBufferedEnd(v.buffered.end(v.buffered.length - 1));
          }
        }}
        className="relative z-10 h-full w-full cursor-pointer object-contain"
      >
        {activeStream.subtitleUrl && (
          <track
            kind="subtitles"
            src={activeStream.subtitleUrl}
            srcLang="en"
            label={activeStream.subtitleLabel ?? "English"}
          />
        )}
      </video>

      {/* Floating Liquid Glass Subtitle Pill (always clears the bottom control dock) */}
      <AnimatePresence>
        {captionsEnabled && activeCueText && (
          <motion.div
            key="subtitle-overlay"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.16 }}
            className={cn(
              "pointer-events-none fixed inset-x-4 z-[25] flex justify-center transition-[bottom] duration-200 sm:inset-x-10",
              effectiveControlsVisible ? "bottom-[168px] sm:bottom-[160px]" : "bottom-9 sm:bottom-12"
            )}
          >
            <div className="max-w-3xl whitespace-pre-line rounded-2xl border border-white/15 bg-black/72 px-4 py-2 text-center text-sm font-medium leading-relaxed text-white shadow-[0_8px_28px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:text-base">
              {activeCueText}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Buffering Spinner */}
      <AnimatePresence>
        {buffering && !error && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
          >
            <div className="liquid-glass-dark flex h-16 w-16 items-center justify-center rounded-full">
              <Loader2 className="h-7 w-7 animate-spin text-white" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error Recovery Overlay */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-30 flex items-center justify-center bg-black/70 p-6 backdrop-blur-xl"
          >
            <div className="liquid-glass-dark max-w-md rounded-3xl p-6 text-center">
              <AlertTriangle className="mx-auto mb-3 h-8 w-8 text-amber-300" />
              <h2 className="text-base font-semibold text-white">Playback Interrupted</h2>
              <p className="mt-2 text-xs leading-relaxed text-white/70">{error}</p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    resetStreamState(activeStream);
                    setReloadNonce((n) => n + 1);
                  }}
                  className="cursor-pointer rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#06070a]"
                >
                  Retry Stream
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetStreamState(LEGAL_STREAMS.bigBuckBunny);
                    setActiveStream(LEGAL_STREAMS.bigBuckBunny);
                  }}
                  className="glass-pill-control cursor-pointer rounded-full px-4 py-2 text-xs font-medium text-white"
                >
                  Play Big Buck Bunny
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Resume Toast */}
      <AnimatePresence>
        {resumeToast !== null && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="liquid-glass-dark absolute left-1/2 top-24 z-30 flex -translate-x-1/2 items-center gap-3 rounded-full px-4 py-2 text-xs"
          >
            <span className="relative z-10 text-white/90">
              Resumed from {formatTimestamp(resumeToast)}
            </span>
            <button
              type="button"
              onClick={() => {
                if (videoRef.current) videoRef.current.currentTime = 0;
                setCurrentTime(0);
                setResumeToast(null);
              }}
              className="relative z-10 cursor-pointer rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-white hover:bg-white/25"
            >
              Start Over
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Top Bar */}
      <AnimatePresence>
        {effectiveControlsVisible && (
          <motion.div
            initial={{ opacity: 0, y: -14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-4 bg-gradient-to-b from-black/75 via-black/30 to-transparent p-5 sm:p-7"
          >
            <div className="pointer-events-auto flex items-center gap-3">
              <Link
                href="/"
                aria-label="Back to browse"
                className="tv-focus glass-pill-control flex h-10 w-10 items-center justify-center rounded-full text-white"
              >
                <ArrowLeft className="h-4.5 w-4.5" />
              </Link>
              <div className="min-w-0">
                <h1 className="truncate text-base font-semibold tracking-tight text-white sm:text-lg">
                  {activeStream.id.startsWith("custom-") || activeStream.id === "query-custom"
                    ? activeStream.label
                    : item.title}
                </h1>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-white/65">
                  <span className="truncate max-w-[260px] sm:max-w-none">
                    {activeStream.sourceLabel}
                  </span>
                  <span className="rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-[10px] font-medium text-sky-200">
                    {engineLabel}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setCustomModalOpen(true)}
              className="tv-focus glass-pill-control pointer-events-auto inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-medium text-white"
            >
              <Link2 className="h-3.5 w-3.5 text-sky-300" />
              <span className="hidden sm:inline">Stream Custom URL</span>
              <span className="sm:hidden">Custom URL</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Bottom Frosted-Glass Control Dock */}
      <AnimatePresence>
        {effectiveControlsVisible && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="absolute inset-x-4 bottom-5 z-30 mx-auto max-w-4xl sm:inset-x-8 sm:bottom-7"
          >
            {/* Floating Quality & Speed Popovers anchored cleanly above the entire dock */}
            <AnimatePresence>
              {openMenu === "quality" && (
                <motion.div
                  key="quality-menu"
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={{ duration: 0.16 }}
                  className="liquid-glass-dark absolute bottom-[calc(100%+12px)] right-2 z-50 min-w-[168px] overflow-hidden rounded-2xl bg-[#0a0d16]/92 p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.78)] sm:right-6"
                >
                  <p className="relative z-10 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-white/45 uppercase">
                    Quality (hls.levels)
                  </p>
                  {qualityLevels.map((lvl) => (
                    <button
                      key={lvl.index}
                      type="button"
                      onClick={() => handleQualityChange(lvl.index)}
                      className={cn(
                        "relative z-10 flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-1.5 text-xs transition-colors",
                        selectedQuality === lvl.index
                          ? "bg-white font-semibold text-[#06070a]"
                          : "text-white/85 hover:bg-white/12"
                      )}
                    >
                      <span>{lvl.label}</span>
                      {lvl.index === -1 && activeAutoHeight && selectedQuality === -1 && (
                        <span className="text-[10px] opacity-70">{activeAutoHeight}p</span>
                      )}
                    </button>
                  ))}
                </motion.div>
              )}

              {openMenu === "speed" && (
                <motion.div
                  key="speed-menu"
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={{ duration: 0.16 }}
                  className="liquid-glass-dark absolute bottom-[calc(100%+12px)] right-2 z-50 min-w-[138px] overflow-hidden rounded-2xl bg-[#0a0d16]/92 p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.78)] sm:right-6"
                >
                  <p className="relative z-10 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-white/45 uppercase">
                    Speed
                  </p>
                  {SPEED_OPTIONS.map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => handleSpeedChange(rate)}
                      className={cn(
                        "relative z-10 flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-1.5 text-xs transition-colors",
                        playbackRate === rate
                          ? "bg-white font-semibold text-[#06070a]"
                          : "text-white/85 hover:bg-white/12"
                      )}
                    >
                      <span>{rate === 1 ? "Normal (1x)" : `${rate}x`}</span>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            <div className="liquid-glass-dark rounded-3xl px-4 pb-4 pt-3.5 sm:px-6">
              {/* Animated Scrubbing Timeline with Buffered Bar */}
              <div
                ref={timelineRef}
                role="slider"
                tabIndex={0}
                aria-label="Seek timeline"
                aria-valuemin={0}
                aria-valuemax={Math.round(duration)}
                aria-valuenow={Math.round(currentTime)}
                onClick={handleScrub}
                onMouseMove={handleTimelineHover}
                onMouseLeave={() => setHoverTime(null)}
                className="group/bar relative z-10 flex h-5 cursor-pointer items-center"
              >
                {/* Hover Time Preview Pill */}
                {hoverTime && (
                  <div
                    className="pointer-events-none absolute -top-7 -translate-x-1/2 rounded-lg border border-white/20 bg-black/80 px-2 py-0.5 font-mono text-[10px] text-white backdrop-blur-md"
                    style={{ left: `${hoverTime.x}%` }}
                  >
                    {formatTimestamp(hoverTime.time)}
                  </div>
                )}

                <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/18 transition-transform duration-150 group-hover/bar:scale-y-125">
                  {/* Buffered Bar */}
                  <div
                    className="absolute inset-y-0 left-0 rounded-full bg-white/30 transition-[width] duration-200"
                    style={{ width: `${bufferedPct}%` }}
                  />
                  {/* Played Bar */}
                  <div
                    className="absolute inset-y-0 left-0 rounded-full"
                    style={{
                      width: `${progressPct}%`,
                      background: `linear-gradient(90deg, ${item.accentColor}, #ffffff)`,
                    }}
                  />
                </div>

                {/* Scrub Thumb */}
                <span
                  className="pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_12px_rgba(255,255,255,0.7)] transition-transform duration-150 group-hover/bar:scale-125"
                  style={{ left: `${progressPct}%` }}
                />
              </div>

              {/* Control Buttons Row */}
              <div className="relative z-10 mt-2 flex flex-wrap items-center justify-between gap-3">
                {/* Left Transport + Volume + Time */}
                <div className="flex items-center gap-1.5 sm:gap-2.5">
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label={playing ? "Pause" : "Play"}
                    className="tv-focus flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white text-[#06070a] shadow-md transition-transform hover:scale-105 active:scale-95"
                  >
                    {playing ? (
                      <Pause className="h-4.5 w-4.5 fill-[#06070a]" />
                    ) : (
                      <Play className="h-4.5 w-4.5 translate-x-[1px] fill-[#06070a]" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => skip(-10)}
                    aria-label="Skip back 10 seconds"
                    className="tv-focus flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/12 hover:text-white"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => skip(10)}
                    aria-label="Skip forward 10 seconds"
                    className="tv-focus flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/12 hover:text-white"
                  >
                    <RotateCw className="h-4 w-4" />
                  </button>

                  {/* Volume */}
                  <div className="group/vol flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={toggleMute}
                      aria-label={muted ? "Unmute" : "Mute"}
                      className="tv-focus flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/12 hover:text-white"
                    >
                      {muted || volume === 0 ? (
                        <VolumeX className="h-4 w-4" />
                      ) : (
                        <Volume2 className="h-4 w-4" />
                      )}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.02}
                      value={muted ? 0 : volume}
                      onChange={(e) => handleVolumeChange(Number.parseFloat(e.target.value))}
                      aria-label="Volume"
                      className="hidden h-1 w-20 cursor-pointer accent-white sm:block"
                    />
                  </div>

                  {/* Time Readout */}
                  <span className="ml-1 font-mono text-[11px] text-white/75 sm:text-xs">
                    {formatTimestamp(currentTime)}
                    <span className="mx-1 text-white/35">/</span>
                    {formatTimestamp(duration)}
                  </span>
                </div>

                {/* Right Settings Controls */}
                <div className="flex items-center gap-1.5 sm:gap-2">
                  {/* Quality Selector */}
                  <button
                    type="button"
                    onClick={() => setOpenMenu((m) => (m === "quality" ? null : "quality"))}
                    aria-label="Video quality"
                    aria-expanded={openMenu === "quality"}
                    className={cn(
                      "tv-focus inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors",
                      openMenu === "quality"
                        ? "border-white/35 bg-white/18 text-white"
                        : "border-white/15 bg-white/[0.07] text-white/85 hover:bg-white/14"
                    )}
                  >
                    <Settings className="h-3.5 w-3.5" />
                    <span>{activeQualityLabel}</span>
                  </button>

                  {/* Playback Speed Selector */}
                  <button
                    type="button"
                    onClick={() => setOpenMenu((m) => (m === "speed" ? null : "speed"))}
                    aria-label="Playback speed"
                    aria-expanded={openMenu === "speed"}
                    className={cn(
                      "tv-focus inline-flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors",
                      openMenu === "speed"
                        ? "border-white/35 bg-white/18 text-white"
                        : "border-white/15 bg-white/[0.07] text-white/85 hover:bg-white/14"
                    )}
                  >
                    <Gauge className="h-3.5 w-3.5" />
                    <span>{playbackRate}x</span>
                  </button>

                  {/* WebVTT Subtitle Toggle */}
                  <button
                    type="button"
                    onClick={() => setCaptionsEnabled((prev) => !prev)}
                    aria-label={captionsEnabled ? "Disable subtitles" : "Enable subtitles"}
                    title="Subtitles / CC (C)"
                    className={cn(
                      "tv-focus flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition-colors",
                      captionsEnabled
                        ? "border-white/50 bg-white text-[#06070a]"
                        : "border-white/12 bg-white/[0.06] text-white/85 hover:bg-white/14 hover:text-white"
                    )}
                  >
                    <Subtitles className="h-4 w-4" />
                  </button>

                  {/* Fullscreen Toggle */}
                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
                    title="Fullscreen (F)"
                    className="tv-focus flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/12 bg-white/[0.06] text-white/85 transition-colors hover:bg-white/14 hover:text-white"
                  >
                    {isFullscreen ? (
                      <Minimize className="h-4 w-4" />
                    ) : (
                      <Maximize className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Custom Stream URL Modal */}
      <CustomStreamModal
        open={customModalOpen}
        currentUrl={activeStream.url}
        onClose={() => setCustomModalOpen(false)}
        onApplyStream={(stream) => {
          hasAttemptedResumeRef.current = true;
          resetStreamState(stream);
          setActiveStream(stream);
        }}
      />
    </div>
  );
}
