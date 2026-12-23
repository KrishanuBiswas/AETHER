"use client";

import { useCallback, useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export type DetectedPlatform =
  | "android-tv"
  | "android"
  | "ios"
  | "windows"
  | "macos"
  | "linux"
  | "unknown";

function detectPlatform(): DetectedPlatform {
  if (typeof navigator === "undefined") return "unknown";
  const ua = navigator.userAgent || "";
  const platformStr =
    (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData
      ?.platform ||
    navigator.platform ||
    "";

  if (
    /Android TV|GoogleTV|SMART-TV|SmartTV|AFT[A-Z0-9]|BRAVIA|SHIELD|MIBOX|CrKey|Leanback/i.test(
      ua
    )
  ) {
    return "android-tv";
  }
  if (/Android/i.test(ua)) return "android";
  if (
    /iPhone|iPad|iPod/i.test(ua) ||
    (/Macintosh/i.test(ua) && typeof navigator.maxTouchPoints === "number" && navigator.maxTouchPoints > 1)
  ) {
    return "ios";
  }
  if (/Win/i.test(platformStr) || /Windows/i.test(ua)) return "windows";
  if (/Mac/i.test(platformStr) || /Macintosh|Mac OS X/i.test(ua)) return "macos";
  if (/Linux|X11|CrOS/i.test(platformStr) || /Linux|X11/i.test(ua)) return "linux";
  return "windows";
}

function detectStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const mq = window.matchMedia?.("(display-mode: standalone)")?.matches;
  const iosStandalone = Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
  return Boolean(mq || iosStandalone);
}

export function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [platform, setPlatform] = useState<DetectedPlatform>("unknown");
  const [installOutcome, setInstallOutcome] = useState<"idle" | "accepted" | "dismissed">("idle");

  useEffect(() => {
    const syncInitial = () => {
      setPlatform(detectPlatform());
      setInstalled(detectStandalone());
    };
    const frame = window.requestAnimationFrame(syncInitial);

    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
      setInstallOutcome("accepted");
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  const triggerInstall = useCallback(async (): Promise<"prompted" | "ios" | "unavailable"> => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      setInstallOutcome(choice.outcome);
      if (choice.outcome === "accepted") {
        setInstalled(true);
      }
      setDeferredPrompt(null);
      return "prompted";
    }
    if (platform === "ios") {
      return "ios";
    }
    return "unavailable";
  }, [deferredPrompt, platform]);

  return {
    platform,
    isAndroidTv: platform === "android-tv",
    isAndroid: platform === "android" || platform === "android-tv",
    isIos: platform === "ios",
    isWindows: platform === "windows",
    isMacos: platform === "macos",
    isLinux: platform === "linux",
    isDesktop: platform === "windows" || platform === "macos" || platform === "linux",
    isInstalled: installed,
    canPromptInstall: Boolean(deferredPrompt),
    installOutcome,
    triggerInstall,
  };
}
