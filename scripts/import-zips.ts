import { appendFileSync, existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { unzipSync } from 'fflate';
import sharp from 'sharp';
import { makeMoving } from './moving';
import { fitToken } from './tokens';

const SHOPS = 'blacksmith|apothecary|general-store|stables|arcane';
/** What a picture can be called. Folders inside the zip don't matter. */
const KINDS: { name: RegExp; dir: string; size: (n: string) => [number, number]; transparent: boolean }[] = [
  { name: new RegExp(`^portrait-(${SHOPS})(-[a-z])?$`), dir: 'portrait', size: () => [1024, 1024], transparent: false },
  { name: new RegExp(`^stall-front-(${SHOPS}|closed)(-[a-z])?$`), dir: 'stall-front', size: () => [1600, 900], transparent: false },
  { name: new RegExp(`^stall-map-(${SHOPS})(-[a-z])?$`), dir: 'stall-map', size: (n) => (n.startsWith('stall-map-stables') ? [1200, 900] : [900, 600]), transparent: true },
  { name: new RegExp(`^token-(${SHOPS})(-[a-z])?$`), dir: 'token', size: () => [400, 400], transparent: true },
  { name: /^item-card(-[a-z])?$/, dir: 'card', size: () => [750, 1050], transparent: true },
];
const MAX_PICTURE = 30_000_000;

/**
 * Pictures from art/*.zip, ready to publish: "portrait/portrait-arcane-h.webp" and its thumbnail.
 * An animated one also gets a moving version: "moving/portrait/portrait-arcane-h.webp".
 * A picture with the name of an existing one replaces it. Anything unusable is skipped with a note, so it can't stop publishing.
 */
export async function importZips(root: string): Promise<{ files: Map<string, Buffer>; notes: string[] }> {
  const files = new Map<string, Buffer>();
  const notes: string[] = [];
  const dir = resolve(root, 'art');
  for (const zip of existsSync(dir) ? readdirSync(dir).filter((f) => /\.zip$/i.test(f)).sort() : []) {
    let inside: Record<string, Uint8Array>;
    try {
      inside = unzipSync(readFileSync(resolve(dir, zip)), {
        filter: ({ name, originalSize }) => {
          if (!/\.(png|jpe?g|webp|gif)$/i.test(name) || /(^|\/)(__MACOSX\/|\._)/.test(name)) return false;
          if (originalSize > MAX_PICTURE) notes.push(`${zip}: ${name} is over 30 MB`);
          return originalSize <= MAX_PICTURE;
        },
      });
    } catch {
      notes.push(`${zip} can't be opened as a zip file`);
      continue;
    }
    if (!Object.keys(inside).length) notes.push(`${zip} has no pictures in it`);
    // GIFs last: with a PNG of the same name in the zip, the moving one wins
    const isGif = ([path]: [string, unknown]) => Number(/\.gif$/i.test(path));
    for (const [path, data] of Object.entries(inside).sort((a, b) => isGif(a) - isGif(b))) {
      const file = path.slice(path.lastIndexOf('/') + 1);
      const name = file.replace(/\.\w+$/, '').toLowerCase();
      const kind = KINDS.find((k) => k.name.test(name));
      if (!kind) {
        notes.push(`${zip}: ${file} isn't a name the shop knows, such as portrait-arcane-h.png`);
        continue;
      }
      try {
        const [width, height] = kind.size(name);
        const source = sharp(data, { limitInputPixels: 50_000_000 });
        if (kind.transparent && kind.dir !== 'token' && (await source.stats()).isOpaque) {
          notes.push(`${zip}: ${file} needs a see-through background`);
          continue;
        }
        const fitted = source.resize({ width, height, fit: kind.transparent ? 'contain' : 'cover', background: { r: 0, g: 0, b: 0, alpha: 0 } });
        const full = kind.dir === 'token' ? await fitToken(data) : await (kind.transparent ? fitted : fitted.flatten({ background: '#1E1915' })).webp({ quality: 84, alphaQuality: 95 }).toBuffer();
        files.set(`${kind.dir}/${name}.webp`, full);
        files.set(`thumb/${kind.dir}/${name}.webp`, await sharp(full).resize({ width: 240 }).webp({ quality: 78 }).toBuffer());
        for (const type of ['webp', 'gif']) files.delete(`moving/${kind.dir}/${name}.${type}`);
        try {
          const moving = await makeMoving(data, kind.dir, name, [width, height], kind.transparent);
          if (moving) files.set(...moving);
        } catch (e) {
          notes.push(`the movement in ${zip}: ${file}, as ${(e as Error).message}`);
        }
      } catch {
        notes.push(`${zip}: ${file} can't be read as a picture`);
      }
    }
  }
  const added = [...files.keys()].filter((f) => !/^(thumb|moving)\//.test(f));
  if (process.env.GITHUB_ACTIONS) for (const n of notes) console.log(`::warning::Skipped ${n.replace(/[\r\n%]/g, ' ')}`);
  else for (const n of notes) console.warn(`Skipped ${n}`);
  // Shown on the run's page on GitHub
  if (process.env.GITHUB_STEP_SUMMARY && added.length + notes.length) {
    const list = (items: string[]) => items.map((i) => `- ${i.replace(/[`<>[\]\r\n]/g, ' ')}`).join('\n');
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Artwork from zip files\n\n${added.length} pictures added\n\n${list(added)}\n${notes.length ? `\n### Skipped\n\n${list(notes)}\n` : ''}`);
  }
  return { files, notes };
}
