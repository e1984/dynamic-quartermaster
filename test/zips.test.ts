import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { strToU8, zipSync } from 'fflate';
import sharp from 'sharp';
import { afterAll, expect, it, vi } from 'vitest';
import { importZips } from '../scripts/import-zips';

const root = mkdtempSync(join(tmpdir(), 'zips-'));
afterAll(() => rmSync(root, { recursive: true }));
const picture = (width: number, height: number, alpha = 1) => sharp({ create: { width, height, channels: 4, background: { r: 9, g: 99, b: 9, alpha } } }).png().toBuffer();
/** Three frames, with a see-through background if alpha is 0 */
const animation = async (width: number, height: number, alpha = 1) => {
  const frames = await Promise.all([0, 1, 2].map(async (i) =>
    sharp({ create: { width, height, channels: 4, background: { r: 20, g: 60, b: 90, alpha } } })
      .composite([{ input: await sharp({ create: { width: 30, height: 30, channels: 3, background: '#fa0' } }).png().toBuffer(), left: 5 + i * 15, top: 20 }]).png().toBuffer()));
  return sharp(frames, { join: { animated: true } }).gif({ delay: [100, 100, 100] }).toBuffer();
};

it('zips in the art folder become pictures the shop can offer; the rest is skipped with a reason', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.stubEnv('GITHUB_STEP_SUMMARY', '');
  expect((await importZips(root)).files.size).toBe(0);
  mkdirSync(join(root, 'art'));
  writeFileSync(join(root, 'art/batch.zip'), zipSync({
    'any folder/Portrait-Arcane-H.png': await picture(500, 700),
    'stall-map-stables-h.png': await picture(1200, 900, 0.5),
    'portrait-arcane-i.gif': await animation(300, 200),
    'portrait-arcane-i.png': await picture(1024, 1024),
    'stall-map-stables-i.gif': await animation(600, 450, 0),
    'token-arcane.png': await picture(200, 200),
    'item-card-h.gif': await animation(75, 105, 0),
    'stall-map-arcane-h.png': await picture(900, 600),
    'portrait-wizard.png': await picture(10, 10),
    '../../../portrait-stables-z.png': strToU8('not a picture'),
    '__MACOSX/._portrait-arcane-h.png': strToU8('x'),
    'notes.txt': strToU8('hello'),
  }));
  writeFileSync(join(root, 'art/broken.zip'), 'nope');
  const { files, notes } = await importZips(root);
  const moving = [...files.keys()].filter((f) => f.startsWith('moving/')).sort();
  expect(moving).toEqual(['moving/portrait/portrait-arcane-i.webp', 'moving/stall-map/stall-map-stables-i.gif']);
  expect(await sharp(files.get(moving[0])).metadata()).toMatchObject({ format: 'webp', width: 512, height: 512, pages: 3, loop: 0, delay: [100, 100, 100] });
  expect(await sharp(files.get(moving[1])).metadata()).toMatchObject({ format: 'gif', width: 600, height: 450, pages: 3, hasAlpha: true });
  expect((await sharp(files.get('portrait/portrait-arcane-i.webp')).metadata()).pages ?? 1).toBe(1);
  expect(files.has('card/item-card-h.webp')).toBe(true);
  expect((await sharp(files.get('token/token-arcane.webp')).stats()).isOpaque).toBe(false);
  expect([...files.keys()].filter((f) => /-h\.webp/.test(f) && !/item-card/.test(f)).sort()).toEqual(['portrait/portrait-arcane-h.webp', 'stall-map/stall-map-stables-h.webp', 'thumb/portrait/portrait-arcane-h.webp', 'thumb/stall-map/stall-map-stables-h.webp']);
  expect(await sharp(files.get('portrait/portrait-arcane-h.webp')).metadata()).toMatchObject({ width: 1024, height: 1024 });
  expect(notes).toHaveLength(5);
  expect(notes.join('\n')).toMatch(/stall-map-arcane-h\.png needs a see-through/);
  expect(notes.join('\n')).toMatch(/movement in batch\.zip: item-card-h\.gif, as item cards stay still/);
  vi.unstubAllEnvs();
});
