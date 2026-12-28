/**
 * Check the artist's package and convert it for the extension.
 * Usage: npm run art -- /path/to/quartermaster-assets
 * Partial packages are fine: whatever is there and correct gets imported.
 */
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import sharp from 'sharp';

const shops = ['blacksmith', 'apothecary', 'general-store', 'stables', 'arcane'];
const wanted = [
  ...[...shops, 'closed'].map((s) => [`stall-front/stall-front-${s}`, 1600, 900, false]),
  ...shops.map((s) => [`stall-map/stall-map-${s}`, ...(s === 'stables' ? [1200, 900] : [900, 600]), true]),
  ...shops.map((s) => [`portrait/portrait-${s}`, 1024, 1024, false]),
  ['store/store-banner', 1920, 1080, false],
  ['card/item-card', 750, 1050, true],
];

const from = resolve(process.argv[2] ?? 'quartermaster-assets');
const to = resolve(import.meta.dirname, '../public/assets');
if (!existsSync(from)) {
  console.error(`No folder at ${from}`);
  process.exit(1);
}

let problems = 0;
const missing = [];
for (const [name, width, height, transparent] of wanted) {
  const file = `${from}/${name}.png`;
  if (!existsSync(file)) { missing.push(`${name}.png`); continue; }
  const image = sharp(file);
  const [meta, stats] = await Promise.all([image.metadata(), image.stats()]);
  const issues = [];
  if (meta.format !== 'png') issues.push(`is really a ${meta.format} file`);
  if (meta.width !== width || meta.height !== height) issues.push(`is ${meta.width} × ${meta.height}, needs ${width} × ${height}`);
  if (transparent && stats.isOpaque) issues.push('has no transparency');
  if (!transparent && !stats.isOpaque) issues.push('has transparent areas but should be solid');
  if (issues.length) { problems++; console.log(`✗ ${name}.png ${issues.join('; ')}`); continue; }

  const banner = name === 'store/store-banner'; // The store page wants a plain JPEG
  const out = `${to}/${name}.${banner ? 'jpg' : 'webp'}`;
  mkdirSync(dirname(out), { recursive: true });
  const { size } = await (banner ? image.jpeg({ quality: 88 }) : image.webp({ quality: 86, alphaQuality: 95 })).toFile(out);
  console.log(`✓ ${name} (${Math.round(size / 1024)} kB)`);
}
if (missing.length) console.log(`\nNot delivered yet:\n  ${missing.join('\n  ')}`);
if (problems) { console.log(`\n${problems} file(s) need fixing and were not imported.`); process.exit(1); }
