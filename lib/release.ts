import { MOCK_CATALOG_ITEMS } from "@/lib/mock-data";
import type { MediaItem } from "@/types/media";

/**
 * Configure your GitHub repository slug via NEXT_PUBLIC_GITHUB_REPO
 * (e.g., "octocat/aether-ott") in .env.local or GitHub Actions.
 */
export const GITHUB_REPO = (process.env.NEXT_PUBLIC_GITHUB_REPO || "KrishanuBiswas/AETHER").trim();

/**
 * Optional public web URL for the "Web / iOS App" QR code fallback.
 */
export const DEFAULT_WEB_APP_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://github.com/KrishanuBiswas/AETHER"
).trim();

const RELEASE_BASE = `https://github.com/${GITHUB_REPO}/releases/latest/download`;

export const ASSET_FILENAMES = {
  androidApk: "app-universal.apk",
  windowsExe: "AETHER-Windows-Setup.exe",
  windowsMsi: "AETHER-Windows.msi",
  macosDmg: "AETHER-macOS-Universal.dmg",
  linuxAppImage: "AETHER-Linux.AppImage",
  linuxDeb: "AETHER-Linux.deb",
} as const;

export const UNIVERSAL_APK_FILENAME = ASSET_FILENAMES.androidApk;
export const UNIVERSAL_APK_URL = `${RELEASE_BASE}/${ASSET_FILENAMES.androidApk}`;
export const WINDOWS_EXE_URL = `${RELEASE_BASE}/${ASSET_FILENAMES.windowsExe}`;
export const WINDOWS_MSI_URL = `${RELEASE_BASE}/${ASSET_FILENAMES.windowsMsi}`;
export const MACOS_DMG_URL = `${RELEASE_BASE}/${ASSET_FILENAMES.macosDmg}`;
export const LINUX_APPIMAGE_URL = `${RELEASE_BASE}/${ASSET_FILENAMES.linuxAppImage}`;
export const LINUX_DEB_URL = `${RELEASE_BASE}/${ASSET_FILENAMES.linuxDeb}`;

export const GITHUB_RELEASES_URL = `https://github.com/${GITHUB_REPO}/releases`;
export const GITHUB_REPO_URL = `https://github.com/${GITHUB_REPO}`;

const STATIC_WATCH_IDS = new Set([
  ...MOCK_CATALOG_ITEMS.map((item) => item.id),
  "custom",
]);

/**
 * Builds a static-export-safe player href.
 * Known showcase items resolve to pre-rendered /watch/[id]/ routes,
 * while dynamic TMDB items route through /watch/custom/?mediaId=...
 * so Capacitor/Tauri static builds never 404.
 */
export function buildWatchHref(
  itemOrId: Pick<MediaItem, "id"> | string,
  extraQuery?: Record<string, string>
): string {
  const id = typeof itemOrId === "string" ? itemOrId : itemOrId.id;
  const params = new URLSearchParams(extraQuery);

  if (STATIC_WATCH_IDS.has(id)) {
    const query = params.toString();
    return `/watch/${encodeURIComponent(id)}/${query ? `?${query}` : ""}`;
  }

  params.set("mediaId", id);
  return `/watch/custom/?${params.toString()}`;
}
