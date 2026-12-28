import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import sharp from 'sharp';
import { checkPackage, DATA_URL, SLOT_IDS, SLOTS, versionName, type PublishedMerchant } from '../src/merchantPackage';

/**
 * Unpack merchants/*.json into public/assets and public/merchants.json. Runs whenever Vite starts.
 * One bad file is skipped with a warning, so it can't stop the extension from publishing.
 */
export async function importMerchants(root: string): Promise<PublishedMerchant[]> {
  const from = resolve(root, 'merchants');
  const assets = resolve(root, 'public/assets');
  const dirs = SLOT_IDS.flatMap((s) => [dirname(SLOTS[s].path), `thumb/${dirname(SLOTS[s].path)}`]).map((d) => resolve(assets, d));
  for (const dir of dirs) {
    mkdirSync(dir, { recursive: true });
    for (const f of readdirSync(dir)) if (/^(stall-front|portrait|stall-map)-m-/.test(f)) rmSync(resolve(dir, f), { force: true });
  }

  const found: PublishedMerchant[] = [];
  for (const file of existsSync(from) ? readdirSync(from).filter((f) => f.endsWith('.json')).sort() : []) {
    try {
      const m = checkPackage(JSON.parse(readFileSync(resolve(from, file), 'utf8')));
      if (found.some((x) => x.id === m.id)) throw new Error('is a second copy of the same merchant');
      const files: [string, Buffer][] = [];
      for (const slot of SLOT_IDS) {
        const { width, height, transparent, path } = SLOTS[slot];
        for (const [i, picture] of m.images[slot].entries()) {
          const image = sharp(Buffer.from(DATA_URL.exec(picture)![2], 'base64'), { limitInputPixels: 50_000_000 })
            .resize({ width, height, fit: transparent ? 'contain' : 'cover', background: { r: 0, g: 0, b: 0, alpha: 0 } });
          const solid = transparent ? image : image.flatten({ background: '#1E1915' });
          const name = `${path}${versionName(m.id, i)}.webp`;
          const full = await solid.webp({ quality: 86, alphaQuality: 95 }).toBuffer();
          files.push([name, full], [`thumb/${name}`, await sharp(full).resize({ width: 240 }).webp({ quality: 78 }).toBuffer()]);
        }
      }
      for (const [name, data] of files) writeFileSync(resolve(assets, name), data);
      found.push({ id: m.id, name: m.name, blurb: m.blurb, stock: m.stock, saved: m.saved });
    } catch (e) {
      const why = `merchants/${file} was skipped: it ${e instanceof SyntaxError ? 'is not a merchant file' : (e as Error).message}`;
      console.warn(process.env.GITHUB_ACTIONS ? `::warning::${why}` : why);
    }
  }
  writeFileSync(resolve(root, 'public/merchants.json'), JSON.stringify(found));
  return found;
}
