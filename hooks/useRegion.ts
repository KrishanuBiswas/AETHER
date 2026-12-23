"use client";

import { useCallback } from "react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { isValidRegion } from "@/lib/providers";
import type { RegionCode } from "@/types/media";

const STORAGE_KEY = "aether_watch_region_v1";
const DEFAULT_REGION: RegionCode = "IN";

export function useRegion() {
  const [rawRegion, setRawRegion, hydrated] = useLocalStorage<RegionCode>(
    STORAGE_KEY,
    DEFAULT_REGION
  );

  const region: RegionCode = isValidRegion(rawRegion) ? rawRegion : DEFAULT_REGION;

  const setRegion = useCallback(
    (next: RegionCode) => {
      if (isValidRegion(next)) {
        setRawRegion(next);
      }
    },
    [setRawRegion]
  );

  return { region, setRegion, hydrated };
}
