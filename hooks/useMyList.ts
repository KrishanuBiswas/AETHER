"use client";

import { useCallback } from "react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import type { MediaItem } from "@/types/media";

const STORAGE_KEY = "aether_my_list_v1";
const EMPTY_MY_LIST: MediaItem[] = [];

export function useMyList() {
  const [items, setItems, hydrated] = useLocalStorage<MediaItem[]>(STORAGE_KEY, EMPTY_MY_LIST);

  const isInList = useCallback(
    (mediaId: string) => items.some((entry) => entry.id === mediaId),
    [items]
  );

  const toggleItem = useCallback(
    (item: MediaItem) => {
      setItems((prev) => {
        const exists = prev.some((entry) => entry.id === item.id);
        if (exists) {
          return prev.filter((entry) => entry.id !== item.id);
        }
        return [item, ...prev];
      });
    },
    [setItems]
  );

  const removeItem = useCallback(
    (mediaId: string) => {
      setItems((prev) => prev.filter((entry) => entry.id !== mediaId));
    },
    [setItems]
  );

  return {
    myList: items,
    hydrated,
    isInList,
    toggleItem,
    removeItem,
  };
}
