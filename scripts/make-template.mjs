/** Make the artist's template: public/templates/merchant-template.zip. Usage: npm run template */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { strToU8, zipSync } from 'fflate';
import sharp from 'sharp';

const out = resolve(import.meta.dirname, '../public/templates');
const text = (x, y, s, size = 28, anchor = 'start') =>
  `<text x="${x}" y="${y}" font-family="DejaVu Sans, Arial, sans-serif" font-size="${size}" font-weight="700" text-anchor="${anchor}" fill="#fff" stroke="#111" stroke-width="${size / 5}" paint-order="stroke" stroke-linejoin="round">${s}</text>`;
const box = (x, y, w, h, color = '#ff2fa0') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}" fill-opacity=".22" stroke="${color}" stroke-width="5" stroke-dasharray="18 12"/>`;
const edge = (w, h) => `<rect x="3" y="3" width="${w - 6}" height="${h - 6}" fill="none" stroke="#21c7ff" stroke-width="6"/>`;
const svg = (w, h, inner) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${edge(w, h)}${inner}</svg>`)).png().toBuffer();

// Positions match ShopHeader.tsx
const front = svg(1600, 900,
  box(0, 600, 1600, 300, '#ffb020') + text(960, 780, 'Fades to dark here', 34, 'middle') +
  box(46, 686, 365, 214) + text(228, 780, 'Merchant', 34, 'middle') + text(228, 825, 'covers this', 34, 'middle') +
  box(1020, 46, 534, 94) + text(1287, 105, 'Open / Closed sign', 34, 'middle') +
  text(800, 400, 'STALL  1600 × 900', 48, 'middle') + text(800, 455, 'Keep the interesting part in this area', 34, 'middle'));
const portrait = svg(1024, 1024,
  box(219, 26, 586, 585) + text(512, 80, 'Shown in the shop', 34, 'middle') +
  '<ellipse cx="512" cy="330" rx="150" ry="195" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="14 10"/>' + text(512, 340, 'Face', 34, 'middle') +
  text(512, 760, 'MERCHANT  1024 × 1024', 48, 'middle') + text(512, 815, 'Waist up, facing us. Fill the background.', 32, 'middle'));
const lines = [300, 600].map((x) => `<path d="M${x} 0V600" stroke="#21c7ff" stroke-width="4"/>`).join('') + '<path d="M0 300H900" stroke="#21c7ff" stroke-width="4"/>';
const map = svg(900, 600, lines + text(450, 120, 'STALL ON THE MAP  900 × 600', 40, 'middle') + text(450, 175, 'Seen from above', 30, 'middle') + text(450, 420, 'Leave the background see-through', 30, 'middle') + text(450, 465, 'One square = 5 feet', 30, 'middle'));

const token = svg(400, 400, '<circle cx="200" cy="200" r="198" fill="#ff2fa0" fill-opacity=".22" stroke="#ff2fa0" stroke-width="4" stroke-dasharray="14 10"/>' + text(200, 185, 'TOKEN', 34, 'middle') + text(200, 225, '400 × 400', 26, 'middle') + text(200, 262, 'See-through outside', 18, 'middle'));

const readme = `DYNAMIC QUARTERMASTER: MERCHANT ART TEMPLATE

A merchant has up to four pictures. You can make several versions of each.

  stall-guide.png          1600 x 900    The shop from the street
  merchant-guide.png       1024 x 1024   The shopkeeper, waist up
  stall-on-map-guide.png   900 x 600     The stall from above, see-through background
  token-guide.png          400 x 400     The shopkeeper's round map token (optional)

HOW TO USE THE GUIDES
1. Open a guide in your art program. It is see-through, so keep it as the top layer.
2. Paint on layers below it.
3. HIDE THE GUIDE LAYER, then export. PNG is best, and the stall on the map and the token
   must be PNG or WebP to keep their see-through background.

GOOD TO KNOW
- Pink boxes are covered by the shop's own buttons and pictures, or show what players see.
- The bottom third of the stall picture fades to dark.
- The shop shows only the top middle of the merchant, so keep the face inside the box.
- Leave out words and prices: they are hard to read at small sizes.
- Other sizes work, but are cropped or shrunk to fit.
- Pictures can move: export an animated GIF or WebP up to 8 MB, 2 to 4 seconds long,
  that loops smoothly. On the map, animations lose soft shadows and glows.
- Any picture you skip uses the built-in artwork. A skipped token is made from the merchant
  picture: the pink box, cut to a circle.

WHEN YOU'RE DONE
Add the pictures here:
https://e1984.github.io/dynamic-quartermaster/new-merchant.html
`;
mkdirSync(out, { recursive: true });
const files = { 'stall-guide.png': await front, 'merchant-guide.png': await portrait, 'stall-on-map-guide.png': await map, 'token-guide.png': await token, 'README.txt': strToU8(readme.replace(/\n/g, '\r\n')) };
const zip = zipSync(files, { mtime: '2025-01-01T00:00:00' });
writeFileSync(`${out}/merchant-template.zip`, zip);
if (process.argv[2]) for (const [name, data] of Object.entries(files)) writeFileSync(resolve(process.argv[2], name), data);
console.log(`Template written (${Math.round(zip.length / 1000)} kB)`);
