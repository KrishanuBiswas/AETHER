"use client";

import { useEffect } from "react";

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    if (window.location.protocol !== "https:" && window.location.hostname !== "localhost") {
      return;
    }

    // Avoid interfering with Capacitor native asset protocol if bundled
    if (window.location.hostname === "localhost" && /Capacitor/i.test(navigator.userAgent)) {
      return;
    }

    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Service worker registration is progressive enhancement
    });
  }, []);

  return null;
}
