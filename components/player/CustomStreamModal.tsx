"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Link2, Play, Sparkles, X } from "lucide-react";
import {
  PRESET_TEST_STREAMS,
  detectStreamFormat,
  isValidStreamUrl,
} from "@/lib/streams";
import type { StreamSource } from "@/types/media";

interface CustomStreamModalProps {
  open: boolean;
  currentUrl: string;
  onClose: () => void;
  onApplyStream: (stream: StreamSource) => void;
}

export function CustomStreamModal({
  open,
  currentUrl,
  onClose,
  onApplyStream,
}: CustomStreamModalProps) {
  const [urlInput, setUrlInput] = useState(currentUrl);
  const [labelInput, setLabelInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const frame = window.requestAnimationFrame(() => {
      setUrlInput(currentUrl);
      setError(null);
    });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, currentUrl, onClose]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = urlInput.trim();
    if (!isValidStreamUrl(trimmed)) {
      setError("Please enter a valid http:// or https:// .m3u8 or .mp4 stream URL.");
      return;
    }

    setError(null);
    const format = detectStreamFormat(trimmed);
    onApplyStream({
      id: `custom-${Date.now()}`,
      label: labelInput.trim() || (format === "hls" ? "Custom HLS Stream" : "Custom MP4 Stream"),
      url: trimmed,
      format,
      sourceLabel: "User-Provided Legal Stream URL",
      licenseNote: "Verify you have rights to stream this URL.",
      subtitleUrl: "/subtitles/aether-demo.vtt",
      subtitleLabel: "English (Info)",
    });
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="custom-stream-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-2xl"
        >
          <motion.div
            key="custom-stream-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Stream Custom URL"
            onClick={(e) => e.stopPropagation()}
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 12 }}
            transition={{ type: "spring", stiffness: 390, damping: 32 }}
            className="liquid-glass-dark w-full max-w-xl rounded-3xl p-6 sm:p-7"
          >
            <div className="relative z-10 flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.08] text-sky-300">
                  <Link2 className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-lg font-semibold tracking-tight text-white">
                    Stream Custom URL
                  </h2>
                  <p className="text-xs text-white/55">
                    Test any legal adaptive HLS (.m3u8) or direct .mp4 link.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close custom stream modal"
                className="cursor-pointer rounded-full p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="relative z-10 mt-6 space-y-4">
              <div>
                <label
                  htmlFor="custom-stream-url"
                  className="mb-1.5 block text-xs font-medium text-white/75"
                >
                  Stream URL (.m3u8 or .mp4)
                </label>
                <input
                  id="custom-stream-url"
                  type="url"
                  required
                  value={urlInput}
                  onChange={(e) => {
                    setUrlInput(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8"
                  className="w-full rounded-2xl border border-white/15 bg-black/45 px-4 py-3 text-sm text-white placeholder:text-white/35 transition-all duration-200 focus:border-sky-400/70 focus:bg-black/60 focus:outline-none focus:ring-2 focus:ring-sky-400/25 focus-visible:shadow-none"
                />
                {error && <p className="mt-1.5 text-xs text-rose-300">{error}</p>}
              </div>

              <div>
                <label
                  htmlFor="custom-stream-label"
                  className="mb-1.5 block text-xs font-medium text-white/75"
                >
                  Display Title (optional)
                </label>
                <input
                  id="custom-stream-label"
                  type="text"
                  value={labelInput}
                  onChange={(e) => setLabelInput(e.target.value)}
                  placeholder="e.g., My Open HLS Test Stream"
                  className="w-full rounded-2xl border border-white/15 bg-black/45 px-4 py-2.5 text-sm text-white placeholder:text-white/35 transition-all duration-200 focus:border-sky-400/70 focus:bg-black/60 focus:outline-none focus:ring-2 focus:ring-sky-400/25 focus-visible:shadow-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="cursor-pointer rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 text-xs font-medium text-white/80 hover:bg-white/12"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-white px-5 py-2 text-xs font-semibold text-[#06070a] transition-transform hover:scale-[1.03]"
                >
                  <Play className="h-3.5 w-3.5 fill-[#06070a]" />
                  Load Stream
                </button>
              </div>
            </form>

            {/* Quick Legal Presets */}
            <div className="relative z-10 mt-6 border-t border-white/10 pt-5">
              <div className="mb-3 flex items-center gap-1.5 text-xs font-medium text-white/70">
                <Sparkles className="h-3.5 w-3.5 text-sky-300" />
                Verified Open Test Streams
              </div>
              <div className="grid gap-2">
                {PRESET_TEST_STREAMS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      onApplyStream(preset);
                      onClose();
                    }}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-left transition-colors hover:border-white/25 hover:bg-white/[0.09]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-white">
                        {preset.label}
                      </p>
                      <p className="truncate text-[10px] text-white/50">
                        {preset.sourceLabel}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[10px] font-medium text-sky-200">
                      Play
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
