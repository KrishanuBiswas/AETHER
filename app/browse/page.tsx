import { Suspense } from "react";
import type { Metadata } from "next";
import { BrowseClient } from "@/components/BrowseClient";

export const metadata: Metadata = {
  title: "Browse All Streaming Apps — AETHER",
  description:
    "Discover movies and series across Netflix, Amazon Prime Video, JioHotstar, Apple TV+, SonyLIV, ZEE5, Crunchyroll, Disney+, Max, and more.",
};

export default function BrowsePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#06070a] text-sm text-white/60">
          Loading universal streaming catalog…
        </div>
      }
    >
      <BrowseClient />
    </Suspense>
  );
}
