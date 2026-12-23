import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function loadSharp() {
  try {
    return require("sharp");
  } catch {
    const pnpmDir = path.join(projectRoot, "node_modules", ".pnpm");
    const entry = fs.readdirSync(pnpmDir).find((name) => name.startsWith("sharp@"));
    if (!entry) {
      throw new Error("Could not locate sharp package. Run pnpm install first.");
    }
    return require(path.join(pnpmDir, entry, "node_modules", "sharp"));
  }
}

const sharp = loadSharp();
const outDir = path.join(projectRoot, "public", "icons");
fs.mkdirSync(outDir, { recursive: true });

function buildAppIconSvg(size, maskable = false) {
  const ringR = maskable ? size * 0.24 : size * 0.30;
  const cx = size / 2;
  const cy = size / 2;
  const triScale = maskable ? size * 0.00105 : size * 0.00135;
  const rx = maskable ? 0 : Math.round(size * 0.22);
  const strokeW = Math.max(2, Math.round(size * 0.012));

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <defs>
      <radialGradient id="bgGlow" cx="28%" cy="18%" r="90%">
        <stop offset="0%" stop-color="#1a2740"/>
        <stop offset="55%" stop-color="#0a0d16"/>
        <stop offset="100%" stop-color="#040508"/>
      </radialGradient>
      <radialGradient id="accent" cx="78%" cy="82%" r="58%">
        <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.38"/>
        <stop offset="100%" stop-color="#38bdf8" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="rim" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.45"/>
        <stop offset="50%" stop-color="#ffffff" stop-opacity="0.08"/>
        <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.35"/>
      </linearGradient>
      <linearGradient id="orb" x1="20%" y1="10%" x2="80%" y2="90%">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="100%" stop-color="#dcebfa"/>
      </linearGradient>
    </defs>
    <rect width="${size}" height="${size}" rx="${rx}" fill="url(#bgGlow)"/>
    <rect width="${size}" height="${size}" rx="${rx}" fill="url(#accent)"/>
    ${maskable ? "" : `<rect x="2" y="2" width="${size - 4}" height="${size - 4}" rx="${Math.max(0, rx - 1)}" fill="none" stroke="url(#rim)" stroke-width="${strokeW}"/>`}
    <circle cx="${cx}" cy="${cy}" r="${ringR}" fill="url(#orb)"/>
    <g transform="translate(${cx + size * 0.018},${cy}) scale(${triScale})">
      <path d="M-52,-68 L74,0 L-52,68 Z" fill="#06070a" stroke="#06070a" stroke-width="16" stroke-linejoin="round"/>
    </g>
  </svg>`;
}

const tvBannerSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180">
  <defs>
    <radialGradient id="tvBg" cx="24%" cy="22%" r="85%">
      <stop offset="0%" stop-color="#1a2d4c"/>
      <stop offset="55%" stop-color="#0a0d16"/>
      <stop offset="100%" stop-color="#05060a"/>
    </radialGradient>
    <radialGradient id="tvGlow" cx="82%" cy="78%" r="55%">
      <stop offset="0%" stop-color="#6366f1" stop-opacity="0.40"/>
      <stop offset="100%" stop-color="#6366f1" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="tvCyan" cx="15%" cy="80%" r="48%">
      <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="#38bdf8" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="tvRim" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.38"/>
      <stop offset="50%" stop-color="#ffffff" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.32"/>
    </linearGradient>
  </defs>
  <rect width="320" height="180" fill="url(#tvBg)"/>
  <rect width="320" height="180" fill="url(#tvGlow)"/>
  <rect width="320" height="180" fill="url(#tvCyan)"/>
  <rect x="1" y="1" width="318" height="178" fill="none" stroke="url(#tvRim)" stroke-width="2"/>
  <circle cx="80" cy="90" r="30" fill="#ffffff"/>
  <path d="M71,74 L99,90 L71,106 Z" fill="#06070a" stroke="#06070a" stroke-width="4" stroke-linejoin="round"/>
  <text x="130" y="96" fill="#ffffff" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="30" font-weight="800" letter-spacing="6">AETHER</text>
  <text x="132" y="117" fill="#93c5fd" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="10" font-weight="600" letter-spacing="2.4">LIQUID GLASS TV</text>
</svg>`;

await Promise.all([
  sharp(Buffer.from(buildAppIconSvg(192, false))).png().toFile(path.join(outDir, "icon-192.png")),
  sharp(Buffer.from(buildAppIconSvg(512, false))).png().toFile(path.join(outDir, "icon-512.png")),
  sharp(Buffer.from(buildAppIconSvg(512, true))).png().toFile(path.join(outDir, "icon-maskable-512.png")),
  sharp(Buffer.from(buildAppIconSvg(180, false))).png().toFile(path.join(outDir, "apple-touch-icon.png")),
  sharp(Buffer.from(tvBannerSvg)).png().toFile(path.join(outDir, "tv-banner.png")),
]);

console.log("Generated PWA icons and 320x180 Android TV banner in public/icons/");
