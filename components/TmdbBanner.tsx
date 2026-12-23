"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, X } from "lucide-react";

interface TmdbBannerProps {
  warning?: string;
}

export function TmdbBanner({ warning }: TmdbBannerProps) {
  const [dismissed, setDismissed] = useState(false);
  const message =
    warning ||
    "Missing TMDB key in .env.local (set NEXT_PUBLIC_TMDB_ACCESS_TOKEN or NEXT_PUBLIC_TMDB_API_KEY) — displaying local showcase catalog.";

  const isError = /401|HTTP|Network blocked|failed/i.test(message);

  return (
    <AnimatePresence>
      {!dismissed && (
        <motion.div
          role="status"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-auto mx-auto max-w-4xl px-4 sm:px-6"
        >
          <div
            className={`liquid-glass-dark flex items-center justify-between gap-3 rounded-2xl px-4 py-2.5 text-xs ${
              isError
                ? "border-rose-400/35 bg-rose-950/60 text-rose-100"
                : "border-amber-300/30 bg-[#0d1018]/78 text-white/90"
            }`}
          >
            <div className="relative z-10 flex items-center gap-2.5">
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ring-1 ${
                  isError
                    ? "bg-rose-400/20 text-rose-300 ring-rose-300/35"
                    : "bg-amber-400/18 text-amber-300 ring-amber-300/30"
                }`}
              >
                <AlertTriangle className="h-3.5 w-3.5" />
              </span>
              <p className="leading-relaxed">
                <span className="font-semibold text-white">
                  {isError ? "TMDB API Error: " : "TMDB Notice: "}
                </span>
                {message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label="Dismiss TMDB banner"
              className="tv-focus relative z-10 shrink-0 cursor-pointer rounded-full p-1 text-white/65 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
