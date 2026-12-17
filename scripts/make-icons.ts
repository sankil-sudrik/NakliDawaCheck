// Generates the PWA icon PNGs from an SVG mark. Run: npm run icons   (uses sharp)
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const out = path.resolve(process.cwd(), "public/icons");
mkdirSync(out, { recursive: true });

/** The mark on a 512x512 canvas. `maskable` = full-bleed square with the art inside the 80% safe zone. */
function svg(maskable: boolean): string {
  const scale = maskable ? 0.74 : 0.9;
  const pockets = [0, 1, 2, 3, 4]
    .flatMap((i) => [205, 307].map((cy) => `<rect x="${210 + i * 44 - 17}" y="${cy - 24}" width="34" height="48" rx="17" fill="#cfd6dd"/><rect x="${210 + i * 44 - 9}" y="${cy - 17}" width="18" height="34" rx="9" fill="#fff"/>`))
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="${maskable ? 0 : 112}" fill="#0f5e57"/>
  <g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
    <rect x="64" y="136" width="384" height="240" rx="34" fill="#e4e8ec" stroke="#b7c0c9" stroke-width="4"/>
    <rect x="92" y="170" width="76" height="76" rx="6" fill="#0e1726"/>
    <rect x="110" y="188" width="40" height="40" fill="#fff"/><rect x="122" y="200" width="16" height="16" fill="#0e1726"/>
    <rect x="92" y="268" width="64" height="9" rx="3" fill="#4a5568"/><rect x="92" y="288" width="44" height="9" rx="3" fill="#4a5568"/>
    ${pockets}
    <rect x="300" y="112" width="10" height="288" rx="5" fill="#e8a33d"/>
  </g>
</svg>`;
}

async function main() {
  const targets: [string, number, boolean][] = [
    ["icon-192.png", 192, false],
    ["icon-512.png", 512, false],
    ["icon-maskable-512.png", 512, true],
    ["apple-touch-icon.png", 180, true],
  ];
  for (const [name, size, maskable] of targets) {
    const buf = await sharp(Buffer.from(svg(maskable))).resize(size, size).png().toBuffer();
    writeFileSync(path.join(out, name), buf);
    console.log(`wrote public/icons/${name}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
