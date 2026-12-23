"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Loader2, Play, Search, Star, X } from "lucide-react";
import type { Genre, MediaItem } from "@/types/media";
import { searchCatalog } from "@/lib/tmdb";
import { useDebounce } from "@/hooks/useDebounce";
import { GlassPill } from "@/components/glass/GlassPill";
import { buildWatchHref } from "@/lib/release";
import { lockBodyScroll } from "@/lib/scroll-lock";
import { cn, formatMatchScore } from "@/lib/utils";

interface SearchOverlayProps {
  open: boolean;
  onClose: () => void;
  allItems: MediaItem[];
  genres: Genre[];
  onSelectItem: (item: MediaItem) => void;
}

export function SearchOverlay({
  open,
  onClose,
  allItems,
  genres,
  onSelectItem,
}: SearchOverlayProps) {
  const [query, setQuery] = useState("");
  const [selectedGenreId, setSelectedGenreId] = useState<number | null>(null);
  const [results, setResults] = useState<MediaItem[]>(allItems);
  const [loading, setLoading] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const debouncedQuery = useDebounce(query, 240);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (open) {
      const unlockScroll = lockBodyScroll();
      const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
      return () => {
        window.clearTimeout(timer);
        unlockScroll();
      };
    }
    return undefined;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let active = true;

    const runSearch = async () => {
      if (!debouncedQuery.trim()) {
        if (active) {
          setResults(allItems);
          setLoading(false);
          setHighlightedIndex(0);
        }
        return;
      }

      setLoading(true);
      const found = await searchCatalog(debouncedQuery, allItems);
      if (active) {
        setResults(found);
        setLoading(false);
        setHighlightedIndex(0);
      }
    };

    runSearch();
    return () => {
      active = false;
    };
  }, [debouncedQuery, allItems, open]);

  const filtered = selectedGenreId
    ? results.filter((item) => item.genres.some((g) => g.id === selectedGenreId))
    : results;

  const scrollResultIntoView = (index: number) => {
    const node = listRef.current?.querySelector<HTMLElement>(`[data-search-idx="${index}"]`);
    node?.scrollIntoView({ block: "nearest" });
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (filtered.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      const next = (highlightedIndex + 1) % filtered.length;
      setHighlightedIndex(next);
      scrollResultIntoView(next);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      const prev = (highlightedIndex - 1 + filtered.length) % filtered.length;
      setHighlightedIndex(prev);
      scrollResultIntoView(prev);
    } else if (event.key === "Enter") {
      const target = filtered[highlightedIndex];
      if (target) {
        event.preventDefault();
        onSelectItem(target);
        onClose();
      }
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="spotlight-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/68 px-3 pt-12 sm:px-6 sm:pt-20"
          style={{
            WebkitBackdropFilter: "blur(16px) saturate(140%)",
            backdropFilter: "blur(16px) saturate(140%)",
          }}
        >
          {/* Subtle Ambient Spotlight Aura (zero blur filter) */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0"
            style={{
              background:
                "radial-gradient(48% 36% at 50% 18%, rgba(56,189,248,0.16) 0%, rgba(99,102,241,0.08) 38%, transparent 72%)",
            }}
          />

          {/* Single-layer glass panel (no nested backdrop-blur so scrolling stays 120fps) */}
          <motion.div
            key="spotlight-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Spotlight search"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={handleKeyDown}
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -18, scale: 0.965 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 340, damping: 32, mass: 0.85 }}
            className="relative flex max-h-[84vh] w-full max-w-3xl flex-col overflow-hidden rounded-[2rem] border border-white/20 bg-gradient-to-b from-[#131826]/94 via-[#0d111c]/95 to-[#0a0d16]/96 shadow-[0_32px_96px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.24),inset_0_-1px_0_rgba(255,255,255,0.06)]"
          >
            {/* Specular Edge Highlight */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent"
            />

            {/* Sleek Pill Search Bar */}
            <div className="relative z-10 px-4 pt-4 pb-3 sm:px-6 sm:pt-5">
              <div className="group flex items-center gap-3 rounded-full border border-white/14 bg-white/[0.065] px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition-[border-color,background-color,box-shadow] duration-200 focus-within:border-white/32 focus-within:bg-white/[0.1] focus-within:shadow-[0_0_0_4px_rgba(255,255,255,0.06),0_12px_32px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.22)] sm:px-5 sm:py-3.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center text-sky-300/90 transition-colors group-focus-within:text-white">
                  {loading ? (
                    <Loader2 className="h-5 w-5 animate-spin text-sky-300" />
                  ) : (
                    <Search className="h-5 w-5" />
                  )}
                </span>

                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search films, series, genres, or open movies…"
                  className="w-full appearance-none border-0 bg-transparent text-[15px] font-medium text-white placeholder:font-normal placeholder:text-white/42 focus:outline-none focus:ring-0 focus-visible:shadow-none sm:text-base"
                />

                <AnimatePresence>
                  {query && (
                    <motion.button
                      key="clear-search"
                      type="button"
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      transition={{ duration: 0.14 }}
                      onClick={() => {
                        setQuery("");
                        inputRef.current?.focus();
                      }}
                      aria-label="Clear search query"
                      className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/12 text-white/75 transition-colors hover:bg-white/24 hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </motion.button>
                  )}
                </AnimatePresence>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close search"
                  className="shrink-0 cursor-pointer rounded-full border border-white/16 bg-white/[0.08] px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider text-white/70 transition-colors hover:border-white/30 hover:bg-white/16 hover:text-white"
                >
                  ESC
                </button>
              </div>
            </div>

            {/* Smooth Genre Filter Pills */}
            <div className="relative z-10 flex flex-wrap items-center gap-1.5 border-b border-white/[0.09] px-4 pb-3.5 pt-1 sm:gap-2 sm:px-6">
              <GlassPill
                active={selectedGenreId === null}
                onClick={() => setSelectedGenreId(null)}
                layoutId="search-genre-pill"
                className="px-3.5 py-1"
              >
                All
              </GlassPill>
              {genres.slice(0, 8).map((genre) => (
                <GlassPill
                  key={genre.id}
                  active={selectedGenreId === genre.id}
                  onClick={() =>
                    setSelectedGenreId((prev) => (prev === genre.id ? null : genre.id))
                  }
                  layoutId="search-genre-pill"
                  className="px-3.5 py-1"
                >
                  {genre.name}
                </GlassPill>
              ))}
            </div>

            {/* High-FPS Results List (no mouseenter re-renders or scroll-fighting) */}
            <div
              ref={listRef}
              className="glass-scrollbar relative z-10 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain p-3 sm:p-4"
            >
              {filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <span className="mb-3 flex h-14 w-14 items-center justify-center rounded-full border border-white/12 bg-white/[0.06] text-white/35">
                    <Search className="h-6 w-6" />
                  </span>
                  <p className="text-sm font-semibold text-white/88">No titles matched</p>
                  <p className="mt-1 text-xs text-white/50">
                    Try another keyword or clear the genre filter.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {filtered.map((item, idx) => {
                    const isHighlighted = idx === highlightedIndex;
                    return (
                      <div
                        key={item.id}
                        data-search-idx={idx}
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          onSelectItem(item);
                          onClose();
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            onSelectItem(item);
                            onClose();
                          }
                        }}
                        className={cn(
                          "group relative flex min-w-0 cursor-pointer items-center gap-2.5 overflow-hidden rounded-2xl border p-2 transition-[background-color,border-color,transform] duration-150 hover:border-white/22 hover:bg-white/[0.09] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/75 sm:gap-3 sm:p-2.5",
                          isHighlighted
                            ? "border-white/24 bg-white/[0.11]"
                            : "border-white/[0.04] bg-white/[0.03]"
                        )}
                      >
                        <div className="relative h-12 w-20 shrink-0 overflow-hidden rounded-xl bg-white/[0.04] ring-1 ring-white/14 sm:h-14 sm:w-24">
                          <img
                            src={item.backdropUrl}
                            alt={item.title}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover"
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <h3 className="truncate text-sm font-semibold text-white">
                              {item.title}
                            </h3>
                            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-black/45 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                              <Star className="h-2.5 w-2.5 fill-amber-300" />
                              {item.rating.toFixed(1)}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-[11px] text-white/58">
                            <span className="font-semibold text-emerald-300">
                              {formatMatchScore(item.rating)}%
                            </span>{" "}
                            · {item.releaseYear} · {item.mediaType === "tv" ? "Series" : "Film"}
                          </p>
                          <p className="truncate text-[10px] text-white/44">
                            {item.genres.map((g) => g.name).join(", ")}
                          </p>
                        </div>

                        <Link
                          href={buildWatchHref(item)}
                          onClick={(e) => {
                            e.stopPropagation();
                            onClose();
                          }}
                          aria-label={`Play ${item.title}`}
                          className="tv-focus flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-[#06070a] shadow-md opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-visible:opacity-100 max-md:opacity-100"
                        >
                          <Play className="h-3.5 w-3.5 translate-x-[1px] fill-[#06070a]" />
                        </Link>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer Keyboard Hint */}
            <div className="relative z-10 flex items-center justify-between border-t border-white/[0.09] bg-black/25 px-5 py-2.5 text-[11px] text-white/48 sm:px-6">
              <span>
                {filtered.length} title{filtered.length === 1 ? "" : "s"}
                {query.trim() ? ` for “${query.trim()}”` : ""}
              </span>
              <div className="hidden items-center gap-3 sm:flex">
                <span>↑↓ Navigate</span>
                <span>↵ Open Details</span>
                <span>Esc Close</span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
