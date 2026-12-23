"use client";

import { useState } from "react";
import type { WatchProvider } from "@/types/media";
import { getProviderLogoUrl } from "@/lib/providers";
import { cn, hexToRgba } from "@/lib/utils";

interface ProviderLogoProps {
  provider: WatchProvider;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<ProviderLogoProps["size"]>, string> = {
  xs: "h-5 w-5 rounded-md text-[8px]",
  sm: "h-7 w-7 rounded-lg text-[9px]",
  md: "h-9 w-9 rounded-xl text-[10px]",
  lg: "h-11 w-11 rounded-2xl text-[11px]",
};

export function ProviderLogo({ provider, size = "md", className }: ProviderLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const logoUrl = getProviderLogoUrl(provider.logoPath);

  if (logoUrl && !imgFailed) {
    return (
      <img
        src={logoUrl}
        alt={provider.displayName}
        onError={() => setImgFailed(true)}
        className={cn(
          "shrink-0 object-cover ring-1 ring-white/20 shadow-sm",
          SIZE_CLASSES[size],
          className
        )}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center font-extrabold tracking-tight text-white shadow-sm ring-1 ring-white/20 select-none",
        SIZE_CLASSES[size],
        className
      )}
      style={{
        background: provider.badgeBg,
        boxShadow: `inset 0 1px 0 rgba(255,255,255,0.22), 0 4px 12px ${hexToRgba(provider.accentColor, 0.25)}`,
        color:
          provider.providerId === 8
            ? "#ff3b47"
            : provider.providerId === 15
              ? "#1CE783"
              : provider.providerId === 283
                ? "#FF9A47"
                : "#ffffff",
      }}
    >
      {provider.monogram}
    </span>
  );
}
