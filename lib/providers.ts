import type { RegionCode, RegionOption, WatchProvider } from "@/types/media";

export const SUPPORTED_REGIONS: RegionOption[] = [
  { code: "IN", label: "India", flag: "IN" },
  { code: "US", label: "United States", flag: "US" },
  { code: "GB", label: "United Kingdom", flag: "GB" },
  { code: "JP", label: "Japan", flag: "JP" },
  { code: "KR", label: "South Korea", flag: "KR" },
  { code: "CA", label: "Canada", flag: "CA" },
  { code: "AU", label: "Australia", flag: "AU" },
];

export const LANGUAGE_OPTIONS = [
  { code: "all", label: "All Languages" },
  { code: "en", label: "English" },
  { code: "hi", label: "Hindi" },
  { code: "ta", label: "Tamil" },
  { code: "te", label: "Telugu" },
  { code: "bn", label: "Bengali" },
  { code: "ja", label: "Japanese" },
  { code: "ko", label: "Korean" },
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
];

export const TMDB_PROVIDER_LOGO_BASE = "https://image.tmdb.org/t/p/original";

interface BrandMeta {
  displayName: string;
  accentColor: string;
  monogram: string;
  badgeBg: string;
}

const BRAND_META_BY_ID: Record<number, BrandMeta> = {
  8: { displayName: "Netflix", accentColor: "#E50914", monogram: "N", badgeBg: "linear-gradient(135deg,#2a090d,#0b0b0f)" },
  119: { displayName: "Prime Video", accentColor: "#00A8E1", monogram: "prime", badgeBg: "linear-gradient(135deg,#062436,#071019)" },
  9: { displayName: "Prime Video", accentColor: "#00A8E1", monogram: "prime", badgeBg: "linear-gradient(135deg,#062436,#071019)" },
  122: { displayName: "JioHotstar", accentColor: "#1F80E0", monogram: "Jio★", badgeBg: "linear-gradient(135deg,#0b1e42,#160d2e)" },
  337: { displayName: "Disney+", accentColor: "#1D6CE0", monogram: "D+", badgeBg: "linear-gradient(135deg,#081c44,#071124)" },
  350: { displayName: "Apple TV+", accentColor: "#CBD5E1", monogram: "TV+", badgeBg: "linear-gradient(135deg,#22252d,#090a0e)" },
  237: { displayName: "SonyLIV", accentColor: "#8B5CF6", monogram: "LIV", badgeBg: "linear-gradient(135deg,#241242,#0d0a1a)" },
  232: { displayName: "ZEE5", accentColor: "#EC4899", monogram: "Z5", badgeBg: "linear-gradient(135deg,#2f1030,#0f0914)" },
  283: { displayName: "Crunchyroll", accentColor: "#F47521", monogram: "CR", badgeBg: "linear-gradient(135deg,#331807,#120905)" },
  561: { displayName: "Lionsgate Play", accentColor: "#3B82F6", monogram: "LP", badgeBg: "linear-gradient(135deg,#0e2246,#070c17)" },
  315: { displayName: "Hoichoi", accentColor: "#EF4444", monogram: "hc", badgeBg: "linear-gradient(135deg,#350c0e,#120708)" },
  515: { displayName: "MX Player", accentColor: "#2563EB", monogram: "MX", badgeBg: "linear-gradient(135deg,#0b1e44,#070c16)" },
  1899: { displayName: "Max", accentColor: "#4F46E5", monogram: "max", badgeBg: "linear-gradient(135deg,#121240,#070716)" },
  15: { displayName: "Hulu", accentColor: "#1CE783", monogram: "hulu", badgeBg: "linear-gradient(135deg,#062a1d,#06110d)" },
  386: { displayName: "Peacock", accentColor: "#FACC15", monogram: "PCK", badgeBg: "linear-gradient(135deg,#242009,#0d0d0a)" },
  531: { displayName: "Paramount+", accentColor: "#0064FF", monogram: "P+", badgeBg: "linear-gradient(135deg,#061d4a,#060d1c)" },
  97: { displayName: "Watcha", accentColor: "#FF0558", monogram: "W", badgeBg: "linear-gradient(135deg,#310a1a,#10070c)" },
  2: { displayName: "Apple TV", accentColor: "#CBD5E1", monogram: "TV", badgeBg: "linear-gradient(135deg,#20232b,#0b0d12)" },
  3: { displayName: "Google Play", accentColor: "#34A853", monogram: "GP", badgeBg: "linear-gradient(135deg,#0b2a19,#07100c)" },
  192: { displayName: "YouTube", accentColor: "#FF0000", monogram: "YT", badgeBg: "linear-gradient(135deg,#2f0a0a,#100707)" },
};

export function enrichProvider(
  providerId: number,
  providerName: string,
  logoPath: string | null,
  displayPriority: number
): WatchProvider {
  const brand = BRAND_META_BY_ID[providerId];
  const lower = providerName.toLowerCase();

  let fallbackName = providerName;
  if (providerId === 122 || lower.includes("hotstar")) {
    fallbackName = "JioHotstar";
  } else if (lower.includes("amazon prime video")) {
    fallbackName = "Prime Video";
  }

  return {
    providerId,
    providerName,
    displayName: brand?.displayName ?? fallbackName,
    logoPath,
    displayPriority,
    accentColor: brand?.accentColor ?? "#38bdf8",
    monogram: brand?.monogram ?? fallbackName.slice(0, 2).toUpperCase(),
    badgeBg: brand?.badgeBg ?? "linear-gradient(135deg,#172030,#090c14)",
  };
}

export function getProviderById(providerId: number, list: WatchProvider[]): WatchProvider | undefined {
  return list.find((p) => p.providerId === providerId);
}

export function getFallbackProviderById(providerId: number): WatchProvider {
  const brand = BRAND_META_BY_ID[providerId];
  if (brand) {
    return {
      providerId,
      providerName: brand.displayName,
      displayName: brand.displayName,
      logoPath: null,
      displayPriority: 99,
      accentColor: brand.accentColor,
      monogram: brand.monogram,
      badgeBg: brand.badgeBg,
    };
  }
  return enrichProvider(providerId, `App ${providerId}`, null, 99);
}

const REGION_FALLBACK_IDS: Record<RegionCode, number[]> = {
  IN: [8, 119, 122, 350, 237, 232, 283, 561, 315, 515],
  US: [8, 9, 337, 1899, 15, 350, 386, 531, 283],
  GB: [8, 9, 337, 350, 531, 283],
  JP: [8, 9, 337, 350, 283],
  KR: [8, 337, 350, 97, 283],
  CA: [8, 9, 337, 350, 531, 283],
  AU: [8, 9, 337, 350, 531, 283],
};

export function getFallbackProvidersForRegion(region: RegionCode): WatchProvider[] {
  const ids = REGION_FALLBACK_IDS[region] ?? REGION_FALLBACK_IDS.IN;
  return ids.map((id, idx) => {
    const meta = BRAND_META_BY_ID[id];
    return {
      providerId: id,
      providerName: meta?.displayName ?? `Provider ${id}`,
      displayName: meta?.displayName ?? `Provider ${id}`,
      logoPath: null,
      displayPriority: idx + 1,
      accentColor: meta?.accentColor ?? "#38bdf8",
      monogram: meta?.monogram ?? "OT",
      badgeBg: meta?.badgeBg ?? "linear-gradient(135deg,#172030,#090c14)",
    };
  });
}

export function getProviderLogoUrl(logoPath: string | null): string | null {
  if (!logoPath) return null;
  if (logoPath.startsWith("http")) return logoPath;
  return `${TMDB_PROVIDER_LOGO_BASE}${logoPath}`;
}

export function getSpotlightBlueprints(region: RegionCode): Array<{
  id: string;
  title: string;
  subtitle: string;
  providerIds: number[];
  accentColor: string;
}> {
  if (region === "IN") {
    return [
      { id: "spot-netflix", title: "Top 10 on Netflix", subtitle: "Most popular on Netflix in India", providerIds: [8], accentColor: "#E50914" },
      { id: "spot-prime", title: "Top 10 on Prime Video", subtitle: "Amazon Originals & top hits in India", providerIds: [119], accentColor: "#00A8E1" },
      { id: "spot-jiohotstar", title: "Top 10 on JioHotstar", subtitle: "Blockbusters & prestige series in India", providerIds: [122], accentColor: "#1F80E0" },
      { id: "spot-apple", title: "Top 10 on Apple TV+", subtitle: "Apple Originals ranked in India", providerIds: [350], accentColor: "#CBD5E1" },
      { id: "spot-sonyliv-zee5", title: "Top 10 on SonyLIV & ZEE5", subtitle: "Indian originals & thrillers", providerIds: [237, 232], accentColor: "#8B5CF6" },
      { id: "spot-crunchyroll", title: "Top 10 on Crunchyroll", subtitle: "Top anime streaming in India", providerIds: [283], accentColor: "#F47521" },
    ];
  }
  return [
    { id: "spot-netflix", title: "Top 10 on Netflix", subtitle: `Most popular on Netflix in ${region}`, providerIds: [8], accentColor: "#E50914" },
    { id: "spot-prime", title: "Top 10 on Prime Video", subtitle: `Amazon Originals & hits in ${region}`, providerIds: [9], accentColor: "#00A8E1" },
    { id: "spot-disney", title: "Top 10 on Disney+", subtitle: `Family & epic franchises in ${region}`, providerIds: [337], accentColor: "#1D6CE0" },
    { id: "spot-max-hulu", title: "Top 10 on Max & Hulu", subtitle: `Prestige dramas & originals in ${region}`, providerIds: [1899, 15], accentColor: "#4F46E5" },
    { id: "spot-apple", title: "Top 10 on Apple TV+", subtitle: `Apple Originals ranked in ${region}`, providerIds: [350], accentColor: "#CBD5E1" },
    { id: "spot-crunchyroll", title: "Top 10 on Crunchyroll", subtitle: `Top anime streaming in ${region}`, providerIds: [283], accentColor: "#F47521" },
  ];
}

export function isValidRegion(value: string | null | undefined): value is RegionCode {
  return SUPPORTED_REGIONS.some((r) => r.code === value);
}
