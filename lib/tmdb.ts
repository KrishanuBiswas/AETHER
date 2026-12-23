import { getStreamForKey } from "@/lib/streams";
import { pickAccentFromGenres } from "@/lib/utils";
import {
  enrichProvider,
  getFallbackProviderById,
  getFallbackProvidersForRegion,
  getSpotlightBlueprints,
} from "@/lib/providers";
import type {
  CastMember,
  DiscoverFilters,
  DiscoverResponse,
  Genre,
  HomeCatalog,
  MediaDetails,
  MediaItem,
  MediaType,
  ProviderSpotlightRow,
  RegionCode,
  TitleWatchAvailability,
  VideoTrailer,
  WatchProvider,
} from "@/types/media";
import { MOCK_CATALOG_ITEMS, MOCK_DETAILS_MAP, MOCK_GENRES } from "@/lib/mock-data";

const TMDB_BASE_URL = "https://api.themoviedb.org/3";
const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p";

const AVATAR_PALETTE = [
  "#0ea5e9",
  "#8b5cf6",
  "#f59e0b",
  "#ec4899",
  "#14b8a6",
  "#6366f1",
  "#f43f5e",
  "#10b981",
];

function getTmdbToken(): string {
  const token = (process.env.NEXT_PUBLIC_TMDB_ACCESS_TOKEN ?? "").trim();
  if (!token || token === "your_tmdb_read_access_token_here") return "";
  return token;
}

function getTmdbApiKey(): string {
  const key = (process.env.NEXT_PUBLIC_TMDB_API_KEY ?? "").trim();
  if (!key || key === "your_tmdb_api_key_here") return "";
  return key;
}

export function isTmdbConfigured(): boolean {
  return getTmdbToken().length > 10 || getTmdbApiKey().length > 10;
}

/** Image URL helpers for TMDB CDN */
export function getPosterUrl(path: string | null | undefined): string {
  if (!path) return "/images/solaris-drift.jpg";
  if (path.startsWith("http") || path.startsWith("/images/")) return path;
  return `${TMDB_IMAGE_BASE}/w500${path}`;
}

export function getBackdropUrl(path: string | null | undefined): string {
  if (!path) return "/images/solaris-drift.jpg";
  if (path.startsWith("http") || path.startsWith("/images/")) return path;
  return `${TMDB_IMAGE_BASE}/original${path}`;
}

export interface RawTmdbItem {
  id: number;
  media_type?: string;
  title?: string;
  name?: string;
  overview?: string;
  tagline?: string;
  backdrop_path?: string | null;
  poster_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  vote_count?: number;
  genre_ids?: number[];
  genres?: Genre[];
  runtime?: number;
  episode_run_time?: number[];
  number_of_seasons?: number;
  original_language?: string;
  adult?: boolean;
}

interface RawTmdbListResponse {
  results?: RawTmdbItem[];
  page?: number;
  total_pages?: number;
  total_results?: number;
}

interface RawTmdbGenresResponse {
  genres?: Genre[];
}

interface RawTmdbProvider {
  provider_id: number;
  provider_name: string;
  logo_path?: string | null;
  display_priority?: number;
  display_priorities?: Record<string, number>;
}

interface RawTmdbProvidersResponse {
  results?: RawTmdbProvider[];
}

interface RawTmdbTitleProvidersResponse {
  results?: Record<
    string,
    {
      link?: string;
      flatrate?: RawTmdbProvider[];
      rent?: RawTmdbProvider[];
      buy?: RawTmdbProvider[];
    }
  >;
}

interface RawTmdbCredits {
  cast?: Array<{
    id: number;
    name: string;
    character?: string;
    profile_path?: string | null;
  }>;
}

interface RawTmdbVideos {
  results?: Array<{
    key: string;
    name: string;
    site: string;
    type: string;
    official?: boolean;
  }>;
}

interface RawTmdbDetailResponse extends RawTmdbItem {
  credits?: RawTmdbCredits;
  videos?: RawTmdbVideos;
  recommendations?: RawTmdbListResponse;
  similar?: RawTmdbListResponse;
  "watch/providers"?: RawTmdbTitleProvidersResponse;
}

function buildInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "A";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatTmdbError(err: unknown): string {
  if (!(err instanceof Error)) {
    return "Network blocked / failed to reach api.themoviedb.org";
  }
  if (err.message === "TMDB_KEY_MISSING") {
    return "Missing TMDB key in .env.local (set NEXT_PUBLIC_TMDB_ACCESS_TOKEN or NEXT_PUBLIC_TMDB_API_KEY).";
  }
  if (err.message.startsWith("TMDB_HTTP_401")) {
    return "TMDB returned 401 Unauthorized — check NEXT_PUBLIC_TMDB_ACCESS_TOKEN or NEXT_PUBLIC_TMDB_API_KEY in .env.local.";
  }
  if (err.message.startsWith("TMDB_HTTP_")) {
    return `TMDB request failed (${err.message.replace("TMDB_HTTP_", "HTTP ")}). Showing curated fallback catalog.`;
  }
  return `Network blocked / failed to reach api.themoviedb.org (${err.message}).`;
}

function mapRawItem(
  raw: RawTmdbItem,
  genreMap: Map<number, Genre>,
  forcedType?: MediaType,
  extraProviderIds?: number[]
): MediaItem | null {
  const resolvedType: MediaType =
    forcedType ??
    (raw.media_type === "tv"
      ? "tv"
      : raw.media_type === "movie"
        ? "movie"
        : raw.first_air_date
          ? "tv"
          : "movie");

  const title = (resolvedType === "tv" ? raw.name : raw.title) ?? raw.title ?? raw.name ?? "";
  if (!title || (!raw.backdrop_path && !raw.poster_path)) return null;

  const genres: Genre[] =
    raw.genres && raw.genres.length > 0
      ? raw.genres
      : (raw.genre_ids ?? [])
          .map((id) => genreMap.get(id))
          .filter((g): g is Genre => Boolean(g));

  const genreIds = genres.map((g) => g.id);
  const { accentColor, secondaryAccent } = pickAccentFromGenres(genreIds);
  const dateStr = resolvedType === "tv" ? raw.first_air_date : raw.release_date;
  const releaseYear = dateStr ? Number.parseInt(dateStr.slice(0, 4), 10) || 2025 : 2025;
  const runtimeMinutes =
    raw.runtime ??
    (raw.episode_run_time && raw.episode_run_time[0]) ??
    (resolvedType === "tv" ? 52 : 118);

  const rating = Number((raw.vote_average ?? 7.8).toFixed(1));
  const id = `${resolvedType}-${raw.id}`;

  return {
    id,
    tmdbId: raw.id,
    mediaType: resolvedType,
    title,
    tagline: raw.tagline || undefined,
    overview: raw.overview || "An acclaimed feature selected for adaptive streaming playback.",
    backdropUrl: getBackdropUrl(raw.backdrop_path ?? raw.poster_path),
    posterUrl: getPosterUrl(raw.poster_path ?? raw.backdrop_path),
    releaseYear,
    releaseDate: dateStr,
    runtimeMinutes,
    rating,
    voteCount: raw.vote_count ?? 1200,
    maturityRating: raw.adult ? "R" : resolvedType === "tv" ? "TV-MA" : "PG-13",
    genres: genres.length > 0 ? genres.slice(0, 3) : [{ id: 18, name: "Drama" }],
    accentColor,
    secondaryAccent,
    originalLanguage: raw.original_language,
    isOriginal: rating >= 8.0,
    stream: getStreamForKey(raw.id),
    qualityBadges: rating >= 7.5 ? ["4K", "Dolby Vision", "Spatial Audio"] : ["4K", "HDR10"],
    seasons: raw.number_of_seasons,
    providerIds: extraProviderIds,
  };
}

/**
 * Core authenticated TMDB v3 fetch helper.
 * Prefers Authorization: Bearer <NEXT_PUBLIC_TMDB_ACCESS_TOKEN>,
 * falling back to ?api_key=<NEXT_PUBLIC_TMDB_API_KEY>.
 */
async function fetchTmdb<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const token = getTmdbToken();
  const apiKey = getTmdbApiKey();

  if (!token && !apiKey) {
    throw new Error("TMDB_KEY_MISSING");
  }

  const url = new URL(`${TMDB_BASE_URL}${path}`);
  url.searchParams.set("language", "en-US");
  for (const [key, value] of Object.entries(params)) {
    if (value !== "") url.searchParams.set(key, value);
  }

  const headers: Record<string, string> = { accept: "application/json" };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  } else {
    url.searchParams.set("api_key", apiKey);
  }

  const response = await fetch(url.toString(), { headers });
  if (!response.ok) {
    throw new Error(`TMDB_HTTP_${response.status}`);
  }
  return (await response.json()) as T;
}

/* ===== Requested Live TMDB Endpoint Helpers ===== */

export async function getTrending(): Promise<MediaItem[]> {
  const res = await fetchTmdb<RawTmdbListResponse>("/trending/all/week");
  const genreMap = new Map<number, Genre>(MOCK_GENRES.map((g) => [g.id, g]));
  return (res.results ?? [])
    .filter((r) => r.media_type !== "person")
    .map((r) => mapRawItem(r, genreMap))
    .filter((i): i is MediaItem => i !== null);
}

export async function getPopularMovies(): Promise<MediaItem[]> {
  const res = await fetchTmdb<RawTmdbListResponse>("/movie/popular");
  const genreMap = new Map<number, Genre>(MOCK_GENRES.map((g) => [g.id, g]));
  return (res.results ?? [])
    .map((r) => mapRawItem(r, genreMap, "movie"))
    .filter((i): i is MediaItem => i !== null);
}

export async function getTopRatedTV(): Promise<MediaItem[]> {
  const res = await fetchTmdb<RawTmdbListResponse>("/tv/top_rated");
  const genreMap = new Map<number, Genre>(MOCK_GENRES.map((g) => [g.id, g]));
  return (res.results ?? [])
    .map((r) => mapRawItem(r, genreMap, "tv"))
    .filter((i): i is MediaItem => i !== null);
}

export async function getByProvider(
  providerId: number | string,
  region: RegionCode = "IN"
): Promise<MediaItem[]> {
  const params = {
    watch_region: region,
    with_watch_providers: String(providerId),
    with_watch_monetization_types: "flatrate",
    sort_by: "popularity.desc",
  };
  const [movieRes, tvRes] = await Promise.all([
    fetchTmdb<RawTmdbListResponse>("/discover/movie", params),
    fetchTmdb<RawTmdbListResponse>("/discover/tv", params),
  ]);
  const genreMap = new Map<number, Genre>(MOCK_GENRES.map((g) => [g.id, g]));
  const ids = String(providerId)
    .split("|")
    .map((s) => Number.parseInt(s, 10))
    .filter((n) => Number.isFinite(n) && n > 0);
  const movies = (movieRes.results ?? [])
    .map((r) => mapRawItem(r, genreMap, "movie", ids))
    .filter((i): i is MediaItem => i !== null);
  const tv = (tvRes.results ?? [])
    .map((r) => mapRawItem(r, genreMap, "tv", ids))
    .filter((i): i is MediaItem => i !== null);

  return [...movies, ...tv].sort((a, b) => b.voteCount - a.voteCount);
}

export async function getTitleDetails(
  type: MediaType,
  id: number,
  region: RegionCode = "IN"
): Promise<MediaDetails> {
  const raw = await fetchTmdb<RawTmdbDetailResponse>(`/${type}/${id}`, {
    append_to_response: "credits,videos,recommendations,similar,watch/providers",
  });

  const genreMap = new Map<number, Genre>((raw.genres ?? []).map((g) => [g.id, g]));
  const mappedBase = mapRawItem(raw, genreMap, type);
  if (!mappedBase) {
    throw new Error("TMDB_INVALID_ITEM");
  }

  const cast: CastMember[] = (raw.credits?.cast ?? []).slice(0, 14).map((c, idx) => ({
    id: c.id,
    name: c.name,
    character: c.character || "Cast",
    profilePath: c.profile_path ? getPosterUrl(c.profile_path) : null,
    initials: buildInitials(c.name),
    avatarColor: AVATAR_PALETTE[idx % AVATAR_PALETTE.length],
  }));

  const typeRank: Record<string, number> = { Trailer: 3, Teaser: 2, Clip: 1 };
  const trailers: VideoTrailer[] = (raw.videos?.results ?? [])
    .filter((v) => v.site === "YouTube" && (v.type === "Trailer" || v.type === "Teaser" || v.type === "Clip"))
    .sort((a, b) => {
      const rankDiff = (typeRank[b.type] ?? 0) - (typeRank[a.type] ?? 0);
      if (rankDiff !== 0) return rankDiff;
      return Number(Boolean(b.official)) - Number(Boolean(a.official));
    })
    .slice(0, 6)
    .map((v) => ({
      key: v.key,
      name: v.name,
      site: v.site,
      type: v.type,
    }));

  const emptyGenres = new Map<number, Genre>();
  const combinedSimilarMap = new Map<string, MediaItem>();
  for (const s of [...(raw.recommendations?.results ?? []), ...(raw.similar?.results ?? [])]) {
    if (s.id === id) continue;
    const mapped = mapRawItem(s, emptyGenres, type);
    if (mapped && !combinedSimilarMap.has(mapped.id)) {
      combinedSimilarMap.set(mapped.id, mapped);
    }
  }
  const similar = Array.from(combinedSimilarMap.values()).slice(0, 12);

  const regionData = raw["watch/providers"]?.results?.[region];
  const mapProv = (list?: RawTmdbProvider[]) =>
    (list ?? []).map((p) =>
      enrichProvider(p.provider_id, p.provider_name, p.logo_path ?? null, p.display_priority ?? 99)
    );

  const availability: TitleWatchAvailability = {
    region,
    link:
      regionData?.link ??
      `https://www.themoviedb.org/${type}/${id}/watch?locale=${region}`,
    stream: mapProv(regionData?.flatrate),
    rent: mapProv(regionData?.rent),
    buy: mapProv(regionData?.buy),
    source: "tmdb",
  };

  return {
    ...mappedBase,
    tagline: raw.tagline || mappedBase.tagline,
    overview: raw.overview || mappedBase.overview,
    runtimeMinutes:
      raw.runtime ??
      (raw.episode_run_time && raw.episode_run_time[0]) ??
      mappedBase.runtimeMinutes,
    seasons: raw.number_of_seasons ?? mappedBase.seasons,
    genres: raw.genres && raw.genres.length > 0 ? raw.genres.slice(0, 4) : mappedBase.genres,
    trailerKey: trailers[0]?.key ?? null,
    cast,
    trailers,
    similar,
    availability,
  };
}

export async function searchMulti(query: string): Promise<MediaItem[]> {
  const res = await fetchTmdb<RawTmdbListResponse>("/search/multi", {
    query: query.trim(),
    include_adult: "false",
    page: "1",
  });
  const genreMap = new Map<number, Genre>(MOCK_GENRES.map((g) => [g.id, g]));
  return (res.results ?? [])
    .filter((r) => r.media_type === "movie" || r.media_type === "tv")
    .map((r) => mapRawItem(r, genreMap))
    .filter((i): i is MediaItem => i !== null)
    .slice(0, 16);
}

/* ===== Regional Providers & Multi-OTT Discovery ===== */

export async function fetchWatchProviders(region: RegionCode = "IN"): Promise<WatchProvider[]> {
  if (!isTmdbConfigured()) {
    return getFallbackProvidersForRegion(region);
  }

  try {
    const [movieRes, tvRes] = await Promise.all([
      fetchTmdb<RawTmdbProvidersResponse>("/watch/providers/movie", { watch_region: region }),
      fetchTmdb<RawTmdbProvidersResponse>("/watch/providers/tv", { watch_region: region }),
    ]);

    const merged = new Map<number, WatchProvider>();
    for (const raw of [...(movieRes.results ?? []), ...(tvRes.results ?? [])]) {
      const priority = raw.display_priorities?.[region] ?? raw.display_priority ?? 999;
      const existing = merged.get(raw.provider_id);
      if (!existing || priority < existing.displayPriority) {
        merged.set(
          raw.provider_id,
          enrichProvider(raw.provider_id, raw.provider_name, raw.logo_path ?? null, priority)
        );
      }
    }

    const sorted = Array.from(merged.values()).sort(
      (a, b) => a.displayPriority - b.displayPriority
    );
    return sorted.length > 0 ? sorted.slice(0, 14) : getFallbackProvidersForRegion(region);
  } catch {
    return getFallbackProvidersForRegion(region);
  }
}

export async function fetchTitleWatchProviders(
  item: MediaItem,
  region: RegionCode = "IN"
): Promise<TitleWatchAvailability> {
  const buildMockAvailability = (): TitleWatchAvailability => {
    const toList = (ids: number[] = []) => ids.map((id) => getFallbackProviderById(id));
    return {
      region,
      link: `https://www.themoviedb.org/${item.mediaType}/${item.tmdbId ?? ""}/watch?locale=${region}`,
      stream: toList(item.providerIds ?? [8, 119]),
      rent: toList(item.rentProviderIds ?? []),
      buy: toList(item.buyProviderIds ?? []),
      source: "mock",
    };
  };

  if (!isTmdbConfigured() || !item.tmdbId) {
    return buildMockAvailability();
  }

  try {
    const res = await fetchTmdb<RawTmdbTitleProvidersResponse>(
      `/${item.mediaType}/${item.tmdbId}/watch/providers`
    );
    const regionData = res.results?.[region];
    if (!regionData) {
      return {
        region,
        link: `https://www.themoviedb.org/${item.mediaType}/${item.tmdbId}/watch?locale=${region}`,
        stream: [],
        rent: [],
        buy: [],
        source: "tmdb",
      };
    }

    const mapList = (list?: RawTmdbProvider[]) =>
      (list ?? []).map((p) =>
        enrichProvider(p.provider_id, p.provider_name, p.logo_path ?? null, p.display_priority ?? 99)
      );

    return {
      region,
      link:
        regionData.link ??
        `https://www.themoviedb.org/${item.mediaType}/${item.tmdbId}/watch?locale=${region}`,
      stream: mapList(regionData.flatrate),
      rent: mapList(regionData.rent),
      buy: mapList(regionData.buy),
      source: "tmdb",
    };
  } catch {
    return buildMockAvailability();
  }
}

function sortMockItems(items: MediaItem[], sortBy: DiscoverFilters["sortBy"]): MediaItem[] {
  const copy = [...items];
  if (sortBy === "rating") return copy.sort((a, b) => b.rating - a.rating);
  if (sortBy === "newest") {
    return copy.sort((a, b) => b.releaseYear - a.releaseYear || b.voteCount - a.voteCount);
  }
  return copy.sort((a, b) => b.voteCount - a.voteCount);
}

export async function discoverByFilters(
  filters: DiscoverFilters,
  fallbackItems: MediaItem[] = MOCK_CATALOG_ITEMS
): Promise<DiscoverResponse> {
  const applyMock = (): DiscoverResponse => {
    let items = [...fallbackItems];
    if (filters.mediaType !== "all") {
      items = items.filter((item) => item.mediaType === filters.mediaType);
    }
    if (filters.providerIds.length > 0) {
      items = items.filter((item) =>
        (item.providerIds ?? []).some((pid) => filters.providerIds.includes(pid))
      );
    }
    if (filters.genreId) {
      items = items.filter((item) => item.genres.some((g) => g.id === filters.genreId));
    }
    if (filters.year) {
      items = items.filter((item) => item.releaseYear === filters.year);
    }
    if (filters.language && filters.language !== "all") {
      items = items.filter((item) => item.originalLanguage === filters.language);
    }

    const sorted = sortMockItems(items, filters.sortBy);
    return {
      items: filters.page === 1 ? sorted : [],
      page: filters.page,
      totalPages: 1,
      totalResults: sorted.length,
      source: "mock",
    };
  };

  if (!isTmdbConfigured()) {
    return applyMock();
  }

  try {
    const sortMap: Record<DiscoverFilters["sortBy"], { movie: string; tv: string }> = {
      popularity: { movie: "popularity.desc", tv: "popularity.desc" },
      rating: { movie: "vote_average.desc", tv: "vote_average.desc" },
      newest: { movie: "primary_release_date.desc", tv: "first_air_date.desc" },
    };

    const buildParams = (type: MediaType): Record<string, string> => {
      const params: Record<string, string> = {
        watch_region: filters.region,
        sort_by: sortMap[filters.sortBy][type],
        include_adult: "false",
        page: String(filters.page),
      };
      if (filters.sortBy === "rating") params["vote_count.gte"] = "150";
      if (filters.providerIds.length > 0) {
        params.with_watch_providers = filters.providerIds.join("|");
        params.with_watch_monetization_types = "flatrate";
      }
      if (filters.genreId) params.with_genres = String(filters.genreId);
      if (filters.year) {
        params[type === "movie" ? "primary_release_year" : "first_air_date_year"] = String(
          filters.year
        );
      }
      if (filters.language && filters.language !== "all") {
        params.with_original_language = filters.language;
      }
      return params;
    };

    const genreMap = new Map<number, Genre>(MOCK_GENRES.map((g) => [g.id, g]));

    if (filters.mediaType === "all") {
      const [movieRes, tvRes] = await Promise.all([
        fetchTmdb<RawTmdbListResponse>("/discover/movie", buildParams("movie")),
        fetchTmdb<RawTmdbListResponse>("/discover/tv", buildParams("tv")),
      ]);

      const movies = (movieRes.results ?? [])
        .map((r) => mapRawItem(r, genreMap, "movie", filters.providerIds))
        .filter((i): i is MediaItem => i !== null);
      const tv = (tvRes.results ?? [])
        .map((r) => mapRawItem(r, genreMap, "tv", filters.providerIds))
        .filter((i): i is MediaItem => i !== null);

      const combined = sortMockItems([...movies, ...tv], filters.sortBy);
      return {
        items: combined,
        page: filters.page,
        totalPages: Math.max(movieRes.total_pages ?? 1, tvRes.total_pages ?? 1),
        totalResults: (movieRes.total_results ?? 0) + (tvRes.total_results ?? 0),
        source: "tmdb",
      };
    }

    const res = await fetchTmdb<RawTmdbListResponse>(
      `/discover/${filters.mediaType}`,
      buildParams(filters.mediaType)
    );
    const items = (res.results ?? [])
      .map((r) => mapRawItem(r, genreMap, filters.mediaType as MediaType, filters.providerIds))
      .filter((i): i is MediaItem => i !== null);

    return {
      items,
      page: res.page ?? filters.page,
      totalPages: res.total_pages ?? 1,
      totalResults: res.total_results ?? items.length,
      source: "tmdb",
    };
  } catch {
    return applyMock();
  }
}

function normalizeReleaseKey(item: MediaItem): string {
  if (item.releaseDate && /^\d{4}-\d{2}-\d{2}/.test(item.releaseDate)) {
    return item.releaseDate.slice(0, 10);
  }
  return `${item.releaseYear || 2020}-01-01`;
}

/**
 * Selects the latest released movies/series (default 5) with artwork,
 * preferring already-released, established titles newest-first.
 */
export function pickLatestReleased(items: MediaItem[], count = 5): MediaItem[] {
  const unique = new Map<string, MediaItem>();
  for (const item of items) {
    if (!unique.has(item.id) && item.backdropUrl) {
      unique.set(item.id, item);
    }
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const pool = Array.from(unique.values());
  const byNewest = (a: MediaItem, b: MediaItem) => {
    const dateDiff = normalizeReleaseKey(b).localeCompare(normalizeReleaseKey(a));
    if (dateDiff !== 0) return dateDiff;
    if (b.voteCount !== a.voteCount) return b.voteCount - a.voteCount;
    return b.rating - a.rating;
  };

  const releasedMajor = pool
    .filter((i) => normalizeReleaseKey(i) <= todayIso && i.voteCount >= 20)
    .sort(byNewest);
  const releasedAny = pool
    .filter((i) => normalizeReleaseKey(i) <= todayIso)
    .sort(byNewest);
  const rest = pool.sort(byNewest);

  const selected: MediaItem[] = [];
  const seen = new Set<string>();
  for (const list of [releasedMajor, releasedAny, rest]) {
    for (const item of list) {
      if (selected.length >= count) return selected;
      if (!seen.has(item.id)) {
        seen.add(item.id);
        selected.push(item);
      }
    }
  }
  return selected;
}

export function buildMockCatalog(region: RegionCode = "IN", warning?: string): HomeCatalog {
  const providers = getFallbackProvidersForRegion(region);
  const byGenre = (name: string) =>
    MOCK_CATALOG_ITEMS.filter((item) =>
      item.genres.some((g) => g.name.toLowerCase() === name.toLowerCase())
    );

  const blueprints = getSpotlightBlueprints(region);
  const spotlights: ProviderSpotlightRow[] = blueprints
    .map((bp) => ({
      ...bp,
      items: MOCK_CATALOG_ITEMS.filter((item) =>
        (item.providerIds ?? []).some((pid) => bp.providerIds.includes(pid))
      ),
    }))
    .filter((row) => row.items.length > 0);

  return {
    source: "mock",
    region,
    providers,
    heroItems: pickLatestReleased(MOCK_CATALOG_ITEMS, 5),
    trending: MOCK_CATALOG_ITEMS,
    popularMovies: MOCK_CATALOG_ITEMS.filter((i) => i.mediaType === "movie"),
    topTen: [...MOCK_CATALOG_ITEMS].sort((a, b) => b.rating - a.rating).slice(0, 10),
    topTenMovies: MOCK_CATALOG_ITEMS.filter((i) => i.mediaType === "movie")
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 10),
    topTenSeries: MOCK_CATALOG_ITEMS.filter((i) => i.mediaType === "tv")
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 10),
    spotlights,
    regionalHits: MOCK_CATALOG_ITEMS.filter(
      (i) => i.isRegionalHit || i.originalLanguage === "hi" || i.originalLanguage === "bn"
    ),
    animeIntl: MOCK_CATALOG_ITEMS.filter(
      (i) => i.isAnimeOrIntl || i.originalLanguage === "ja" || i.originalLanguage === "ko"
    ),
    newReleases: MOCK_CATALOG_ITEMS.filter((i) => i.isNewThisMonth || i.releaseYear >= 2026),
    originals: MOCK_CATALOG_ITEMS.filter((item) => item.isOriginal),
    action: byGenre("Action")
      .concat(MOCK_CATALOG_ITEMS.filter((i) => i.genres.some((g) => g.name === "Thriller")))
      .filter((item, idx, arr) => arr.findIndex((x) => x.id === item.id) === idx),
    sciFi: byGenre("Sci-Fi")
      .concat(byGenre("Adventure"))
      .filter((item, idx, arr) => arr.findIndex((x) => x.id === item.id) === idx),
    topRatedTv: MOCK_CATALOG_ITEMS.filter((item) => item.mediaType === "tv").sort(
      (a, b) => b.rating - a.rating
    ),
    allItems: MOCK_CATALOG_ITEMS,
    genres: MOCK_GENRES,
    warning,
  };
}

export async function getHomeCatalog(region: RegionCode = "IN"): Promise<HomeCatalog> {
  if (!isTmdbConfigured()) {
    return buildMockCatalog(
      region,
      "Missing TMDB key in .env.local (add NEXT_PUBLIC_TMDB_ACCESS_TOKEN or NEXT_PUBLIC_TMDB_API_KEY) — displaying local legal showcase catalog."
    );
  }

  try {
    const blueprints = getSpotlightBlueprints(region);
    const [
      providers,
      movieGenresRes,
      tvGenresRes,
      trending,
      popularMovies,
      topRatedTv,
      trendingMoviesRes,
      trendingTvRes,
      actionRes,
      sciFiRes,
      regionalRes,
      animeRes,
      ...spotlightItems
    ] = await Promise.all([
      fetchWatchProviders(region),
      fetchTmdb<RawTmdbGenresResponse>("/genre/movie/list"),
      fetchTmdb<RawTmdbGenresResponse>("/genre/tv/list"),
      getTrending(),
      getPopularMovies(),
      getTopRatedTV(),
      fetchTmdb<RawTmdbListResponse>("/trending/movie/week"),
      fetchTmdb<RawTmdbListResponse>("/trending/tv/week"),
      fetchTmdb<RawTmdbListResponse>("/discover/movie", { with_genres: "28", sort_by: "popularity.desc" }),
      fetchTmdb<RawTmdbListResponse>("/discover/movie", { with_genres: "878", sort_by: "popularity.desc" }),
      fetchTmdb<RawTmdbListResponse>("/discover/movie", {
        watch_region: region,
        with_original_language: region === "IN" ? "hi|ta|te|bn|ml" : "en",
        sort_by: "popularity.desc",
      }),
      fetchTmdb<RawTmdbListResponse>("/discover/tv", {
        watch_region: region,
        with_original_language: "ja|ko",
        sort_by: "popularity.desc",
      }),
      ...blueprints.map((bp) => getByProvider(bp.providerIds.join("|"), region)),
    ]);

    const genreMap = new Map<number, Genre>();
    for (const g of [...(movieGenresRes.genres ?? []), ...(tvGenresRes.genres ?? [])]) {
      genreMap.set(g.id, g);
    }

    const toItems = (res: RawTmdbListResponse, forcedType?: MediaType) =>
      (res.results ?? [])
        .map((r) => mapRawItem(r, genreMap, forcedType))
        .filter((i): i is MediaItem => i !== null);

    const topTenMovies = toItems(trendingMoviesRes, "movie").slice(0, 10);
    const topTenSeries = toItems(trendingTvRes, "tv").slice(0, 10);
    const action = toItems(actionRes, "movie");
    const sciFi = toItems(sciFiRes, "movie");
    const regionalHits = toItems(regionalRes, "movie");
    const animeIntl = toItems(animeRes, "tv");

    const spotlights: ProviderSpotlightRow[] = blueprints
      .map((bp, idx) => ({
        ...bp,
        items: (spotlightItems[idx] ?? []).slice(0, 14),
      }))
      .filter((row) => row.items.length > 0);

    const allMap = new Map<string, MediaItem>();
    for (const item of [
      ...trending,
      ...popularMovies,
      ...topRatedTv,
      ...action,
      ...sciFi,
      ...regionalHits,
      ...animeIntl,
      ...spotlights.flatMap((s) => s.items),
    ]) {
      if (!allMap.has(item.id)) allMap.set(item.id, item);
    }
    const allItems = Array.from(allMap.values());

    if (trending.length < 4) {
      return buildMockCatalog(
        region,
        "TMDB /trending/all/week returned too few items — displaying showcase catalog."
      );
    }

    const mergedGenres = Array.from(genreMap.values()).slice(0, 14);
    const currentYear = new Date().getFullYear();

    return {
      source: "tmdb",
      region,
      providers,
      heroItems: pickLatestReleased(allItems, 5),
      trending: trending.slice(0, 14),
      popularMovies: popularMovies.slice(0, 14),
      topTen: (trending.length >= 10 ? trending : allItems).slice(0, 10),
      topTenMovies: topTenMovies.length > 0 ? topTenMovies : popularMovies.slice(0, 10),
      topTenSeries: topTenSeries.length > 0 ? topTenSeries : topRatedTv.slice(0, 10),
      spotlights,
      regionalHits: regionalHits.slice(0, 14),
      animeIntl: animeIntl.slice(0, 14),
      newReleases: allItems.filter((i) => i.releaseYear >= currentYear - 1).slice(0, 14),
      originals: [...popularMovies.slice(0, 5), ...topRatedTv.slice(0, 3)].slice(0, 8),
      action: action.slice(0, 14),
      sciFi: sciFi.slice(0, 14),
      topRatedTv: topRatedTv.slice(0, 14),
      allItems,
      genres: mergedGenres.length > 0 ? mergedGenres : MOCK_GENRES,
    };
  } catch (err) {
    return buildMockCatalog(region, formatTmdbError(err));
  }
}

export async function getMediaDetails(
  item: MediaItem,
  region: RegionCode = "IN"
): Promise<MediaDetails> {
  if (!isTmdbConfigured() || !item.tmdbId) {
    const existing = MOCK_DETAILS_MAP[item.id];
    const availability = await fetchTitleWatchProviders(item, region);
    if (existing) return { ...existing, availability };
    return {
      ...item,
      cast: [
        {
          id: 1,
          name: "Elena Vance",
          character: "Lead",
          profilePath: null,
          initials: "EV",
          avatarColor: "#0ea5e9",
        },
        {
          id: 2,
          name: "Marcus Chen",
          character: "Supporting",
          profilePath: null,
          initials: "MC",
          avatarColor: "#8b5cf6",
        },
      ],
      trailers: [],
      similar: MOCK_CATALOG_ITEMS.filter((m) => m.id !== item.id).slice(0, 4),
      availability,
    };
  }

  try {
    return await getTitleDetails(item.mediaType, item.tmdbId, region);
  } catch {
    const availability = await fetchTitleWatchProviders(item, region);
    return {
      ...item,
      cast: MOCK_DETAILS_MAP[MOCK_CATALOG_ITEMS[0].id]?.cast ?? [],
      trailers: [],
      similar: MOCK_CATALOG_ITEMS.filter((m) => m.id !== item.id).slice(0, 4),
      availability,
    };
  }
}

export async function searchCatalog(
  query: string,
  fallbackItems: MediaItem[] = MOCK_CATALOG_ITEMS
): Promise<MediaItem[]> {
  const trimmed = query.trim();
  if (!trimmed) return fallbackItems;

  if (!isTmdbConfigured()) {
    const q = trimmed.toLowerCase();
    return fallbackItems.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.overview.toLowerCase().includes(q) ||
        item.genres.some((g) => g.name.toLowerCase().includes(q))
    );
  }

  try {
    return await searchMulti(trimmed);
  } catch {
    const q = trimmed.toLowerCase();
    return fallbackItems.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.genres.some((g) => g.name.toLowerCase().includes(q))
    );
  }
}

export function resolveCatalogItemById(
  id: string,
  items: MediaItem[] = MOCK_CATALOG_ITEMS
): MediaItem | undefined {
  return items.find((item) => item.id === id) ?? MOCK_CATALOG_ITEMS.find((item) => item.id === id);
}

export async function fetchMediaById(id: string): Promise<MediaItem | null> {
  const mockMatch = MOCK_CATALOG_ITEMS.find((item) => item.id === id);
  if (mockMatch) return mockMatch;

  if (!isTmdbConfigured()) return null;

  const match = /^(movie|tv)-(\d+)$/.exec(id);
  if (!match) return null;

  const mediaType = match[1] as MediaType;
  const tmdbId = Number.parseInt(match[2], 10);

  try {
    return await getTitleDetails(mediaType, tmdbId, "IN");
  } catch {
    return null;
  }
}
