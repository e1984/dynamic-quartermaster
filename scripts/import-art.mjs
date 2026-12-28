/**
 * Check an artwork package and convert it for the extension.
 * Usage: npm run art -- /path/to/quartermaster-assets
 * Each picture can have extra versions: stall-front-blacksmith.png, stall-front-blacksmith-a.png, -b, -c ...
 * Partial packages are fine: whatever is there and correct gets imported.
 */
import { existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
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

let imported = 0;
let bytes = 0;
const problems = [];
const missing = [];

async function save(image, name) {
  const out = `${to}/${name}`;
  mkdirSync(dirname(out), { recursive: true });
  const { size } = await image.toFile(out);
  bytes += size;
}

async function importOne(name, width, height, transparent) {
  const image = sharp(`${from}/${name}.png`);
  const [meta, stats] = await Promise.all([image.metadata(), image.stats()]);
  const issues = [];
  if (meta.format !== 'png') issues.push(`is really a ${meta.format} file`);
  if (meta.width !== width || meta.height !== height) issues.push(`is ${meta.width} × ${meta.height}, needs ${width} × ${height}`);
  if (transparent && stats.isOpaque) issues.push('has no transparency');
  if (!transparent && !stats.isOpaque) issues.push('has transparent areas but should be solid');
  if (issues.length) return problems.push(`${name}.png ${issues.join('; ')}`);

  if (name.startsWith('store/')) await save(image.jpeg({ quality: 88 }), `${name}.jpg`); // The store page wants a plain JPEG
  else {
    for (const type of ['webp', 'gif']) rmSync(`${to}/moving/${name}.${type}`, { force: true }); // Shows the old picture
    await save(image.clone().webp({ quality: 84, alphaQuality: 95 }), `${name}.webp`);
    await save(image.clone().resize({ width: 240 }).webp({ quality: 78 }), `thumb/${name}.webp`);
  }
  imported++;
}

for (const [name, ...spec] of wanted) {
  const [dir, stem] = name.split('/');
  const files = existsSync(`${from}/${dir}`) ? readdirSync(`${from}/${dir}`) : [];
  if (!files.includes(`${stem}.png`)) missing.push(`${name}.png`);
  // The store listing shows a single banner, so its other versions stay out
  const pattern = dir === 'store' ? /^$/ : /^(-[a-z])?$/;
  const versions = files.filter((f) => f.startsWith(stem) && f.endsWith('.png') && pattern.test(f.slice(stem.length, -4)));
  await Promise.all(versions.map((f) => importOne(`${dir}/${f.slice(0, -4)}`, ...spec)));
}

console.log(`Imported ${imported} pictures (${(bytes / 1e6).toFixed(1)} MB with thumbnails)`);
if (missing.length) console.log(`\nNot delivered yet:\n  ${missing.join('\n  ')}`);
if (problems.length) {
  console.log(`\nNeed fixing, not imported:\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
