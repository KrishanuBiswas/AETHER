"use client";

import { useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ExternalLink, Film, Info, ShieldCheck, Tv, X } from "lucide-react";
import { lockBodyScroll } from "@/lib/scroll-lock";

interface AboutLegalModalProps {
  open: boolean;
  onClose: () => void;
}

export function AboutLegalModal({ open, onClose }: AboutLegalModalProps) {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const unlockScroll = lockBodyScroll();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      unlockScroll();
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="about-legal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-4 backdrop-blur-2xl"
        >
          <motion.div
            key="about-legal-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="About and Legal Disclaimer"
            onClick={(e) => e.stopPropagation()}
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 12 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            className="glass-scrollbar liquid-glass-dark max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-6 sm:p-8"
          >
            <div className="relative z-10 flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.08] text-sky-300">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-lg font-semibold tracking-tight text-white">
                    About &amp; Legal Notice
                  </h2>
                  <p className="text-xs text-white/55">
                    Non-Commercial Educational Portfolio Project
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close About and Legal modal"
                className="tv-focus cursor-pointer rounded-full p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative z-10 mt-6 space-y-5 text-xs leading-relaxed text-white/75 sm:text-sm">
              {/* TMDB Attribution Block */}
              <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-4 sm:p-5">
                <a
                  href="https://www.themoviedb.org/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block"
                >
                  <img
                    src="/tmdb-logo.svg"
                    alt="The Movie Database (TMDB)"
                    className="h-4 w-auto"
                  />
                </a>
                <p className="mt-3 font-medium text-white/90">
                  This product uses the TMDB API but is not endorsed or certified by TMDB.
                </p>
                <p className="mt-1.5 text-xs text-white/60">
                  All movie &amp; TV metadata, ratings, cast portraits, trailers, and artwork
                  references are retrieved strictly for non-commercial portfolio demonstration in
                  compliance with{" "}
                  <a
                    href="https://www.themoviedb.org/about/logos-attribution"
                    target="_blank"
                    rel="noreferrer"
                    className="text-sky-300 underline decoration-sky-300/35 underline-offset-2 hover:text-sky-200"
                  >
                    TMDB Logo &amp; Attribution Guidelines
                  </a>
                  .
                </p>
              </div>

              {/* JustWatch Availability Credit */}
              <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <Tv className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                <div>
                  <h3 className="text-xs font-semibold text-white">
                    Streaming Availability (JustWatch)
                  </h3>
                  <p className="mt-1 text-xs text-white/65">
                    Streaming availability data provided by{" "}
                    <a
                      href="https://www.justwatch.com/"
                      target="_blank"
                      rel="noreferrer"
                      className="text-white/90 underline decoration-white/25 underline-offset-2 hover:text-white"
                    >
                      JustWatch
                    </a>{" "}
                    via TMDB. Platform logos and deep links direct viewers to official licensed
                    streaming services in their selected region.
                  </p>
                </div>
              </div>

              {/* Trailers & Open HLS Test Streams */}
              <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <Film className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                <div>
                  <h3 className="text-xs font-semibold text-white">
                    Trailers &amp; Legal Open-Source Video Streams
                  </h3>
                  <p className="mt-1 text-xs text-white/65">
                    AETHER does <strong>not</strong> host, stream, or redistribute copyrighted movies
                    or TV episodes. Embedded trailers use official privacy-enhanced YouTube players,
                    and the built-in <code className="font-mono text-sky-200">hls.js</code> player
                    demonstrates adaptive bitrate playback exclusively using legal, royalty-free
                    test streams from{" "}
                    <a
                      href="https://test-streams.mux.dev/"
                      target="_blank"
                      rel="noreferrer"
                      className="text-white/90 underline decoration-white/25 underline-offset-2"
                    >
                      Mux Open Test Streams
                    </a>{" "}
                    (CC-BY Blender Foundation) and{" "}
                    <a
                      href="https://developer.apple.com/streaming/examples/"
                      target="_blank"
                      rel="noreferrer"
                      className="text-white/90 underline decoration-white/25 underline-offset-2"
                    >
                      Apple Developer HLS Examples
                    </a>
                    .
                  </p>
                </div>
              </div>

              {/* Non-commercial note */}
              <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
                <p className="text-xs text-white/65">
                  Built strictly as an <strong className="text-white/90">educational and
                  non-commercial</strong> software engineering portfolio project showcasing Next.js,
                  Tailwind CSS, Motion, <code className="font-mono">hls.js</code>, PWA, Capacitor
                  Android/TV, and Tauri v2 desktop architecture.
                </p>
              </div>
            </div>

            <div className="relative z-10 mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
              <a
                href="https://www.themoviedb.org/about/logos-attribution"
                target="_blank"
                rel="noreferrer"
                className="tv-focus inline-flex items-center gap-1.5 rounded-full text-xs text-white/65 hover:text-white"
              >
                TMDB Attribution Policy
                <ExternalLink className="h-3 w-3" />
              </a>
              <button
                type="button"
                onClick={onClose}
                className="tv-focus cursor-pointer rounded-full bg-white px-5 py-2 text-xs font-semibold text-[#06070a]"
              >
                Close
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
