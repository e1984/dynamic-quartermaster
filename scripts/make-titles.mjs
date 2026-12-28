/**
 * Draw every SRD item name in script, so cards look the same on every device.
 * Usage: npm run titles   (needs Playwright with Chromium, and the network)
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { createServer } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = resolve(import.meta.dirname, '..');
const out = `${root}/public/assets/title`;
const vite = await createServer({ root, server: { middlewareMode: true }, logLevel: 'error' });
const { layoutTitle, titleFile, TEXT_AREA, CARD, LINE_HEIGHT } = await vite.ssrLoadModule('/src/obr/cardText.ts');

const lists = ['2014/equipment', '2014/magic-items', '2024/equipment', '2024/magic-items'];
const names = new Set();
for (const list of lists) {
  const res = await fetch(`https://www.dnd5eapi.co/api/${list}`);
  if (!res.ok) throw new Error(`${list}: ${res.status}`);
  for (const { name } of (await res.json()).results) names.add(name);
}

const fontFile = `${root}/node_modules/@fontsource/dancing-script/files/dancing-script-latin-700-normal.woff2`;
if (!existsSync(fontFile)) throw new Error('Run npm install first');
const browser = await chromium.launch();
const page = await browser.newPage();
await page.evaluate(async (font) => {
  const face = new FontFace('Script', `url(data:font/woff2;base64,${font})`);
  document.fonts.add(await face.load());
}, readFileSync(fontFile).toString('base64'));

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
let bytes = 0;
for (const name of names) {
  const { size, lines, height } = layoutTitle(name);
  const png = await page.evaluate(
    ({ w, h, px, step, lines }) => {
      const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
      const g = c.getContext('2d');
      Object.assign(g, { font: `700 ${px}px Script`, textAlign: 'center', textBaseline: 'middle', fillStyle: '#5A2A1E' });
      lines.forEach((l, i) => g.fillText(l, w / 2, step * (i + 0.5)));
      return c.toDataURL().split(',')[1];
    },
    { w: Math.round(TEXT_AREA.width * CARD.dpi), h: Math.round(height * CARD.dpi), px: size * CARD.dpi, step: size * LINE_HEIGHT * CARD.dpi, lines },
  );
  const webp = await sharp(Buffer.from(png, 'base64')).webp({ quality: 80, alphaQuality: 90 }).toBuffer();
  writeFileSync(`${out}/${titleFile(name)}`, webp);
  bytes += webp.length;
}
await browser.close();
await vite.close();
console.log(`Drew ${names.size} names (${(bytes / 1e6).toFixed(1)} MB)`);
