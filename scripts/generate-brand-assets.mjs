// scripts/generate-brand-assets.mjs
//
// Regenerates the static brand images that app/layout.tsx and
// public/manifest.json point at: favicons, PWA icons, iOS splash screens
// and the 1200x630 Open Graph share image.
//
//   node scripts/generate-brand-assets.mjs
//
// Renders with Playwright's Chromium so the Arabic ح in the mark and the
// Outfit / Scheherazade New faces come out exactly as on the site.
// Output is committed; re-run only when the mark or the tagline changes.

import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const PUBLIC = join(process.cwd(), "public");
const ICONS = join(PUBLIC, "icons");
mkdirSync(ICONS, { recursive: true });

const PRIMARY = "#0D5C3A";
const GOLD = "#C4882A";
const DEEP = "#050D0A";

// Same geometry as components/ui/HifzMark.tsx
const mark = (px) => `
<svg width="${px}" height="${px}" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="g1" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${PRIMARY}" stop-opacity="1"/>
      <stop offset="100%" stop-color="${PRIMARY}" stop-opacity="0.7"/>
    </linearGradient>
  </defs>
  <polygon points="30,5 70,5 95,30 95,70 70,95 30,95 5,70 5,30" fill="url(#g1)" stroke="${GOLD}" stroke-width="2" stroke-opacity="0.6"/>
  <polygon points="34,12 66,12 88,34 88,66 66,88 34,88 12,66 12,34" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="1"/>
  <path d="M28 35 Q28 28 35 28 L50 30 L50 72 L35 70 Q28 70 28 63 Z" fill="rgba(255,255,255,0.18)" stroke="rgba(255,255,255,0.35)" stroke-width="1"/>
  <path d="M72 35 Q72 28 65 28 L50 30 L50 72 L65 70 Q72 70 72 63 Z" fill="rgba(255,255,255,0.10)" stroke="rgba(255,255,255,0.25)" stroke-width="1"/>
  <line x1="50" y1="30" x2="50" y2="72" stroke="${GOLD}" stroke-width="1.5" stroke-opacity="0.8"/>
  <text x="50" y="57" text-anchor="middle" font-size="22" font-family="'Scheherazade New', serif" fill="${GOLD}" opacity="0.95">ح</text>
</svg>`;

const FONTS = `<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@500;700&family=Scheherazade+New:wght@400;700&display=block" rel="stylesheet">`;

const page = (w, h, body) => `<!doctype html><html><head><meta charset="utf-8">${FONTS}
<style>html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden;background:${DEEP}}</style></head>
<body>${body}</body></html>`;

// Square icon: mark fills ~76% so it stays inside the maskable safe zone.
const icon = (s) =>
  page(s, s, `<div style="width:${s}px;height:${s}px;display:flex;align-items:center;justify-content:center">${mark(Math.round(s * 0.76))}</div>`);

const splash = (w, h) =>
  page(w, h, `<div style="width:${w}px;height:${h}px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${Math.round(w * 0.05)}px">
    ${mark(Math.round(w * 0.3))}
    <div style="font-family:Outfit,sans-serif;font-weight:700;font-size:${Math.round(w * 0.09)}px;color:#fff;letter-spacing:-0.01em">Hifz<span style="color:#10B981">Pro</span></div>
  </div>`);

const og = page(1200, 630, `
<div style="width:1200px;height:630px;box-sizing:border-box;padding:72px 80px;display:flex;flex-direction:column;justify-content:space-between;
  background:radial-gradient(circle at 85% 20%, rgba(16,185,129,0.18), transparent 55%), ${DEEP};font-family:Outfit,sans-serif;color:#fff">
  <div style="display:flex;align-items:center;gap:22px">
    ${mark(96)}
    <div style="font-weight:700;font-size:52px;letter-spacing:-0.01em">Hifz<span style="color:#10B981">Pro</span></div>
  </div>
  <div>
    <div style="font-family:'Scheherazade New',serif;font-size:44px;color:${GOLD};direction:rtl;text-align:left;margin-bottom:18px">خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ</div>
    <div style="font-weight:700;font-size:64px;line-height:1.08;letter-spacing:-0.02em;max-width:980px">Hifz &amp; Nazra management,<br>and verified Quran teachers.</div>
  </div>
  <div style="display:flex;gap:28px;font-weight:500;font-size:24px;color:rgba(255,255,255,0.62)">
    <span>Sabaq · Sabqi · Manzil tracking</span><span style="color:${GOLD}">•</span><span>hifzpro.com</span>
  </div>
</div>`);

const ICON_SIZES = [32, 72, 96, 128, 144, 152, 180, 192, 384, 512];
const SPLASH = [
  [1170, 2532],
  [1284, 2778],
];

const browser = await chromium.launch();
const ctx = await browser.newContext({ deviceScaleFactor: 1 });
const p = await ctx.newPage();

async function shoot(html, w, h, file) {
  await p.setViewportSize({ width: w, height: h });
  await p.setContent(html, { waitUntil: "networkidle" });
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: file, clip: { x: 0, y: 0, width: w, height: h } });
  console.log("wrote", file.replace(process.cwd() + "/", ""));
}

for (const s of ICON_SIZES) await shoot(icon(s), s, s, join(ICONS, `icon-${s}.png`));
for (const [w, h] of SPLASH) await shoot(splash(w, h), w, h, join(ICONS, `splash-${w}x${h}.png`));
await shoot(og, 1200, 630, join(PUBLIC, "og-image.png"));

await browser.close();
