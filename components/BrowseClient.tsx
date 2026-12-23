"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Filter,
  Globe2,
  Loader2,
  PlayCircle,
  RotateCcw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import type { DiscoverFilters, MediaItem, RegionCode, WatchProvider } from "@/types/media";
import { AmbientGlow } from "@/components/glass/AmbientGlow";
import { CatalogCard } from "@/components/CatalogCard";
import { DetailModal } from "@/components/DetailModal";
import { ProviderLogo } from "@/components/ProviderLogo";
import { Footer } from "@/components/Footer";
import { discoverByFilters, fetchWatchProviders } from "@/lib/tmdb";
import { LANGUAGE_OPTIONS, SUPPORTED_REGIONS, isValidRegion } from "@/lib/providers";
import { MOCK_CATALOG_ITEMS, MOCK_GENRES } from "@/lib/mock-data";
import { useMyList } from "@/hooks/useMyList";
import { useRegion } from "@/hooks/useRegion";
import { lockBodyScroll } from "@/lib/scroll-lock";
import { cn } from "@/lib/utils";

const YEAR_OPTIONS = [
  null,
  2026,
  2025,
  2024,
  2023,
  2022,
  2020,
  2018,
  2015,
  2012,
  2008,
];

const GLASS_SELECT_CLASS =
  "tv-focus w-full cursor-pointer rounded-2xl border border-white/18 bg-white/[0.08] px-3 py-2 text-xs text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition-colors duration-150 hover:border-white/30 hover:bg-white/[0.12] focus:border-sky-300/65 focus:outline-none";

export function BrowseClient() {
  const searchParams = useSearchParams();
  const { region: savedRegion, setRegion: persistRegion } = useRegion();
  const { isInList, toggleItem } = useMyList();

  const paramRegion = searchParams.get("region");
  const paramProviders = searchParams.get("providers");

  const [overrideRegion, setOverrideRegion] = useState<RegionCode | null>(null);
  const region: RegionCode =
    overrideRegion ?? (isValidRegion(paramRegion) ? paramRegion : savedRegion);
  const [providers, setProviders] = useState<WatchProvider[]>([]);
  const [providerIds, setProviderIds] = useState<number[]>(() =>
    paramProviders
      ? paramProviders
          .split(/[|,]/)
          .map((s) => Number.parseInt(s, 10))
          .filter((n) => Number.isFinite(n) && n > 0)
      : []
  );
  const [mediaType, setMediaType] = useState<DiscoverFilters["mediaType"]>("all");
  const [genreId, setGenreId] = useState<number | null>(null);
  const [year, setYear] = useState<number | null>(null);
  const [language, setLanguage] = useState<string>("all");
  const [sortBy, setSortBy] = useState<DiscoverFilters["sortBy"]>("popularity");

  const [items, setItems] = useState<MediaItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const [source, setSource] = useState<"tmdb" | "mock">("mock");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MediaItem | null>(null);

  const contentScrollRef = useRef<HTMLElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  // Load regional OTT providers
  useEffect(() => {
    let active = true;
    fetchWatchProviders(region).then((list) => {
      if (active) setProviders(list);
    });
    return () => {
      active = false;
    };
  }, [region]);

  // Load page 1 whenever filters change
  useEffect(() => {
    let active = true;
    let settled = false;
    const frame = window.requestAnimationFrame(() => {
      if (active && !settled) setLoading(true);
    });

    discoverByFilters(
      { region, providerIds, mediaType, genreId, year, language, sortBy, page: 1 },
      MOCK_CATALOG_ITEMS
    )
      .then((res) => {
        settled = true;
        window.cancelAnimationFrame(frame);
        if (!active) return;
        setItems(res.items);
        setPage(1);
        setTotalPages(res.totalPages);
        setTotalResults(res.totalResults);
        setSource(res.source);
        setLoading(false);
        // Reset only the right content pane back to top when filters change
        contentScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
      })
      .catch(() => {
        settled = true;
        window.cancelAnimationFrame(frame);
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      window.cancelAnimationFrame(frame);
    };
  }, [region, providerIds, mediaType, genreId, year, language, sortBy]);

  // Load next page for infinite scroll
  const loadNextPage = useCallback(async () => {
    if (loading || loadingMore || page >= totalPages) return;
    setLoadingMore(true);
    const nextPage = page + 1;
    try {
      const res = await discoverByFilters(
        { region, providerIds, mediaType, genreId, year, language, sortBy, page: nextPage },
        MOCK_CATALOG_ITEMS
      );
      setItems((prev) => {
        const seen = new Set(prev.map((i) => i.id));
        const extras = res.items.filter((i) => !seen.has(i.id));
        return [...prev, ...extras];
      });
      setPage(nextPage);
      setTotalPages(res.totalPages);
    } finally {
      setLoadingMore(false);
    }
  }, [genreId, language, loading, loadingMore, mediaType, page, providerIds, region, sortBy, totalPages, year]);

  // Use the independent right scroll pane as IntersectionObserver root on desktop
  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;

    const isDesktop = window.matchMedia("(min-width: 1024px)").matches;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          loadNextPage();
        }
      },
      {
        root: isDesktop ? contentScrollRef.current : null,
        rootMargin: "320px",
      }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [loadNextPage]);

  useEffect(() => {
    if (!mobileDrawerOpen) return;
    const unlockScroll = lockBodyScroll();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      unlockScroll();
    };
  }, [mobileDrawerOpen]);

  const toggleProvider = (id: number) => {
    setProviderIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const resetFilters = () => {
    setProviderIds([]);
    setMediaType("all");
    setGenreId(null);
    setYear(null);
    setLanguage("all");
    setSortBy("popularity");
  };

  const activeFilterCount =
    providerIds.length +
    (mediaType !== "all" ? 1 : 0) +
    (genreId !== null ? 1 : 0) +
    (year !== null ? 1 : 0) +
    (language !== "all" ? 1 : 0);

  const filterPanelContent = (
    <div className="space-y-6 pb-2">
      {/* Header + Reset */}
      <div className="flex items-center justify-between border-b border-white/12 pb-3.5">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <span className="flex h-7 w-7 items-center justify-center rounded-xl border border-sky-300/30 bg-sky-400/15 text-sky-200">
            <Filter className="h-3.5 w-3.5" />
          </span>
          <span>Filters</span>
          {activeFilterCount > 0 && (
            <span className="rounded-full border border-sky-300/35 bg-sky-400/20 px-2 py-0.5 text-[10px] font-semibold text-sky-100">
              {activeFilterCount}
            </span>
          )}
        </div>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={resetFilters}
            className="tv-focus inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/14 bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium text-white/75 hover:border-white/28 hover:bg-white/[0.14] hover:text-white"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        )}
      </div>

      {/* Region */}
      <div>
        <label className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-white/60 uppercase">
          <Globe2 className="h-3.5 w-3.5 text-sky-300" />
          Region
        </label>
        <select
          value={region}
          onChange={(e) => {
            const next = e.target.value as RegionCode;
            setOverrideRegion(next);
            persistRegion(next);
            setProviderIds([]);
          }}
          className={GLASS_SELECT_CLASS}
        >
          {SUPPORTED_REGIONS.map((opt) => (
            <option key={opt.code} value={opt.code} className="bg-[#0b0e16]">
              {opt.flag} · {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Type */}
      <div>
        <p className="mb-2 text-[11px] font-semibold tracking-wider text-white/60 uppercase">
          Type
        </p>
        <div className="grid grid-cols-3 gap-1 rounded-2xl border border-white/16 bg-white/[0.06] p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
          {(
            [
              { id: "all", label: "All" },
              { id: "movie", label: "Movies" },
              { id: "tv", label: "TV" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setMediaType(opt.id)}
              className={cn(
                "tv-focus cursor-pointer rounded-xl py-1.5 text-[11px] font-medium transition-colors duration-200",
                mediaType === opt.id
                  ? "bg-white font-semibold text-[#06070a] shadow-[0_4px_14px_rgba(255,255,255,0.22)]"
                  : "text-white/75 hover:bg-white/[0.08] hover:text-white"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sort */}
      <div>
        <label className="mb-2 block text-[11px] font-semibold tracking-wider text-white/60 uppercase">
          Sort By
        </label>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as DiscoverFilters["sortBy"])}
          className={GLASS_SELECT_CLASS}
        >
          <option value="popularity" className="bg-[#0b0e16]">Popularity</option>
          <option value="rating" className="bg-[#0b0e16]">Top Rated</option>
          <option value="newest" className="bg-[#0b0e16]">Newest</option>
        </select>
      </div>

      {/* Release Year & Language */}
      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="mb-1.5 block text-[11px] font-semibold tracking-wider text-white/60 uppercase">
            Year
          </label>
          <select
            value={year ?? ""}
            onChange={(e) => setYear(e.target.value ? Number(e.target.value) : null)}
            className={cn(GLASS_SELECT_CLASS, "rounded-xl px-2.5")}
          >
            {YEAR_OPTIONS.map((y) => (
              <option key={y ?? "any"} value={y ?? ""} className="bg-[#0b0e16]">
                {y ?? "Any Year"}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-semibold tracking-wider text-white/60 uppercase">
            Language
          </label>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className={cn(GLASS_SELECT_CLASS, "rounded-xl px-2.5")}
          >
            {LANGUAGE_OPTIONS.map((lang) => (
              <option key={lang.code} value={lang.code} className="bg-[#0b0e16]">
                {lang.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Genres */}
      <div>
        <p className="mb-2 text-[11px] font-semibold tracking-wider text-white/60 uppercase">
          Genre
        </p>
        <div className="flex flex-wrap gap-1.5">
          {MOCK_GENRES.map((genre) => {
            const active = genreId === genre.id;
            return (
              <button
                key={genre.id}
                type="button"
                onClick={() => setGenreId((prev) => (prev === genre.id ? null : genre.id))}
                className={cn(
                  "tv-focus cursor-pointer rounded-full border px-3 py-1 text-[11px] font-medium transition-colors duration-150",
                  active
                    ? "border-white bg-white text-[#06070a] shadow-[0_4px_14px_rgba(255,255,255,0.22)]"
                    : "border-white/14 bg-white/[0.07] text-white/80 hover:border-white/28 hover:bg-white/[0.15] hover:text-white"
                )}
              >
                {genre.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Streaming Services Multi-Select (scrolls smoothly as part of the single glass pane) */}
      <div>
        <p className="mb-2 text-[11px] font-semibold tracking-wider text-white/60 uppercase">
          Streaming Services ({providerIds.length || "All"})
        </p>
        <div className="space-y-1.5">
          {providers.map((provider) => {
            const checked = providerIds.includes(provider.providerId);
            return (
              <label
                key={provider.providerId}
                className={cn(
                  "tv-focus flex cursor-pointer items-center gap-2.5 rounded-2xl border px-2.5 py-2 transition-colors duration-150",
                  checked
                    ? "border-sky-300/55 bg-sky-400/16 text-white shadow-[0_4px_18px_rgba(56,189,248,0.18),inset_0_1px_0_rgba(255,255,255,0.2)]"
                    : "border-white/12 bg-white/[0.055] text-white/80 hover:border-white/26 hover:bg-white/[0.11] hover:text-white"
                )}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleProvider(provider.providerId)}
                  className="sr-only"
                />
                <ProviderLogo provider={provider} size="sm" />
                <span className="min-w-0 flex-1 truncate text-xs font-medium">
                  {provider.displayName}
                </span>
                <span
                  className={cn(
                    "flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border",
                    checked
                      ? "border-white bg-white text-[#06070a]"
                      : "border-white/28 bg-white/[0.06]"
                  )}
                >
                  {checked && <Check className="h-3 w-3 stroke-[3]" />}
                </span>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#05070d] text-white lg:flex lg:h-screen lg:flex-col lg:overflow-hidden">
      {/* Lush Zero-Blur Radial Orbs Shining Through Frosted Liquid Glass Panes */}
      <AmbientGlow accentColor="#38bdf8" secondaryAccent="#8b5cf6" />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div
          className="absolute bottom-[-18vh] left-[-6vw] h-[72vh] w-[42vw]"
          style={{
            background:
              "radial-gradient(closest-side, rgba(168,85,247,0.24) 0%, rgba(56,189,248,0.12) 45%, transparent 100%)",
          }}
        />
        <div
          className="absolute top-[28vh] left-[4vw] h-[52vh] w-[28vw]"
          style={{
            background:
              "radial-gradient(closest-side, rgba(14,165,233,0.26) 0%, rgba(99,102,241,0.1) 55%, transparent 100%)",
          }}
        />
        <div
          className="absolute right-[4vw] bottom-[-14vh] h-[60vh] w-[46vw]"
          style={{
            background:
              "radial-gradient(closest-side, rgba(16,185,129,0.12) 0%, rgba(56,189,248,0.08) 50%, transparent 100%)",
          }}
        />
      </div>

      {/* Top Frosted-Glass Bar (pinned at top) */}
      <header className="sticky top-0 z-30 flex shrink-0 justify-center px-4 pb-2 pt-4 sm:px-6 sm:pt-5 lg:static">
        <div
          className="flex w-full max-w-[1600px] items-center justify-between rounded-full border border-white/18 bg-white/[0.075] px-3 py-2 shadow-[0_14px_42px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.24)] sm:px-5"
          style={{
            WebkitBackdropFilter: "blur(20px) saturate(165%)",
            backdropFilter: "blur(20px) saturate(165%)",
          }}
        >
          <Link
            href="/"
            className="tv-focus inline-flex items-center gap-2 rounded-full px-2.5 py-1.5 text-xs font-medium text-white/85 hover:bg-white/12 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Back to Home</span>
          </Link>

          <div className="flex items-center gap-2">
            <PlayCircle className="h-4.5 w-4.5 text-white" />
            <span className="text-xs font-bold tracking-[0.2em]">AETHER BROWSE</span>
          </div>

          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            className="tv-focus glass-pill-control inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-white lg:hidden"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-sky-300" />
            Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ""}
          </button>

          <span className="hidden text-[11px] text-white/60 lg:inline">
            {totalResults.toLocaleString()} title{totalResults === 1 ? "" : "s"} ·{" "}
            {source === "tmdb" ? "Live Catalog" : "Showcase Mode"}
          </span>
        </div>
      </header>

      {/* Dual-Pane Workspace: Independent Smooth Scroll on Desktop */}
      <main className="relative z-10 mx-auto w-full max-w-[1600px] px-5 pb-14 pt-4 sm:px-8 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col lg:overflow-hidden lg:px-6 lg:pb-5 lg:pt-3">
        <div className="grid gap-6 lg:min-h-0 lg:flex-1 lg:grid-cols-[310px_1fr] lg:gap-7">
          {/* LEFT PANE: Independently Scrollable Liquid Glass Filter Sidebar (single blur layer) */}
          <aside className="hidden lg:flex lg:h-full lg:min-h-0 lg:flex-col">
            <div
              className="glass-scrollbar relative min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-[1.85rem] border border-white/22 bg-gradient-to-b from-white/[0.11] via-white/[0.06] to-white/[0.04] p-5 shadow-[0_24px_70px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(255,255,255,0.32),inset_0_-1px_0_rgba(255,255,255,0.08)]"
              style={{
                WebkitBackdropFilter: "blur(22px) saturate(165%)",
                backdropFilter: "blur(22px) saturate(165%)",
              }}
            >
              {/* Soft inner top specular sheen */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/45 to-transparent"
              />
              {filterPanelContent}
            </div>
          </aside>

          {/* RIGHT PANE: Independently Scrollable Content Section */}
          <section
            ref={contentScrollRef}
            aria-label="Catalog results"
            className="glass-scrollbar min-w-0 lg:h-full lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain lg:pr-2 lg:pb-4"
          >
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3 pt-1">
              <div>
                <h1 className="text-2xl font-bold tracking-[-0.03em] text-white sm:text-3xl">
                  Universal Catalog
                </h1>
                <p className="mt-1 text-xs text-white/60 sm:text-sm">
                  Multi-app discovery across Netflix, Prime Video, JioHotstar, Apple TV+, SonyLIV,
                  ZEE5, Crunchyroll, Disney+, Max, and more ({region}).
                </p>
              </div>
              {providerIds.length > 0 && (
                <span className="rounded-full border border-sky-300/35 bg-sky-400/14 px-3 py-1 font-mono text-[10px] text-sky-200">
                  with_watch_providers={providerIds.join("|")}
                </span>
              )}
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-28 text-white/65">
                <Loader2 className="mr-2 h-5 w-5 animate-spin text-sky-300" />
                Loading catalog…
              </div>
            ) : items.length === 0 ? (
              <div
                className="rounded-3xl border border-white/16 bg-white/[0.06] p-12 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]"
                style={{
                  WebkitBackdropFilter: "blur(32px) saturate(180%)",
                  backdropFilter: "blur(32px) saturate(180%)",
                }}
              >
                <p className="text-base font-semibold text-white">No titles match these filters</p>
                <p className="mt-1 text-xs text-white/60">
                  Try widening your year, language, genre, or streaming service selections.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="tv-focus mt-5 cursor-pointer rounded-full bg-white px-5 py-2 text-xs font-semibold text-[#06070a]"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                  {items.map((item) => (
                    <div key={`browse-${item.id}`} className="[contain:layout_style]">
                      <CatalogCard
                        item={item}
                        variant="landscape"
                        isInList={isInList(item.id)}
                        onToggleList={toggleItem}
                        onOpenDetails={setSelectedItem}
                        className="w-full"
                      />
                    </div>
                  ))}
                </div>

                {/* Infinite Scroll Sentinel */}
                <div ref={sentinelRef} className="mt-8 flex flex-col items-center gap-3 pb-6">
                  {loadingMore && (
                    <span className="inline-flex items-center gap-2 text-xs text-white/65">
                      <Loader2 className="h-4 w-4 animate-spin text-sky-300" />
                      Loading page {page + 1}…
                    </span>
                  )}
                  {!loadingMore && page < totalPages && (
                    <button
                      type="button"
                      onClick={loadNextPage}
                      className="glass-pill-control tv-focus cursor-pointer rounded-full px-5 py-2 text-xs font-medium text-white"
                    >
                      Load More (Page {page + 1} of {totalPages})
                    </button>
                  )}
                </div>
              </>
            )}

            {/* Desktop Footer tucked inside the scrollable right content pane */}
            <div className="hidden lg:block">
              <Footer />
            </div>
          </section>
        </div>
      </main>

      {/* Mobile Footer below catalog */}
      <div className="lg:hidden">
        <Footer />
      </div>

      {/* Mobile Frosted Liquid Glass Filter Drawer */}
      {mobileDrawerOpen && (
        <div
          onClick={() => setMobileDrawerOpen(false)}
          className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-2xl lg:hidden"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Filter Catalog"
            onClick={(e) => e.stopPropagation()}
            className="glass-scrollbar h-full w-full max-w-xs overflow-y-auto overscroll-contain border-l border-white/22 bg-gradient-to-b from-[#111726]/90 via-[#0c111e]/88 to-[#090d16]/90 p-5 shadow-[0_24px_80px_rgba(0,0,0,0.72),inset_1px_0_0_rgba(255,255,255,0.22)]"
            style={{
              WebkitBackdropFilter: "blur(22px) saturate(165%)",
              backdropFilter: "blur(22px) saturate(165%)",
            }}
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm font-semibold text-white">Filter Catalog</span>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close filters"
                className="tv-focus cursor-pointer rounded-full border border-white/15 bg-white/[0.08] p-1.5 text-white/80 hover:bg-white/16 hover:text-white"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
            {filterPanelContent}
          </div>
        </div>
      )}

      <DetailModal
        item={selectedItem}
        region={region}
        onClose={() => setSelectedItem(null)}
        isInList={isInList}
        onToggleList={toggleItem}
        onSelectSimilar={(sim) => setSelectedItem(sim)}
      />
    </div>
  );
}
