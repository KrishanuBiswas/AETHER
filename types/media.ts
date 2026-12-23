export type MediaType = "movie" | "tv";

export type RegionCode = "IN" | "US" | "GB" | "JP" | "KR" | "CA" | "AU";

export interface RegionOption {
  code: RegionCode;
  label: string;
  flag: string;
}

export interface WatchProvider {
  providerId: number;
  providerName: string;
  displayName: string;
  logoPath: string | null;
  displayPriority: number;
  accentColor: string;
  monogram: string;
  badgeBg: string;
}

export interface TitleWatchAvailability {
  region: RegionCode;
  link: string;
  stream: WatchProvider[];
  rent: WatchProvider[];
  buy: WatchProvider[];
  source: "tmdb" | "mock";
}

export interface Genre {
  id: number;
  name: string;
}

export interface CastMember {
  id: number;
  name: string;
  character: string;
  profilePath: string | null;
  initials: string;
  avatarColor: string;
}

export interface VideoTrailer {
  key: string;
  name: string;
  site: string;
  type: string;
}

export interface StreamSource {
  id: string;
  label: string;
  url: string;
  format: "hls" | "mp4";
  sourceLabel: string;
  licenseNote: string;
  subtitleUrl?: string;
  subtitleLabel?: string;
  durationHint?: number;
}

export interface MediaItem {
  id: string;
  tmdbId?: number;
  mediaType: MediaType;
  title: string;
  tagline?: string;
  overview: string;
  backdropUrl: string;
  posterUrl: string;
  releaseYear: number;
  releaseDate?: string;
  runtimeMinutes: number;
  rating: number;
  voteCount: number;
  maturityRating: string;
  genres: Genre[];
  accentColor: string;
  secondaryAccent: string;
  originalLanguage?: string;
  isOriginal?: boolean;
  isOpenMovie?: boolean;
  isRegionalHit?: boolean;
  isAnimeOrIntl?: boolean;
  isNewThisMonth?: boolean;
  trailerKey?: string | null;
  stream: StreamSource;
  cast?: CastMember[];
  qualityBadges?: string[];
  seasons?: number;
  providerIds?: number[];
  rentProviderIds?: number[];
  buyProviderIds?: number[];
}

export interface MediaDetails extends MediaItem {
  cast: CastMember[];
  trailers: VideoTrailer[];
  similar: MediaItem[];
  availability?: TitleWatchAvailability;
}

export interface ContinueWatchingEntry {
  mediaId: string;
  title: string;
  backdropUrl: string;
  mediaType: MediaType;
  currentTime: number;
  duration: number;
  updatedAt: number;
  accentColor: string;
  streamUrl?: string;
  subtitle?: string;
}

export interface ProviderSpotlightRow {
  id: string;
  title: string;
  subtitle: string;
  providerIds: number[];
  accentColor: string;
  items: MediaItem[];
}

export interface HomeCatalog {
  source: "tmdb" | "mock";
  region: RegionCode;
  providers: WatchProvider[];
  heroItems: MediaItem[];
  trending: MediaItem[];
  popularMovies: MediaItem[];
  topTen: MediaItem[];
  topTenMovies: MediaItem[];
  topTenSeries: MediaItem[];
  spotlights: ProviderSpotlightRow[];
  regionalHits: MediaItem[];
  animeIntl: MediaItem[];
  newReleases: MediaItem[];
  originals: MediaItem[];
  action: MediaItem[];
  sciFi: MediaItem[];
  topRatedTv: MediaItem[];
  allItems: MediaItem[];
  genres: Genre[];
  warning?: string;
}

export interface DiscoverFilters {
  region: RegionCode;
  providerIds: number[];
  mediaType: "all" | MediaType;
  genreId: number | null;
  year: number | null;
  language: string;
  sortBy: "popularity" | "rating" | "newest";
  page: number;
}

export interface DiscoverResponse {
  items: MediaItem[];
  page: number;
  totalPages: number;
  totalResults: number;
  source: "tmdb" | "mock";
}
