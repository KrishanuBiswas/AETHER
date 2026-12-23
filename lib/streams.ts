import type { StreamSource } from "@/types/media";

/**
 * Legal, royalty-free open test HLS streams for portfolio & adaptive bitrate demos.
 * Sources:
 * - Mux Open Test Streams: https://test-streams.mux.dev/
 * - Apple Developer HLS Examples: https://developer.apple.com/streaming/examples/
 * - Blender Open Movies (CC-BY): Big Buck Bunny, Tears of Steel
 */
export const LEGAL_STREAMS: Record<string, StreamSource> = {
  bigBuckBunny: {
    id: "mux-bbb",
    label: "Big Buck Bunny (1080p ABR)",
    url: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
    format: "hls",
    sourceLabel: "Mux Open Test Stream · CC-BY Blender Foundation",
    licenseNote: "Free open-source movie stream provided by Mux & Blender Institute.",
    subtitleUrl: "/subtitles/big-buck-bunny.vtt",
    subtitleLabel: "English (CC)",
    durationHint: 596,
  },
  tearsOfSteel: {
    id: "mux-tos",
    label: "Tears of Steel (Adaptive HLS)",
    url: "https://test-streams.mux.dev/tos_ismc/main.m3u8",
    format: "hls",
    sourceLabel: "Mux Open Test Stream · CC-BY Blender Foundation",
    licenseNote: "Multi-bitrate Tears of Steel open sci-fi film test stream.",
    subtitleUrl: "/subtitles/tears-of-steel.vtt",
    subtitleLabel: "English (CC)",
    durationHint: 734,
  },
  tearsOfSteelUnified: {
    id: "unified-tos",
    label: "Tears of Steel (Unified HLS)",
    url: "https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8",
    format: "hls",
    sourceLabel: "Unified Streaming Demo · CC-BY Blender Foundation",
    licenseNote: "Open multi-rendition HLS stream with alternate tracks.",
    subtitleUrl: "/subtitles/tears-of-steel.vtt",
    subtitleLabel: "English (CC)",
    durationHint: 734,
  },
  appleBipBopAdv: {
    id: "apple-bipbop-fmp4",
    label: "Apple Advanced HLS (fMP4)",
    url: "https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.m3u8",
    format: "hls",
    sourceLabel: "Apple Developer HLS Examples (fMP4)",
    licenseNote: "Official Apple HTTP Live Streaming reference stream.",
    subtitleUrl: "/subtitles/aether-demo.vtt",
    subtitleLabel: "English (Stream Info)",
    durationHint: 600,
  },
  appleBipBop16x9: {
    id: "apple-bipbop-16x9",
    label: "Apple BipBop 16:9 (Multi-Bitrate)",
    url: "https://devstreaming-cdn.apple.com/videos/streaming/examples/bipbop_16x9/bipbop_16x9_variant.m3u8",
    format: "hls",
    sourceLabel: "Apple Developer HLS Examples (AVC)",
    licenseNote: "Official Apple HTTP Live Streaming 16:9 test asset.",
    subtitleUrl: "/subtitles/aether-demo.vtt",
    subtitleLabel: "English (Stream Info)",
    durationHint: 1800,
  },
};

export const STREAM_ROTATION: StreamSource[] = [
  LEGAL_STREAMS.bigBuckBunny,
  LEGAL_STREAMS.tearsOfSteelUnified,
  LEGAL_STREAMS.appleBipBopAdv,
  LEGAL_STREAMS.tearsOfSteel,
  LEGAL_STREAMS.appleBipBop16x9,
];

export const PRESET_TEST_STREAMS: StreamSource[] = [
  LEGAL_STREAMS.bigBuckBunny,
  LEGAL_STREAMS.tearsOfSteelUnified,
  LEGAL_STREAMS.tearsOfSteel,
  LEGAL_STREAMS.appleBipBopAdv,
  LEGAL_STREAMS.appleBipBop16x9,
];

export function getStreamForKey(key: string | number): StreamSource {
  const numeric = typeof key === "number" ? key : hashString(key);
  return STREAM_ROTATION[Math.abs(numeric) % STREAM_ROTATION.length];
}

export function detectStreamFormat(url: string): "hls" | "mp4" {
  const cleaned = url.split("?")[0].toLowerCase();
  if (cleaned.endsWith(".mp4") || cleaned.endsWith(".webm") || cleaned.endsWith(".mov")) {
    return "mp4";
  }
  return "hls";
}

export function isValidStreamUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) | 0;
  }
  return hash;
}
