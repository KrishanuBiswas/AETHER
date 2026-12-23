"use client";

import { useCallback, useSyncExternalStore } from "react";

const STORAGE_EVENT = "aether:local-storage";

function subscribeToKey(key: string, onChange: () => void) {
  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === key) onChange();
  };
  const handleCustom = (event: Event) => {
    const customEvent = event as CustomEvent<{ key: string }>;
    if (!customEvent.detail || customEvent.detail.key === key) onChange();
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(STORAGE_EVENT, handleCustom);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(STORAGE_EVENT, handleCustom);
  };
}

const rawCache = new Map<string, { raw: string | null; parsed: unknown }>();

function readSnapshot<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    const cached = rawCache.get(key);
    if (cached && cached.raw === raw) {
      return cached.parsed as T;
    }
    const parsed = raw !== null ? (JSON.parse(raw) as T) : fallback;
    rawCache.set(key, { raw, parsed });
    return parsed;
  } catch {
    return fallback;
  }
}

export function useLocalStorage<T>(key: string, initialValue: T) {
  const value = useSyncExternalStore(
    useCallback((onChange) => subscribeToKey(key, onChange), [key]),
    () => readSnapshot(key, initialValue),
    () => initialValue
  );

  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const setStoredValue = useCallback(
    (next: T | ((prev: T) => T)) => {
      const current = readSnapshot(key, initialValue);
      const resolved = next instanceof Function ? next(current) : next;
      try {
        const serialized = JSON.stringify(resolved);
        window.localStorage.setItem(key, serialized);
        rawCache.set(key, { raw: serialized, parsed: resolved });
        window.dispatchEvent(new CustomEvent(STORAGE_EVENT, { detail: { key } }));
      } catch {
        // Ignore quota / private browsing errors
      }
    },
    [key, initialValue]
  );

  return [value, setStoredValue, hydrated] as const;
}
