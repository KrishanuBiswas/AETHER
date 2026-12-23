import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function loadFromRoot(pkg) {
  return require(require.resolve(pkg, { paths: [projectRoot] }));
}

function loadSharp() {
  try {
    return require("sharp");
  } catch {
    const pnpmDir = path.join(projectRoot, "node_modules", ".pnpm");
    const entry = fs.readdirSync(pnpmDir).find((name) => name.startsWith("sharp@"));
    if (!entry) throw new Error("Could not locate sharp.");
    return require(path.join(pnpmDir, entry, "node_modules", "sharp"));
  }
}

const React = loadFromRoot("react");
const ReactDOMServer = loadFromRoot("react-dom/server");
const { QRCodeSVG } = loadFromRoot("qrcode.react");
const sharp = loadSharp();

const repo = (process.env.NEXT_PUBLIC_GITHUB_REPO || "KrishanuBiswas/AETHER").trim();
const url = `https://github.com/${repo}/releases/latest/download/app-universal.apk`;

const svgMarkup = ReactDOMServer.renderToStaticMarkup(
  React.createElement(QRCodeSVG, {
    value: url,
    size: 320,
    level: "M",
    bgColor: "#ffffff",
    fgColor: "#06070a",
    marginSize: 3,
  })
);

const outPath = path.join(projectRoot, "public", "icons", "qr-android-apk.png");
await sharp(Buffer.from(svgMarkup))
  .resize(320, 320)
  .png()
  .toFile(outPath);

console.log(`Generated QR code PNG for ${url} -> ${outPath}`);
