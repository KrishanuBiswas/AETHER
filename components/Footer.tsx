"use client";

import Link from "next/link";
import { PlayCircle } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-14 border-t border-white/10 bg-white/[0.03] px-6 py-8 backdrop-blur-xl sm:px-10 lg:px-14">
      <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
        <div className="inline-flex items-center gap-2 text-white">
          <PlayCircle className="h-5 w-5" />
          <span className="text-sm font-bold tracking-[0.22em]">AETHER</span>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-white/65">
          <Link
            href="/browse/"
            className="tv-focus rounded-full font-medium text-white/85 transition-colors hover:text-white"
          >
            Browse All Apps
          </Link>
          <Link
            href="/download/"
            className="tv-focus rounded-full font-medium text-sky-300 transition-colors hover:text-sky-200"
          >
            Download &amp; Install
          </Link>
        </div>
      </div>
    </footer>
  );
}
