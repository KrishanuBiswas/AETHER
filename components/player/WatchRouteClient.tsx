"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { VideoPlayer } from "@/components/player/VideoPlayer";
import { fetchMediaById } from "@/lib/tmdb";
import { LEGAL_STREAMS } from "@/lib/streams";
import type { MediaItem } from "@/types/media";

const FALLBACK_ITEM: MediaItem = {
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

interface WatchRouteClientProps {
  initialItem: MediaItem;
  requestedId: string;
}

export function WatchRouteClient({ initialItem, requestedId }: WatchRouteClientProps) {
  const searchParams = useSearchParams();
  const customUrl = searchParams.get("customUrl");
  const dynamicMediaId = searchParams.get("mediaId");
  const [resolvedDynamicItem, setResolvedDynamicItem] = useState<MediaItem | null>(null);

  useEffect(() => {
    if (!dynamicMediaId || requestedId !== "custom") return;
    let active = true;
    fetchMediaById(dynamicMediaId)
      .then((found) => {
        if (active && found) setResolvedDynamicItem(found);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [dynamicMediaId, requestedId]);

  const item =
    dynamicMediaId && resolvedDynamicItem?.id === dynamicMediaId
      ? resolvedDynamicItem
      : initialItem ?? FALLBACK_ITEM;

  return <VideoPlayer item={item} initialCustomUrl={customUrl} />;
}
