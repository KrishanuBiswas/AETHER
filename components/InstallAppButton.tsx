"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Check, Download, Share, X } from "lucide-react";
import { usePwaInstall } from "@/hooks/usePwaInstall";
import { cn } from "@/lib/utils";

interface InstallAppButtonProps {
  className?: string;
}

export function InstallAppButton({ className }: InstallAppButtonProps) {
  const { isInstalled, isIos, canPromptInstall, triggerInstall } = usePwaInstall();
  const [showIosTip, setShowIosTip] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showIosTip) return;
    const onDocClick = (event: MouseEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) {
        setShowIosTip(false);
      }
    };
    window.addEventListener("mousedown", onDocClick);
    return () => window.removeEventListener("mousedown", onDocClick);
  }, [showIosTip]);

  if (isInstalled) {
    return (
      <span
        className={cn(
          "hidden items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1.5 text-[11px] font-medium text-emerald-200 xl:inline-flex",
          className
        )}
      >
        <Check className="h-3.5 w-3.5" />
        Installed
      </span>
    );
  }

  const handleClick = async () => {
    const outcome = await triggerInstall();
    if (outcome === "ios") {
      setShowIosTip((prev) => !prev);
    }
  };

  // When native prompt is available OR iOS Safari, trigger button directly; otherwise link cleanly to /download
  return (
    <div ref={wrapRef} className="relative">
      {canPromptInstall || isIos ? (
        <motion.button
          type="button"
          onClick={handleClick}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          className={cn(
            "tv-focus flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-white/18 bg-white/[0.11] p-2 text-xs font-medium whitespace-nowrap text-white backdrop-blur-xl transition-colors hover:bg-white/[0.19] sm:px-3 sm:py-1.5",
            className
          )}
          aria-label="Install AETHER App"
        >
          <Download className="h-3.5 w-3.5 text-sky-300" />
          <span className="hidden lg:inline">Install App</span>
        </motion.button>
      ) : (
        <Link
          href="/download/"
          aria-label="Install or download AETHER app"
          className={cn(
            "tv-focus flex shrink-0 items-center gap-1.5 rounded-full border border-white/18 bg-white/[0.11] p-2 text-xs font-medium whitespace-nowrap text-white backdrop-blur-xl transition-colors hover:bg-white/[0.19] sm:px-3 sm:py-1.5",
            className
          )}
        >
          <Download className="h-3.5 w-3.5 text-sky-300" />
          <span className="hidden lg:inline">Install App</span>
        </Link>
      )}

      {/* iOS Safari Glass Tooltip */}
      <AnimatePresence>
        {showIosTip && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="liquid-glass-dark absolute right-0 top-12 z-50 w-72 rounded-2xl bg-[#0a0d16]/94 p-4 text-xs text-white/85 shadow-[0_20px_50px_rgba(0,0,0,0.75)]"
          >
            <div className="relative z-10 flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 font-semibold text-white">
                <Share className="h-4 w-4 text-sky-300" />
                Install on iOS Safari
              </div>
              <button
                type="button"
                onClick={() => setShowIosTip(false)}
                aria-label="Close install tip"
                className="tv-focus cursor-pointer rounded-full p-0.5 text-white/60 hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="relative z-10 mt-2 leading-relaxed text-white/75">
              Tap the <span className="font-semibold text-white">Share</span> button in Safari,
              then choose <span className="font-semibold text-white">Add to Home Screen</span> for
              a fullscreen app experience.
            </p>
            <Link
              href="/download/"
              onClick={() => setShowIosTip(false)}
              className="tv-focus relative z-10 mt-3 inline-flex items-center gap-1.5 text-[11px] font-medium text-sky-300 hover:text-sky-200"
            >
              View all platforms &amp; Android TV →
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
