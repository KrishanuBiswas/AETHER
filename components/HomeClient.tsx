"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Bookmark, Compass, Play, X } from "lucide-react";
import type { HomeCatalog, MediaItem, RegionCode } from "@/types/media";
import { AmbientGlow } from "@/components/glass/AmbientGlow";
import { GlassNavbar, type NavSection } from "@/components/glass/GlassNavbar";
import { HeroBanner } from "@/components/HeroBanner";
import { StreamingHubsBar } from "@/components/StreamingHubsBar";
import { MediaRow } from "@/components/MediaRow";
import { CatalogCard } from "@/components/CatalogCard";
import { TopTenRow } from "@/components/TopTenRow";
import { ContinueWatchingRow } from "@/components/ContinueWatchingRow";
import { SearchOverlay } from "@/components/SearchOverlay";
import { DetailModal } from "@/components/DetailModal";
import { TmdbBanner } from "@/components/TmdbBanner";
import { Footer } from "@/components/Footer";
import { useMyList } from "@/hooks/useMyList";
import { useContinueWatching } from "@/hooks/useContinueWatching";
import { useRegion } from "@/hooks/useRegion";
import { useKeyboardShortcut } from "@/hooks/useKeyboardShortcut";
import { discoverByFilters, getHomeCatalog, pickLatestReleased } from "@/lib/tmdb";

interface HomeClientProps {
  initialCatalog: HomeCatalog;
}

export function HomeClient({ initialCatalog }: HomeClientProps) {
  const { region, setRegion } = useRegion();
  const [catalog, setCatalog] = useState<HomeCatalog>(initialCatalog);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [selectedProviderIds, setSelectedProviderIds] = useState<number[]>([]);
  const [filteredItems, setFilteredItems] = useState<MediaItem[] | null>(null);
  const [filterLoading, setFilterLoading] = useState(false);

  const [heroIndex, setHeroIndex] = useState(0);
  const [activeSection, setActiveSection] = useState<NavSection>("home");
  const [searchOpen, setSearchOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MediaItem | null>(null);
  const [hoveredAmbient, setHoveredAmbient] = useState<{ primary: string; secondary: string } | null>(
    null
  );

  const { myList, isInList, toggleItem } = useMyList();
  const { entries: continueEntries, removeEntry } = useContinueWatching();

  // Refresh catalog whenever region changes from initial build region
  useEffect(() => {
    if (region === catalog.region) return;
    let active = true;
    let settled = false;
    const frame = window.requestAnimationFrame(() => {
      if (active && !settled) setCatalogLoading(true);
    });
    getHomeCatalog(region)
      .then((next) => {
        settled = true;
        window.cancelAnimationFrame(frame);
        if (active) {
          setCatalog(next);
          setSelectedProviderIds([]);
          setFilteredItems(null);
          setHeroIndex(0);
          setCatalogLoading(false);
        }
      })
      .catch(() => {
        settled = true;
        window.cancelAnimationFrame(frame);
        if (active) setCatalogLoading(false);
      });
    return () => {
      active = false;
      window.cancelAnimationFrame(frame);
    };
  }, [region, catalog.region]);

  // Query multi-select providers with pipe-separated IDs (e.g., 8|119|122)
  useEffect(() => {
    if (selectedProviderIds.length === 0) return;
    let active = true;
    let settled = false;
    const frame = window.requestAnimationFrame(() => {
      if (active && !settled) setFilterLoading(true);
    });
    discoverByFilters(
      {
        region,
        providerIds: selectedProviderIds,
        mediaType: "all",
        genreId: null,
        year: null,
        language: "all",
        sortBy: "popularity",
        page: 1,
      },
      catalog.allItems
    )
      .then((res) => {
        settled = true;
        window.cancelAnimationFrame(frame);
        if (active) {
          setFilteredItems(res.items);
          setHeroIndex(0);
          setFilterLoading(false);
        }
      })
      .catch(() => {
        settled = true;
        window.cancelAnimationFrame(frame);
        if (active) setFilterLoading(false);
      });
    return () => {
      active = false;
      window.cancelAnimationFrame(frame);
    };
  }, [selectedProviderIds, region, catalog.allItems]);

  const isFiltering = selectedProviderIds.length > 0;
  const activeProviders = useMemo(
    () =>
      selectedProviderIds
        .map((id) => catalog.providers.find((p) => p.providerId === id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p)),
    [selectedProviderIds, catalog.providers]
  );

  const visibleItems = useMemo(
    () => (isFiltering ? (filteredItems ?? []) : catalog.allItems),
    [isFiltering, filteredItems, catalog.allItems]
  );
  const heroItems = useMemo(() => {
    if (isFiltering && visibleItems.length > 0) return pickLatestReleased(visibleItems, 5);
    return catalog.heroItems.length >= 5
      ? catalog.heroItems.slice(0, 5)
      : pickLatestReleased(catalog.allItems, 5);
  }, [isFiltering, visibleItems, catalog.heroItems, catalog.allItems]);

  const safeHeroIndex = heroItems.length > 0 ? heroIndex % heroItems.length : 0;
  const activeHero = heroItems[safeHeroIndex];

  const ambient = hoveredAmbient ?? {
    primary:
      activeProviders[0]?.accentColor ?? activeHero?.accentColor ?? "#38bdf8",
    secondary: activeHero?.secondaryAccent ?? "#6366f1",
  };

  const handleHeroChange = useCallback((index: number) => {
    setHeroIndex(index);
    setHoveredAmbient(null);
  }, []);

  const handleHoverAccent = useCallback((primary: string, secondary: string) => {
    setHoveredAmbient({ primary, secondary });
  }, []);

  const handleToggleProvider = useCallback((providerId: number) => {
    setHoveredAmbient(null);
    setHeroIndex(0);
    setSelectedProviderIds((prev) => {
      if (prev.length === 1 && prev[0] === providerId) {
        setFilteredItems(null);
        return [];
      }
      return [providerId];
    });
  }, []);

  const handleClearProviders = useCallback(() => {
    setSelectedProviderIds([]);
    setFilteredItems(null);
    setHoveredAmbient(null);
    setHeroIndex(0);
  }, []);

  const handleChangeRegion = useCallback(
    (nextRegion: RegionCode) => {
      setRegion(nextRegion);
    },
    [setRegion]
  );

  useKeyboardShortcut(
    "k",
    (e) => {
      e.preventDefault();
      setSearchOpen((prev) => !prev);
    },
    { metaOrCtrl: true }
  );

  useKeyboardShortcut(
    "Escape",
    () => {
      if (searchOpen) setSearchOpen(false);
      else if (selectedItem) setSelectedItem(null);
    },
    { enabled: searchOpen || Boolean(selectedItem) }
  );

  const handleSelectSection = useCallback((section: NavSection) => {
    setActiveSection(section);
    if (section === "home") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const targetMap: Record<Exclude<NavSection, "home">, string> = {
      originals: "originals-row",
      movies: "action-row",
      tv: "tv-row",
      mylist: "my-list-row",
    };
    const el = document.getElementById(targetMap[section]);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const filteredMovies = visibleItems.filter((i) => i.mediaType === "movie");
  const filteredTv = visibleItems.filter((i) => i.mediaType === "tv");
  const filteredTopRated = [...visibleItems].sort((a, b) => b.rating - a.rating);
  const filteredRecent = [...visibleItems].sort((a, b) => b.releaseYear - a.releaseYear);

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#06070a] pb-24 sm:pb-28">
      <AmbientGlow accentColor={ambient.primary} secondaryAccent={ambient.secondary} />

      <GlassNavbar
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        onOpenSearch={() => setSearchOpen(true)}
        myListCount={myList.length}
      />

      {/* Top Glassmorphic Debug / Missing-Key Warning Banner */}
      {catalog.source === "mock" && (
        <div className="pointer-events-none fixed inset-x-0 top-[4.6rem] z-30 sm:top-[5.1rem]">
          <TmdbBanner warning={catalog.warning} />
        </div>
      )}

      {/* Full-Bleed Cinematic Hero with Provider Badge */}
      <HeroBanner
        items={heroItems}
        activeIndex={safeHeroIndex}
        providers={catalog.providers}
        onChangeIndex={handleHeroChange}
        isInList={isInList}
        onToggleList={toggleItem}
        onOpenDetails={setSelectedItem}
      />

      {/* Locked Bottom Floating Streaming Hubs Dock */}
      <StreamingHubsBar
        region={region}
        onChangeRegion={handleChangeRegion}
        providers={catalog.providers}
        selectedProviderIds={selectedProviderIds}
        onToggleProvider={handleToggleProvider}
        onClearProviders={handleClearProviders}
        loading={catalogLoading || filterLoading}
      />

      {/* Main High-Density Discovery Rows */}
      <main className="relative z-10 space-y-2 pb-10">
        {/* Active Multi-Select Provider Filter Header */}
        {isFiltering && (
          <section className="mx-auto max-w-[1440px] px-6 pt-4 sm:px-10 lg:px-14">
            <div className="liquid-glass-dark flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs">
              <div className="relative z-10 flex flex-wrap items-center gap-2">
                <span className="text-white/60">Filtering by:</span>
                {activeProviders.map((p) => (
                  <button
                    key={p.providerId}
                    type="button"
                    onClick={() => handleToggleProvider(p.providerId)}
                    className="tv-focus inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 font-medium text-white hover:bg-white/20"
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: p.accentColor }}
                    />
                    {p.displayName}
                    <X className="h-3 w-3 opacity-70" />
                  </button>
                ))}
                <span className="text-white/45">
                  · {visibleItems.length} title{visibleItems.length === 1 ? "" : "s"}
                </span>
              </div>
              <div className="relative z-10 flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleClearProviders}
                  className="tv-focus cursor-pointer rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[11px] font-medium text-white/80 hover:bg-white/14 hover:text-white"
                >
                  Clear All
                </button>
                <Link
                  href={`/browse/?region=${region}&providers=${selectedProviderIds.join("|")}`}
                  className="tv-focus inline-flex items-center gap-1 rounded-full bg-white px-3.5 py-1 text-[11px] font-semibold text-[#06070a]"
                >
                  <Compass className="h-3 w-3" />
                  Open in /browse
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* Continue Watching (LocalStorage persisted) */}
        <ContinueWatchingRow
          entries={continueEntries}
          onRemove={removeEntry}
          onHoverAccent={handleHoverAccent}
        />

        {/* My List */}
        {myList.length > 0 && !isFiltering && (
          <MediaRow
            id="my-list-row"
            title="My List"
            subtitle="Saved titles on this device"
            badge={`${myList.length}`}
          >
            {myList.map((item) => (
              <CatalogCard
                key={`mylist-${item.id}`}
                item={item}
                variant="landscape"
                isInList={true}
                onToggleList={toggleItem}
                onOpenDetails={setSelectedItem}
                onHoverAccent={handleHoverAccent}
              />
            ))}
          </MediaRow>
        )}

        {isFiltering ? (
          visibleItems.length === 0 && !filterLoading ? (
            <section className="mx-auto max-w-[1440px] px-6 py-10 sm:px-10 lg:px-14">
              <div className="liquid-glass-dark rounded-3xl p-8 text-center">
                <p className="relative z-10 text-base font-semibold text-white">
                  No titles found for the selected streaming app(s)
                </p>
                <p className="relative z-10 mt-1 text-xs text-white/55">
                  Toggle additional OTT apps above or clear your filter to browse all platforms.
                </p>
                <button
                  type="button"
                  onClick={handleClearProviders}
                  className="tv-focus relative z-10 mt-4 cursor-pointer rounded-full bg-white px-5 py-2 text-xs font-semibold text-[#06070a]"
                >
                  Show All Apps
                </button>
              </div>
            </section>
          ) : (
            <>
              {filteredMovies.length > 0 && (
                <TopTenRow
                  id="selected-app-top-ten-movies"
                  title={`Top 10 Movies on ${activeProviders.map((p) => p.displayName).join(" · ")}`}
                  subtitle={`Most popular films in ${region}`}
                  badge={`Movies · ${region}`}
                  accentColor={activeProviders[0]?.accentColor}
                  rankLabel={activeProviders[0]?.displayName ?? "Movie"}
                  items={filteredMovies.slice(0, 10)}
                  onOpenDetails={setSelectedItem}
                  onHoverAccent={handleHoverAccent}
                />
              )}

              {filteredTv.length > 0 && (
                <TopTenRow
                  id="selected-app-top-ten-series"
                  title={`Top 10 Series on ${activeProviders.map((p) => p.displayName).join(" · ")}`}
                  subtitle={`Most popular TV shows in ${region}`}
                  badge={`Series · ${region}`}
                  accentColor={activeProviders[0]?.accentColor}
                  rankLabel={activeProviders[0]?.displayName ?? "Series"}
                  items={filteredTv.slice(0, 10)}
                  onOpenDetails={setSelectedItem}
                  onHoverAccent={handleHoverAccent}
                />
              )}

              <MediaRow
                title={`Featured on ${activeProviders.map((p) => p.displayName).join(" · ")}`}
                subtitle={`Streaming in ${region}`}
              >
                {visibleItems.map((item) => (
                  <CatalogCard
                    key={`filt-${item.id}`}
                    item={item}
                    variant="original"
                    isInList={isInList(item.id)}
                    onToggleList={toggleItem}
                    onOpenDetails={setSelectedItem}
                    onHoverAccent={handleHoverAccent}
                  />
                ))}
              </MediaRow>

              {filteredMovies.length > 0 && (
                <MediaRow id="action-row" title="Movies" subtitle="Feature films on selected apps">
                  {filteredMovies.map((item) => (
                    <CatalogCard
                      key={`fmov-${item.id}`}
                      item={item}
                      variant="landscape"
                      isInList={isInList(item.id)}
                      onToggleList={toggleItem}
                      onOpenDetails={setSelectedItem}
                      onHoverAccent={handleHoverAccent}
                    />
                  ))}
                </MediaRow>
              )}

              {filteredTv.length > 0 && (
                <MediaRow id="tv-row" title="Series & TV Shows" subtitle="Bingeable shows">
                  {filteredTv.map((item) => (
                    <CatalogCard
                      key={`ftv-${item.id}`}
                      item={item}
                      variant="poster"
                      isInList={isInList(item.id)}
                      onToggleList={toggleItem}
                      onOpenDetails={setSelectedItem}
                      onHoverAccent={handleHoverAccent}
                    />
                  ))}
                </MediaRow>
              )}

              <MediaRow id="originals-row" title="Highest Rated" subtitle="Sorted by audience score">
                {filteredTopRated.map((item) => (
                  <CatalogCard
                    key={`ftop-${item.id}`}
                    item={item}
                    variant="landscape"
                    isInList={isInList(item.id)}
                    onToggleList={toggleItem}
                    onOpenDetails={setSelectedItem}
                    onHoverAccent={handleHoverAccent}
                  />
                ))}
              </MediaRow>

              <MediaRow title="Recently Released" subtitle="Latest additions">
                {filteredRecent.map((item) => (
                  <CatalogCard
                    key={`fnew-${item.id}`}
                    item={item}
                    variant="landscape"
                    isInList={isInList(item.id)}
                    onToggleList={toggleItem}
                    onOpenDetails={setSelectedItem}
                    onHoverAccent={handleHoverAccent}
                  />
                ))}
              </MediaRow>
            </>
          )
        ) : (
          <>
            {/* Top 10 Movies Across All Apps */}
            <TopTenRow
              id="top-ten-movies-all-apps"
              title="Top 10 Movies Across All Apps"
              subtitle={`Most watched films across all platforms in ${region}`}
              badge={`Movies · ${region}`}
              accentColor="#38bdf8"
              rankLabel="Movie"
              items={catalog.topTenMovies}
              onOpenDetails={setSelectedItem}
              onHoverAccent={handleHoverAccent}
            />

            {/* Top 10 Series Across All Apps */}
            <TopTenRow
              id="top-ten-series-all-apps"
              title="Top 10 Series Across All Apps"
              subtitle={`Most watched TV shows across all platforms in ${region}`}
              badge={`Series · ${region}`}
              accentColor="#a78bfa"
              rankLabel="Series"
              items={catalog.topTenSeries}
              onOpenDetails={setSelectedItem}
              onHoverAccent={handleHoverAccent}
            />

            {/* Trending Now (/trending/all/week) */}
            <MediaRow
              id="trending-row"
              title="Trending Now"
              subtitle={
                catalog.source === "tmdb"
                  ? "Trending across all streaming apps"
                  : "Curated showcase"
              }
            >
              {catalog.trending.map((item) => (
                <CatalogCard
                  key={`trend-${item.id}`}
                  item={item}
                  variant="poster"
                  isInList={isInList(item.id)}
                  onToggleList={toggleItem}
                  onOpenDetails={setSelectedItem}
                  onHoverAccent={handleHoverAccent}
                />
              ))}
            </MediaRow>

            {/* Popular Movies (/movie/popular) */}
            <MediaRow
              id="popular-movies-row"
              title="Popular Movies"
              subtitle={
                catalog.source === "tmdb"
                  ? "Most popular feature films"
                  : "Feature films showcase"
              }
            >
              {catalog.popularMovies.map((item) => (
                <CatalogCard
                  key={`pop-${item.id}`}
                  item={item}
                  variant="poster"
                  isInList={isInList(item.id)}
                  onToggleList={toggleItem}
                  onOpenDetails={setSelectedItem}
                  onHoverAccent={handleHoverAccent}
                />
              ))}
            </MediaRow>

            {/* Cross-Platform Rows */}
            {catalog.regionalHits.length > 0 && (
              <MediaRow
                id="regional-row"
                title={region === "IN" ? "Regional & Indian Hits" : "Popular Regional Hits"}
                subtitle={region === "IN" ? "Hindi, Tamil, Telugu, Bengali & more" : "Local favorites"}
              >
                {catalog.regionalHits.map((item) => (
                  <CatalogCard
                    key={`reg-${item.id}`}
                    item={item}
                    variant="landscape"
                    isInList={isInList(item.id)}
                    onToggleList={toggleItem}
                    onOpenDetails={setSelectedItem}
                    onHoverAccent={handleHoverAccent}
                  />
                ))}
              </MediaRow>
            )}

            {catalog.animeIntl.length > 0 && (
              <MediaRow
                id="anime-row"
                title="Anime & International"
                subtitle="Japanese, Korean & global standouts"
              >
                {catalog.animeIntl.map((item) => (
                  <CatalogCard
                    key={`anime-${item.id}`}
                    item={item}
                    variant="landscape"
                    isInList={isInList(item.id)}
                    onToggleList={toggleItem}
                    onOpenDetails={setSelectedItem}
                    onHoverAccent={handleHoverAccent}
                  />
                ))}
              </MediaRow>
            )}

            {catalog.newReleases.length > 0 && (
              <MediaRow
                id="new-releases-row"
                title="New Releases This Month"
                subtitle="Fresh across all streaming apps"
                badge="New"
              >
                {catalog.newReleases.map((item) => (
                  <CatalogCard
                    key={`new-${item.id}`}
                    item={item}
                    variant="original"
                    isInList={isInList(item.id)}
                    onToggleList={toggleItem}
                    onOpenDetails={setSelectedItem}
                    onHoverAccent={handleHoverAccent}
                  />
                ))}
              </MediaRow>
            )}

            {/* Apple-Style Originals Showcase */}
            <MediaRow
              id="originals-row"
              title="Aether Originals"
              subtitle="Wide-format prestige editions"
              badge="4K Dolby Vision"
            >
              {catalog.originals.map((item) => (
                <CatalogCard
                  key={`orig-${item.id}`}
                  item={item}
                  variant="original"
                  isInList={isInList(item.id)}
                  onToggleList={toggleItem}
                  onOpenDetails={setSelectedItem}
                  onHoverAccent={handleHoverAccent}
                />
              ))}
            </MediaRow>

            {/* Action & Sci-Fi */}
            <MediaRow id="action-row" title="Action & Thrillers" subtitle="High-intensity features">
              {catalog.action.map((item) => (
                <CatalogCard
                  key={`action-${item.id}`}
                  item={item}
                  variant="landscape"
                  isInList={isInList(item.id)}
                  onToggleList={toggleItem}
                  onOpenDetails={setSelectedItem}
                  onHoverAccent={handleHoverAccent}
                />
              ))}
            </MediaRow>

            <MediaRow id="scifi-row" title="Sci-Fi & Future Worlds" subtitle="Adaptive bitrate showcase">
              {catalog.sciFi.map((item) => (
                <CatalogCard
                  key={`scifi-${item.id}`}
                  item={item}
                  variant="landscape"
                  isInList={isInList(item.id)}
                  onToggleList={toggleItem}
                  onOpenDetails={setSelectedItem}
                  onHoverAccent={handleHoverAccent}
                />
              ))}
            </MediaRow>

            <MediaRow id="tv-row" title="Top Rated TV" subtitle="Prestige episodic series">
              {catalog.topRatedTv.map((item) => (
                <CatalogCard
                  key={`tv-${item.id}`}
                  item={item}
                  variant="poster"
                  isInList={isInList(item.id)}
                  onToggleList={toggleItem}
                  onOpenDetails={setSelectedItem}
                  onHoverAccent={handleHoverAccent}
                />
              ))}
            </MediaRow>
          </>
        )}

        {/* Empty My List anchor */}
        {myList.length === 0 && (
          <section id="my-list-row" className="mx-auto max-w-[1440px] scroll-mt-28 px-6 pt-4 sm:px-10 lg:px-14">
            <div className="liquid-glass-dark flex flex-col items-start justify-between gap-4 rounded-3xl p-6 sm:flex-row sm:items-center sm:p-8">
              <div className="relative z-10 flex items-center gap-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.08] text-white/80">
                  <Bookmark className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-base font-semibold text-white">Your Watchlist is Empty</h3>
                  <p className="mt-0.5 text-xs text-white/55">
                    Save films and series from any OTT app with + My List — persisted in LocalStorage.
                  </p>
                </div>
              </div>
              <Link
                href="/browse/"
                className="glass-pill-control tv-focus relative z-10 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold text-white"
              >
                <Play className="h-3.5 w-3.5 fill-white" />
                Browse All OTT Apps
              </Link>
            </div>
          </section>
        )}
      </main>

      <Footer />

      {/* Spotlight Search Overlay */}
      <SearchOverlay
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        allItems={catalog.allItems}
        genres={catalog.genres}
        onSelectItem={setSelectedItem}
      />

      {/* Cinematic Detail Modal with "Available On" Where-to-Watch Strip */}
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
