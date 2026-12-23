"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  Laptop,
  Monitor,
  PlayCircle,
  QrCode,
  Share,
  Smartphone,
  Sparkles,
  Terminal,
  Tv,
} from "lucide-react";
import { AmbientGlow } from "@/components/glass/AmbientGlow";
import { GlassButton, getGlassButtonClasses } from "@/components/glass/GlassButton";
import { GlassPill } from "@/components/glass/GlassPill";
import { Footer } from "@/components/Footer";
import { usePwaInstall } from "@/hooks/usePwaInstall";
import {
  ASSET_FILENAMES,
  DEFAULT_WEB_APP_URL,
  GITHUB_RELEASES_URL,
  GITHUB_REPO,
  LINUX_APPIMAGE_URL,
  LINUX_DEB_URL,
  MACOS_DMG_URL,
  UNIVERSAL_APK_URL,
  WINDOWS_EXE_URL,
  WINDOWS_MSI_URL,
} from "@/lib/release";
import { cn } from "@/lib/utils";

type QrMode = "apk" | "web";

export function DownloadClient() {
  const {
    platform,
    isAndroid,
    isAndroidTv,
    isIos,
    isWindows,
    isMacos,
    isLinux,
    isInstalled,
    canPromptInstall,
    triggerInstall,
  } = usePwaInstall();

  const [qrMode, setQrMode] = useState<QrMode>("apk");
  const [webAppUrl, setWebAppUrl] = useState<string>(DEFAULT_WEB_APP_URL);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [iosHintShown, setIosHintShown] = useState(false);

  useEffect(() => {
    const syncOrigin = () => {
      if (
        typeof window !== "undefined" &&
        window.location.origin &&
        !window.location.origin.includes("localhost")
      ) {
        setWebAppUrl(window.location.origin + "/");
      } else if (typeof window !== "undefined" && DEFAULT_WEB_APP_URL.includes("<USER>")) {
        setWebAppUrl(window.location.origin + "/");
      }
    };
    const frame = window.requestAnimationFrame(syncOrigin);
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2200);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handlePwaClick = async () => {
    const res = await triggerInstall();
    if (res === "ios") setIosHintShown(true);
  };

  const detectedLabel =
    platform === "android-tv"
      ? "Android TV / Google TV"
      : platform === "android"
        ? "Android Phone / Tablet"
        : platform === "ios"
          ? "iOS / iPadOS"
          : platform === "macos"
            ? "macOS"
            : platform === "linux"
              ? "Linux"
              : "Windows";

  const primaryAction = (() => {
    if (isAndroidTv) {
      return {
        label: `Download ${ASSET_FILENAMES.androidApk}`,
        sub: "Universal Android TV & Phone APK (Leanback + D-Pad)",
        href: UNIVERSAL_APK_URL,
      };
    }
    if (isAndroid) {
      return {
        label: `Download ${ASSET_FILENAMES.androidApk}`,
        sub: "Universal Android Phone & Android TV APK",
        href: UNIVERSAL_APK_URL,
      };
    }
    if (isMacos) {
      return {
        label: `Download ${ASSET_FILENAMES.macosDmg}`,
        sub: "Native Tauri v2 Universal DMG (Apple Silicon & Intel)",
        href: MACOS_DMG_URL,
      };
    }
    if (isLinux) {
      return {
        label: `Download ${ASSET_FILENAMES.linuxAppImage}`,
        sub: "Native Tauri v2 AppImage (.deb also available below)",
        href: LINUX_APPIMAGE_URL,
      };
    }
    if (isIos) {
      return {
        label: isInstalled ? "Already Installed" : "Install iOS Web App",
        sub: "Add to Home Screen in Safari for fullscreen standalone playback",
        href: null as string | null,
      };
    }
    return {
      label: `Download ${ASSET_FILENAMES.windowsExe}`,
      sub: "Native Tauri v2 Windows Installer (NSIS .exe · .msi below)",
      href: WINDOWS_EXE_URL,
    };
  })();

  const activeQrUrl = qrMode === "apk" ? UNIVERSAL_APK_URL : webAppUrl;

  const desktopPlatforms = [
    {
      id: "windows",
      name: "Windows",
      subtitle: "Tauri v2 · Win 10 / 11 (x64)",
      badge: "Recommended for PC",
      active: isWindows,
      primaryLabel: "Download .exe",
      primaryFile: ASSET_FILENAMES.windowsExe,
      primaryHref: WINDOWS_EXE_URL,
      secondaryLabel: "MSI Installer",
      secondaryHref: WINDOWS_MSI_URL,
    },
    {
      id: "macos",
      name: "macOS",
      subtitle: "Universal · Apple Silicon & Intel",
      badge: "Overlay Titlebar",
      active: isMacos,
      primaryLabel: "Download .dmg",
      primaryFile: ASSET_FILENAMES.macosDmg,
      primaryHref: MACOS_DMG_URL,
      secondaryLabel: null as string | null,
      secondaryHref: null as string | null,
    },
    {
      id: "linux",
      name: "Linux",
      subtitle: "Tauri v2 · Portable & Debian",
      badge: "AppImage + DEB",
      active: isLinux,
      primaryLabel: "Download .AppImage",
      primaryFile: ASSET_FILENAMES.linuxAppImage,
      primaryHref: LINUX_APPIMAGE_URL,
      secondaryLabel: ".deb Package",
      secondaryHref: LINUX_DEB_URL,
    },
  ];

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#06070a] text-white">
      <AmbientGlow accentColor="#38bdf8" secondaryAccent="#6366f1" />

      {/* Top Glass Header */}
      <header className="sticky top-0 z-30 flex justify-center px-4 pt-5">
        <div className="liquid-glass-dark flex w-full max-w-6xl items-center justify-between rounded-full px-3 py-2 sm:px-4">
          <Link
            href="/"
            className="tv-focus relative z-10 inline-flex items-center gap-2 rounded-full px-2.5 py-1.5 text-xs font-medium text-white/85 transition-colors hover:bg-white/10 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to AETHER</span>
          </Link>

          <div className="relative z-10 flex items-center gap-2">
            <PlayCircle className="h-4.5 w-4.5 text-white" />
            <span className="text-xs font-bold tracking-[0.2em]">AETHER</span>
          </div>

          <a
            href={GITHUB_RELEASES_URL}
            target="_blank"
            rel="noreferrer"
            className="tv-focus relative z-10 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[11px] font-medium text-white/80 hover:bg-white/14 hover:text-white"
          >
            <span className="hidden sm:inline">GitHub Releases</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-6 pb-16 pt-12 sm:px-10 sm:pt-14">
        {/* Hero + Live Primary OS CTA + Scannable QR Card */}
        <section className="grid items-center gap-8 lg:grid-cols-[1.25fr_0.75fr]">
          {/* Left: Auto-detected OS Hero & Primary Download */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="min-w-0 space-y-6"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-sky-300/30 bg-sky-400/12 px-4 py-1.5 text-[11px] font-semibold tracking-[0.14em] text-sky-200 uppercase backdrop-blur-xl">
              <Sparkles className="h-3.5 w-3.5" />
              Detected OS: {detectedLabel}
            </span>

            <div>
              <h1 className="text-4xl font-bold tracking-[-0.04em] text-white sm:text-6xl lg:leading-[1.03]">
                AETHER Everywhere
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/70 sm:text-base">
                Native desktop apps for <strong className="font-medium text-white">Windows</strong>,{" "}
                <strong className="font-medium text-white">macOS</strong>, and{" "}
                <strong className="font-medium text-white">Linux</strong> powered by Tauri v2, plus
                one universal APK for{" "}
                <strong className="font-medium text-white">Android Phone &amp; Android TV</strong>{" "}
                and instant PWA installation on <strong className="font-medium text-white">iOS</strong>.
              </p>
            </div>

            {/* Primary OS-Detected Download Button */}
            <div className="flex flex-col items-start gap-3">
              <div className="flex flex-wrap items-center gap-3">
                {primaryAction.href ? (
                  <a
                    href={primaryAction.href}
                    className={getGlassButtonClasses("primary", "px-7 py-3.5 text-sm")}
                  >
                    <Download className="h-4.5 w-4.5" />
                    {primaryAction.label}
                  </a>
                ) : (
                  <GlassButton
                    variant="primary"
                    onClick={handlePwaClick}
                    className="px-7 py-3.5 text-sm"
                  >
                    <Download className="h-4.5 w-4.5" />
                    {primaryAction.label}
                  </GlassButton>
                )}

                <a
                  href={GITHUB_RELEASES_URL}
                  target="_blank"
                  rel="noreferrer"
                  className={getGlassButtonClasses("glass", "py-3.5")}
                >
                  All Releases
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
              <p className="text-xs text-white/55">{primaryAction.sub}</p>
            </div>

            {/* Icon + TV Banner Identity Preview */}
            <div className="flex flex-wrap items-center gap-5 pt-2">
              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-2.5 pr-4">
                <img
                  src="/icons/icon-192.png"
                  alt="AETHER App Icon"
                  className="h-12 w-12 rounded-xl border border-white/15"
                />
                <div>
                  <p className="text-xs font-semibold text-white">Desktop &amp; Mobile Icon</p>
                  <p className="text-[11px] text-white/50">ICO · ICNS · PNG · Adaptive</p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-2.5 pr-4">
                <img
                  src="/icons/tv-banner.png"
                  alt="AETHER Android TV Banner (320x180)"
                  className="h-12 w-auto rounded-xl border border-white/15"
                />
                <div>
                  <p className="text-xs font-semibold text-white">Android TV Banner</p>
                  <p className="text-[11px] text-white/50">320×180 Leanback Launcher</p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Right: Prominent Frosted-Glass Scan-to-Download QR Card */}
          <motion.aside
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="liquid-glass-dark min-w-0 flex flex-col items-center rounded-3xl p-6 text-center shadow-[0_24px_80px_rgba(0,0,0,0.6),0_0_60px_rgba(56,189,248,0.12)] sm:p-7"
          >
            <div className="relative z-10 flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-sky-200 uppercase">
              <QrCode className="h-4 w-4" />
              Get it on your Phone
            </div>

            <p className="relative z-10 mt-1.5 max-w-xs text-xs text-white/60">
              Scan with your phone camera to install instantly without typing a URL.
            </p>

            {/* Toggle Pill: Direct Android APK vs Web / iOS App */}
            <div
              role="tablist"
              aria-label="QR code destination"
              className="relative z-10 mt-4 flex items-center gap-1 rounded-full border border-white/14 bg-black/45 p-1"
            >
              <GlassPill
                active={qrMode === "apk"}
                onClick={() => setQrMode("apk")}
                layoutId="qr-mode-pill"
                className="px-3.5 py-1.5 text-[11px]"
              >
                Direct Android APK
              </GlassPill>
              <GlassPill
                active={qrMode === "web"}
                onClick={() => setQrMode("web")}
                layoutId="qr-mode-pill"
                className="px-3.5 py-1.5 text-[11px]"
              >
                Web / iOS App
              </GlassPill>
            </div>

            {/* Crisp High-Contrast Scannable QR Container */}
            <div className="relative z-10 mt-5 rounded-2xl bg-white p-4 shadow-[0_14px_38px_rgba(0,0,0,0.45)] ring-1 ring-white/30">
              <QRCodeSVG
                value={activeQrUrl}
                size={188}
                level="M"
                bgColor="#ffffff"
                fgColor="#06070a"
                marginSize={1}
                title={
                  qrMode === "apk"
                    ? "Scan to download AETHER Android APK"
                    : "Scan to open AETHER Web / iOS App"
                }
              />
            </div>

            <p className="relative z-10 mt-3 max-w-[260px] truncate font-mono text-[10px] text-white/50">
              {activeQrUrl}
            </p>

            <button
              type="button"
              onClick={() => handleCopy(activeQrUrl, "qr")}
              className="tv-focus glass-pill-control relative z-10 mt-3 inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-medium text-white"
            >
              {copiedKey === "qr" ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-300" />
                  Link Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Link
                </>
              )}
            </button>

            {qrMode === "apk" && GITHUB_REPO.includes("<USER>") && (
              <p className="relative z-10 mt-2.5 text-[10px] text-amber-200/80">
                Set <code className="font-mono">NEXT_PUBLIC_GITHUB_REPO</code> to your{" "}
                <code className="font-mono">owner/repo</code> slug for live APK downloads.
              </p>
            )}
          </motion.aside>
        </section>

        {/* Laptop / PC Native Desktop Grid (Tauri v2) */}
        <section className="mt-14">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold tracking-[-0.02em] text-white sm:text-2xl">
                Laptop &amp; PC Desktop Apps
              </h2>
              <p className="mt-1 text-xs text-white/55 sm:text-sm">
                Lightweight native wrappers built with Tauri v2 — dark window, 1280×800 defaults,
                and translucent overlay titlebar on macOS.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[11px] font-medium text-white/75">
              <Monitor className="h-3.5 w-3.5 text-sky-300" />
              GitHub Actions Matrix Build
            </span>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {desktopPlatforms.map((os) => (
              <div
                key={os.id}
                className={cn(
                  "liquid-glass-dark flex flex-col justify-between rounded-3xl p-6",
                  os.active && "ring-2 ring-sky-400/75 shadow-[0_22px_64px_rgba(56,189,248,0.2)]"
                )}
              >
                <div className="relative z-10">
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.08] text-white">
                      <Laptop className="h-5 w-5" />
                    </span>
                    <span
                      className={cn(
                        "rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase",
                        os.active
                          ? "border-sky-300/45 bg-sky-400/18 text-sky-200"
                          : "border-white/14 bg-white/[0.06] text-white/60"
                      )}
                    >
                      {os.active ? "Your OS" : os.badge}
                    </span>
                  </div>

                  <h3 className="mt-4 text-lg font-semibold text-white">{os.name}</h3>
                  <p className="mt-0.5 text-xs text-white/55">{os.subtitle}</p>
                  <p className="mt-3 truncate font-mono text-[10px] text-white/40">
                    {os.primaryFile}
                  </p>
                </div>

                <div className="relative z-10 mt-5 flex flex-wrap gap-2">
                  <a
                    href={os.primaryHref}
                    className={getGlassButtonClasses(
                      os.active ? "primary" : "glass",
                      "px-4 py-2 text-xs"
                    )}
                  >
                    <Download className="h-3.5 w-3.5" />
                    {os.primaryLabel}
                  </a>

                  {os.secondaryHref && os.secondaryLabel && (
                    <a
                      href={os.secondaryHref}
                      className={getGlassButtonClasses("subtle", "py-2 text-xs")}
                    >
                      {os.secondaryLabel}
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Phone & TV Section */}
        <section className="mt-10 grid gap-6 md:grid-cols-2">
          {/* Android Phone & Android TV */}
          <div
            className={cn(
              "liquid-glass-dark min-w-0 flex flex-col justify-between overflow-hidden rounded-3xl p-6 sm:p-8",
              isAndroid && "ring-2 ring-sky-400/75 shadow-[0_24px_70px_rgba(56,189,248,0.22)]"
            )}
          >
            <div className="relative z-10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.08] text-emerald-300">
                    {isAndroidTv ? <Tv className="h-5 w-5" /> : <Smartphone className="h-5 w-5" />}
                  </span>
                  <div>
                    <h2 className="text-lg font-semibold text-white">Android Phone &amp; TV</h2>
                    <p className="text-xs text-white/55">Single Universal Capacitor APK</p>
                  </div>
                </div>
                {isAndroid && (
                  <span className="rounded-full border border-sky-300/40 bg-sky-400/15 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-sky-200 uppercase">
                    Your Device
                  </span>
                )}
              </div>

              <p className="mt-4 text-xs leading-relaxed text-white/70 sm:text-sm">
                One APK supports touchscreens and Android TV / Google TV Leanback launchers,
                with spatial D-pad navigation and a 320×180 TV banner.
              </p>

              <div className="mt-5 flex flex-wrap gap-2.5">
                <a
                  href={UNIVERSAL_APK_URL}
                  className={getGlassButtonClasses(
                    isAndroid ? "primary" : "glass",
                    "px-5 py-2.5"
                  )}
                >
                  <Download className="h-4 w-4" />
                  Download {ASSET_FILENAMES.androidApk}
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy(UNIVERSAL_APK_URL, "apk-card")}
                  className="tv-focus glass-pill-control inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-medium text-white"
                >
                  {copiedKey === "apk-card" ? (
                    <Check className="h-3.5 w-3.5 text-emerald-300" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  Copy APK Link
                </button>
              </div>
            </div>

            <div className="relative z-10 mt-6 border-t border-white/10 pt-5">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-white/90">
                <Terminal className="h-3.5 w-3.5 text-sky-300" />
                Android TV Sideload (Downloader / ADB)
              </div>
              <ol className="space-y-1.5 text-xs leading-relaxed text-white/65">
                <li>1. Enable <em>Install unknown apps</em> in Developer Options on your TV.</li>
                <li>2. Paste the APK URL in <strong>Downloader</strong> — or run via ADB:</li>
              </ol>
              <div className="mt-2 flex min-w-0 max-w-full items-center gap-2 overflow-hidden rounded-xl border border-white/12 bg-black/50 px-3 py-2">
                <code className="block min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-mono text-[11px] text-emerald-200 no-scrollbar">
                  adb connect &lt;TV_IP&gt; && adb install app-universal.apk
                </code>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy("adb connect <TV_IP> && adb install app-universal.apk", "adb")
                  }
                  aria-label="Copy ADB install command"
                  className="tv-focus shrink-0 cursor-pointer rounded-lg p-1 text-white/60 hover:bg-white/10 hover:text-white"
                >
                  {copiedKey === "adb" ? (
                    <Check className="h-3.5 w-3.5 text-emerald-300" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* iOS & Web PWA */}
          <div
            className={cn(
              "liquid-glass-dark min-w-0 flex flex-col justify-between overflow-hidden rounded-3xl p-6 sm:p-8",
              isIos && "ring-2 ring-sky-400/75 shadow-[0_24px_70px_rgba(56,189,248,0.22)]"
            )}
          >
            <div className="relative z-10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.08] text-sky-300">
                    <Share className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="text-lg font-semibold text-white">iOS &amp; Instant Web PWA</h2>
                    <p className="text-xs text-white/55">Zero App Store · Offline Shell Cache</p>
                  </div>
                </div>
                {isIos && (
                  <span className="rounded-full border border-sky-300/40 bg-sky-400/15 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-sky-200 uppercase">
                    Your Device
                  </span>
                )}
              </div>

              <p className="mt-4 text-xs leading-relaxed text-white/70 sm:text-sm">
                On iPhone, iPad, or any Chromium browser, install AETHER straight to your home
                screen or desktop dock as a standalone dark app.
              </p>

              <div className="mt-5">
                {isInstalled ? (
                  <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/35 bg-emerald-400/15 px-5 py-2.5 text-sm font-medium text-emerald-200">
                    <Check className="h-4 w-4" />
                    Installed on this device
                  </span>
                ) : (
                  <GlassButton
                    variant={isIos || canPromptInstall ? "primary" : "glass"}
                    onClick={handlePwaClick}
                    className="px-5 py-2.5"
                  >
                    <Download className="h-4 w-4" />
                    {canPromptInstall
                      ? "Install PWA Now"
                      : isIos
                        ? "iOS Safari Install Steps"
                        : "Use Browser Install Icon"}
                  </GlassButton>
                )}

                {iosHintShown && (
                  <div className="mt-3 rounded-2xl border border-sky-300/25 bg-sky-400/10 px-4 py-3 text-xs text-sky-100">
                    Tap <strong>Share</strong> in Safari&apos;s toolbar → select{" "}
                    <strong>Add to Home Screen</strong> → tap <strong>Add</strong>.
                  </div>
                )}
              </div>
            </div>

            <div className="relative z-10 mt-6 grid gap-3 border-t border-white/10 pt-5 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
                <h3 className="text-xs font-semibold text-white">iOS / iPadOS (Safari)</h3>
                <p className="mt-1.5 text-[11px] leading-relaxed text-white/65">
                  Open in Safari → Tap <strong className="text-white/90">Share</strong> →{" "}
                  <strong className="text-white/90">Add to Home Screen</strong>.
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
                <h3 className="text-xs font-semibold text-white">Chrome / Edge Web App</h3>
                <p className="mt-1.5 text-[11px] leading-relaxed text-white/65">
                  Click <strong className="text-white/90">Install App</strong> in the navbar or the
                  address-bar install badge.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* TV Remote Controls Legend */}
        <section className="liquid-glass-dark mt-8 rounded-3xl p-6 sm:p-7">
          <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-sm font-semibold text-white">TV Remote &amp; Keyboard Controls</h2>
              <p className="mt-1 text-xs text-white/60">
                Full D-pad spatial navigation across desktop apps, web browsers, and Android TV.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-[11px] text-white/80">
              <span className="rounded-xl border border-white/15 bg-white/[0.07] px-3 py-1.5">
                ↑ ↓ ← → Navigate / ±10s Seek
              </span>
              <span className="rounded-xl border border-white/15 bg-white/[0.07] px-3 py-1.5">
                Enter / Space Select or Play/Pause
              </span>
              <span className="rounded-xl border border-white/15 bg-white/[0.07] px-3 py-1.5">
                Esc / Back Go Back
              </span>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
