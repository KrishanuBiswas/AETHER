"use client";

import { useCallback } from "react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import type { ContinueWatchingEntry } from "@/types/media";

const STORAGE_KEY = "aether_continue_watching_v1";
const MAX_ENTRIES = 12;
const EMPTY_ENTRIES: ContinueWatchingEntry[] = [];

export function useContinueWatching() {
  const [entries, setEntries, hydrated] = useLocalStorage<ContinueWatchingEntry[]>(
    STORAGE_KEY,
    EMPTY_ENTRIES
  );

  const saveProgress = useCallback(
    (entry: Omit<ContinueWatchingEntry, "updatedAt">) => {
      if (!entry.mediaId || !Number.isFinite(entry.currentTime) || entry.currentTime < 3) {
        return;
      }

      setEntries((prev) => {
        // Remove entry when practically finished (>= 96%)
        if (entry.duration > 0 && entry.currentTime / entry.duration >= 0.96) {
          return prev.filter((item) => item.mediaId !== entry.mediaId);
        }

        const nextEntry: ContinueWatchingEntry = {
          ...entry,
          updatedAt: Date.now(),
        };
        const rest = prev.filter((item) => item.mediaId !== entry.mediaId);
        return [nextEntry, ...rest].slice(0, MAX_ENTRIES);
      });
    },
    [setEntries]
  );

  const getProgress = useCallback(
    (mediaId: string): ContinueWatchingEntry | undefined =>
      entries.find((item) => item.mediaId === mediaId),
    [entries]
  );

  const removeEntry = useCallback(
    (mediaId: string) => {
      setEntries((prev) => prev.filter((item) => item.mediaId !== mediaId));
    },
    [setEntries]
  );

  const clearAll = useCallback(() => {
    setEntries([]);
  }, [setEntries]);

  return {
    entries,
    hydrated,
    saveProgress,
    getProgress,
    removeEntry,
    clearAll,
  };
}
