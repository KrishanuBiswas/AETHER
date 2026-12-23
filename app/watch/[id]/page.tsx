import { Suspense } from "react";
import { MOCK_CATALOG_ITEMS } from "@/lib/mock-data";
import { LEGAL_STREAMS } from "@/lib/streams";
import { WatchRouteClient } from "@/components/player/WatchRouteClient";
import type { MediaItem } from "@/types/media";

interface WatchPageProps {
  params: Promise<{ id: string }>;
}

const CUSTOM_FALLBACK_ITEM: MediaItem = {
  id: "custom",
  mediaType: "movie",
  title: "Custom HLS Stream Tester",
  tagline: "Adaptive bitrate playback powered by hls.js.",
  overview: "Paste any legal .m3u8 or .mp4 link using the Stream Custom URL control.",
  backdropUrl: "/images/solaris-drift.jpg",
  posterUrl: "/images/solaris-drift.jpg",
  releaseYear: 2026,
  runtimeMinutes: 10,
  rating: 9.0,
  voteCount: 0,
  maturityRating: "G",
  genres: [{ id: 878, name: "Showcase" }],
  accentColor: "#38bdf8",
  secondaryAccent: "#6366f1",
  isOpenMovie: true,
  stream: LEGAL_STREAMS.bigBuckBunny,
};

export function generateStaticParams() {
  return [
    ...MOCK_CATALOG_ITEMS.map((item) => ({ id: item.id })),
    { id: "custom" },
  ];
}

export default async function WatchPage({ params }: WatchPageProps) {
  const { id } = await params;
  const decodedId = decodeURIComponent(id);
  const item =
    decodedId === "custom"
      ? CUSTOM_FALLBACK_ITEM
      : MOCK_CATALOG_ITEMS.find((entry) => entry.id === decodedId) ?? {
          ...CUSTOM_FALLBACK_ITEM,
          id: decodedId,
        };

  return (
    <Suspense
      fallback={
        <div className="flex h-screen w-screen items-center justify-center bg-[#040507] text-sm text-white/60">
          Initializing adaptive stream player...
        </div>
      }
    >
      <WatchRouteClient initialItem={item} requestedId={decodedId} />
    </Suspense>
  );
}
