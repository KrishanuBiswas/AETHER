# AETHER — Liquid Glass Streaming App (Web · Windows · macOS · Linux · iOS · Android · TV)

![Next.js](https://img.shields.io/badge/Next.js-16_Static_Export-000000?style=for-the-badge&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Tauri v2](https://img.shields.io/badge/Tauri_v2-Win_%7C_Mac_%7C_Linux-24C8DB?style=for-the-badge&logo=tauri&logoColor=white)
![Capacitor](https://img.shields.io/badge/Capacitor-Android_%2B_TV-119EFF?style=for-the-badge&logo=capacitor&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-iOS_%26_Web-A855F7?style=for-the-badge)
![HLS.js](https://img.shields.io/badge/HLS.js-Adaptive_Bitrate-22C55E?style=for-the-badge)

A portfolio-grade, **100% legal OTT streaming application** blending **Apple TV+'s translucent Liquid Glass minimalism** with **Netflix's high-density discovery and binge-watching UX** — shipping natively to **every screen** from a single codebase.

---

## Download & Install Everywhere

All native installers are built automatically and published to **one unified GitHub Release** on every `v*` tag push.

| Platform | Package / Format | Permanent Direct Download |
| --- | --- | --- |
| **Windows (10/11)** | NSIS Installer (`.exe`) | [`AETHER-Windows-Setup.exe`](https://github.com/KrishanuBiswas/AETHER/releases/latest/download/AETHER-Windows-Setup.exe) |
| **Windows (10/11)** | Enterprise Installer (`.msi`) | [`AETHER-Windows.msi`](https://github.com/KrishanuBiswas/AETHER/releases/latest/download/AETHER-Windows.msi) |
| **macOS** | Universal `.dmg` (Apple Silicon + Intel) | [`AETHER-macOS-Universal.dmg`](https://github.com/KrishanuBiswas/AETHER/releases/latest/download/AETHER-macOS-Universal.dmg) |
| **Linux** | Portable `.AppImage` | [`AETHER-Linux.AppImage`](https://github.com/KrishanuBiswas/AETHER/releases/latest/download/AETHER-Linux.AppImage) |
| **Linux (Debian/Ubuntu)** | Package (`.deb`) | [`AETHER-Linux.deb`](https://github.com/KrishanuBiswas/AETHER/releases/latest/download/AETHER-Linux.deb) |
| **Android Phone & Android TV** | Universal APK (Leanback + D-Pad) | [`app-universal.apk`](https://github.com/KrishanuBiswas/AETHER/releases/latest/download/app-universal.apk) |
| **iOS / Web / Desktop PWA** | Standalone Web App | Open the hosted site → **Install App** (or Safari → **Share → Add to Home Screen**) |

### Scan to Download Android / TV APK

<p align="left">
  <img src="./public/icons/qr-android-apk.png" alt="QR Code to download latest AETHER Android APK" width="180" />
</p>

*(Scan with your phone camera to jump directly to `https://github.com/KrishanuBiswas/AETHER/releases/latest/download/app-universal.apk`. Regenerate after changing your repo slug with `NEXT_PUBLIC_GITHUB_REPO=owner/repo node scripts/generate-qr.mjs`.)*

### Quick 3-Step Android TV Sideload Guide

1. **Enable unknown apps on your TV:** Open **Settings → Device Preferences → Security & Restrictions** (or **Apps → Special app access → Install unknown apps**) and enable your downloader or ADB.
2. **Download via Downloader app** *(no PC required)*: Install **Downloader by AFTVnews** from the Play Store, paste `https://github.com/KrishanuBiswas/AETHER/releases/latest/download/app-universal.apk`, and click **Install**.
3. **Or install over ADB** *(from your laptop)*:
   ```bash
   adb connect <ANDROID_TV_IP>:5555
   curl -LO https://github.com/KrishanuBiswas/AETHER/releases/latest/download/app-universal.apk
   adb install -r app-universal.apk
   ```

---

## Highlights & Design System

- **Apple TV+ "Liquid Glass" Material Layer**
  - Detached, floating frosted-glass navbar pill (`backdrop-blur-2xl`, specular masked 1px rim highlight, subtle anti-banding noise dither) that transitions gracefully on scroll.
  - Dynamic **Ambient Color Bleed** that shifts smoothly behind the hero and active cards.
  - **3D Parallax Tilt Cards** using `motion/react` spring physics and mouse-tracked glossy specular sheen reflections.
  - Tiered `prefers-reduced-motion` (`<MotionConfig reducedMotion="user">`) and `prefers-reduced-transparency` fallbacks.
- **Native Desktop Experience (Tauri v2)**
  - Wraps Next.js static export (`../out`) with ultra-lightweight native binaries for Windows, macOS, and Linux.
  - Dark `#000000` startup surface, `1280×800` default window, and translucent macOS **Overlay** titlebar (`hiddenTitle: true`).
  - Bundles `.exe` (NSIS), `.msi`, universal `.dmg`, `.AppImage`, and `.deb`.
- **TV Remote & D-Pad Spatial Navigation**
  - 2D geometric arrow-key navigation across cards, navbar pills, dialogs, and `/download`.
  - Bright Apple TV–style focused glass ring (`focus-visible:ring-2 focus-visible:ring-white focus-visible:scale-105`) on cards, nav items, and player controls.
  - Auto-scrolling carousels keep focused cards centered on TV screens.
  - Inside `/watch/[id]`: `Enter` / `Space` = Play/Pause, `←` / `→` = ±10s skip, `↑` / `↓` = show controls, `Esc` / `Backspace` = close menu or go back.
- **Live Scannable `/download` Page**
  - Auto-detects visitor OS (`Windows`, `macOS`, `Linux`, `Android Phone`, `Android TV / Google TV`, `iOS`) and promotes the matching primary download button at the top.
  - Includes a frosted-glass **"Get it on your Phone"** card powered by [`qrcode.react`](https://github.com/zpao/qrcode.react) (`QRCodeSVG`, `level="M"`) with a toggle pill switching between **Direct Android APK** and **Web / iOS App**, plus one-click **Copy Link**.
- **Netflix High-Density Discovery & Custom HLS Player**
  - Full-bleed hero with muted **Live HLS Preview**, *Continue Watching* (5s LocalStorage auto-save), *My List*, *Top 10 Today*, *Trending Now*, *Aether Originals*, *Action & Thrillers*, *Sci-Fi*, *Top Rated TV*, Spotlight Search (`Cmd/Ctrl + K`), and Detail Modal with YouTube trailer support.
  - `/watch/[id]` powered by [`hls.js`](https://github.com/video-dev/hls.js) with auto-hiding frosted dock, buffered scrubbing bar, `hls.levels` quality picker, playback speed (`0.5x`–`2x`), WebVTT captions (`CC`), fullscreen, and **Stream Custom URL** modal.

---

## Automated Multi-Platform Release Workflow (`.github/workflows/release.yml`)

Push a version tag (`v1.0.0`) or run **Actions → Multi-Platform Release → Run workflow**:

```bash
git tag v1.0.0
git push origin v1.0.0
```

Three coordinated jobs run automatically and upload everything into the **same GitHub Release**:
1. **`create-release`:** Creates/updates the GitHub Release for the tag with a download summary table.
2. **`build-desktop`** *(matrix: `windows-latest`, `macos-latest` with `--target universal-apple-darwin`, `ubuntu-22.04`)*: Builds native Tauri v2 desktop installers via [`tauri-apps/tauri-action@v1`](https://github.com/tauri-apps/tauri-action) and publishes stable filenames (`AETHER-Windows-Setup.exe`, `AETHER-Windows.msi`, `AETHER-macOS-Universal.dmg`, `AETHER-Linux.AppImage`, `AETHER-Linux.deb`).
3. **`build-android`:** Builds the Next.js static export (`/out`), runs `npx cap sync android`, compiles with Gradle (`assembleRelease` when signing secrets are provided, else `assembleDebug`), and uploads `app-universal.apk`.

Optional GitHub secrets/variables:
- **Secrets:** `NEXT_PUBLIC_TMDB_ACCESS_TOKEN` or `NEXT_PUBLIC_TMDB_API_KEY`, `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`
- **Variables:** `NEXT_PUBLIC_SITE_URL` *(used by the "Web / iOS App" QR code toggle)*

---

## Local Development

```bash
pnpm install
cp .env.example .env.local
pnpm run dev

# Regenerate icons & README QR code (optional)
node scripts/generate-icons.mjs
pnpm exec tauri icon public/icons/icon-512.png
node scripts/generate-qr.mjs

# Build static export into /out & sync Android
pnpm run build
npx cap sync android

# Launch native desktop app (requires Rust + Cargo)
pnpm exec tauri dev
```

---

## Project Structure

```text
aether-ott/
├── .github/workflows/release.yml  # Unified Win/Mac/Linux (Tauri) + Android/TV (Capacitor) CI
├── src-tauri/                     # Tauri v2 desktop project (frontendDist: "../out")
│   ├── tauri.conf.json            # 1280x800, #000000, macOS Overlay titlebar, NSIS/MSI/DMG/AppImage/DEB
│   └── icons/                     # Generated .ico, .icns, PNG, Appx, iOS, Android icons
├── android/                       # Capacitor Android + Android TV (Leanback) project
├── app/
│   ├── layout.tsx                 # Inter font, PWA metadata, SW & SpatialNav providers
│   ├── page.tsx                   # Discovery homepage
│   ├── download/page.tsx          # OS auto-detect + live QR code download hub
│   └── watch/[id]/page.tsx        # Static-export-safe adaptive HLS player route
├── components/
│   ├── glass/                     # Liquid Glass primitives
│   ├── player/                    # VideoPlayer (hls.js), WatchRouteClient, CustomStreamModal
│   ├── DownloadClient.tsx         # Desktop/Mobile/TV download grid & QRCodeSVG toggle card
│   ├── InstallAppButton.tsx       # Navbar PWA install trigger + iOS Safari tooltip
│   ├── SpatialNavProvider.tsx     # Global D-Pad / TV remote 2D focus navigation
│   └── ServiceWorkerRegister.tsx  # Offline shell SW registration
├── public/
│   ├── manifest.json              # Standalone Web App Manifest
│   ├── sw.js                      # Lightweight shell caching SW (bypasses HLS streams)
│   └── icons/                     # PWA icons, 320x180 tv-banner.png, qr-android-apk.png
├── scripts/                       # generate-icons.mjs, generate-qr.mjs
├── capacitor.config.ts            # webDir: "out"
└── next.config.mjs                # output: "export", trailingSlash: true, unoptimized images
```

---

## Credits & Legal Disclaimer

<p align="left">
  <a href="https://www.themoviedb.org/">
    <img src="./public/tmdb-logo.svg" alt="The Movie Database (TMDB) Logo" height="24" />
  </a>
</p>

> **"This product uses the TMDB API but is not endorsed or certified by TMDB."**

- **Metadata & Artwork:** Movie and TV metadata, ratings, cast portraits (`w500`), backdrops (`original`), and trailers (`/videos`) are retrieved from [The Movie Database (TMDB)](https://www.themoviedb.org/) in accordance with the [TMDB Logos & Attribution Guidelines](https://www.themoviedb.org/about/logos-attribution). The TMDB logo is included unmodified.
- **Streaming Availability (JustWatch):** *Streaming availability data provided by [JustWatch](https://www.justwatch.com/) via TMDB.* Deep links direct users to official licensed streaming platforms in their selected region.
- **Legal Trailers & Open-Source Video Streams:** Official trailers are embedded via YouTube (`youtube-nocookie.com`). The built-in [`hls.js`](https://github.com/video-dev/hls.js) adaptive player plays **only** legal, royalty-free open test streams sourced from [Mux Open Test Streams](https://test-streams.mux.dev/) (*Big Buck Bunny*, *Tears of Steel* — CC-BY Blender Foundation) and [Apple Developer HLS Examples](https://developer.apple.com/streaming/examples/).
- **Non-Commercial Educational Use:** AETHER is strictly an **educational, non-commercial portfolio project**. It does not host, stream, or monetize copyrighted movies or TV episodes.
- **Open-Source Frameworks & References:** [Tauri v2](https://github.com/tauri-apps/tauri) · [tauri-action](https://github.com/tauri-apps/tauri-action) · [`qrcode.react`](https://github.com/zpao/qrcode.react) · [Capacitor](https://capacitorjs.com/docs) · [`hls.js`](https://github.com/video-dev/hls.js) · [`motion`](https://github.com/motiondivision/motion).
