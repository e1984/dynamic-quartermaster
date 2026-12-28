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

it('zips in the art folder become pictures the shop can offer; the rest is skipped with a reason', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.stubEnv('GITHUB_STEP_SUMMARY', '');
  expect((await importZips(root)).files.size).toBe(0);
  mkdirSync(join(root, 'art'));
  writeFileSync(join(root, 'art/batch.zip'), zipSync({
    'any folder/Portrait-Arcane-H.png': await picture(500, 700),
    'stall-map-stables-h.png': await picture(1200, 900, 0.5),
    'stall-map-arcane-h.png': await picture(900, 600),
    'portrait-wizard.png': await picture(10, 10),
    '../../../portrait-stables-z.png': strToU8('not a picture'),
    '__MACOSX/._portrait-arcane-h.png': strToU8('x'),
    'notes.txt': strToU8('hello'),
  }));
  writeFileSync(join(root, 'art/broken.zip'), 'nope');
  const { files, notes } = await importZips(root);
  expect([...files.keys()].sort()).toEqual(['portrait/portrait-arcane-h.webp', 'stall-map/stall-map-stables-h.webp', 'thumb/portrait/portrait-arcane-h.webp', 'thumb/stall-map/stall-map-stables-h.webp']);
  expect(await sharp(files.get('portrait/portrait-arcane-h.webp')).metadata()).toMatchObject({ width: 1024, height: 1024 });
  expect(notes).toHaveLength(4);
  expect(notes.join('\n')).toMatch(/stall-map-arcane-h\.png needs a see-through/);
  vi.unstubAllEnvs();
});
