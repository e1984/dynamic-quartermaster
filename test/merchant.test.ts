import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { importMerchants } from '../scripts/import-merchants';
import { checkPackage, DATA_URL, merchantId, versionName, type MerchantPackage } from '../src/merchantPackage';

const root = mkdtempSync(join(tmpdir(), 'merchants-'));
afterAll(() => rmSync(root, { recursive: true }));
const picture = async (width: number, height: number, alpha = 1) =>
  `data:image/png;base64,${(await sharp({ create: { width, height, channels: 4, background: { r: 200, g: 90, b: 40, alpha } } }).png().toBuffer()).toString('base64')}`;
const moth = async (): Promise<MerchantPackage> => ({
  format: 1, id: 'm-mossmoth', name: 'Moss & Moth', blurb: 'Lamps and lichen', stock: 'arcane', saved: 5,
  images: { front: [await picture(1600, 900), await picture(400, 400)], portrait: [], map: [await picture(900, 300, 0.5)], token: [await picture(300, 300)] },
});

describe('added merchants', () => {
  it('get an ID that cannot be mistaken for a version of another picture', () => {
    expect(merchantId('Moss & Moth')).toBe('m-mossmoth');
    expect(merchantId('Élan’s B')).toBe('m-elansb');
    expect(merchantId('A')).toBeNull();
    expect(merchantId('星')).toBeNull();
    expect([0, 1, 2].map((i) => versionName('m-moth', i))).toEqual(['m-moth', 'm-moth-a', 'm-moth-b']);
  });
  it('are checked', async () => {
    const m = await moth();
    expect(checkPackage(m)).toBe(m);
    // Built-in art fills in for missing pictures, even all of them
    const none = { ...m, images: { front: [], portrait: [], map: [], token: [] } };
    expect(checkPackage(none)).toBe(none);
    // Files from before tokens existed
    const { token: _, ...old } = m.images;
    expect(checkPackage({ ...m, images: old }).images.token).toEqual([]);
    for (const bad of [null, {}, { ...m, id: 'm-../x' }, { ...m, name: 'Other' }, { ...m, stock: 'toString' }, { ...m, images: { ...m.images, map: ['https://example.com/x.png'] } }]) {
      expect(() => checkPackage(bad)).toThrow();
    }
  });
  it('can hold a big animation', () => {
    expect(DATA_URL.test(`data:image/gif;base64,${'R0lG'.repeat(2_700_000)}`)).toBe(true);
  });
  it('unpack into artwork; bad files are skipped and removed merchants disappear', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const dir = join(root, 'merchants');
    mkdirSync(dir);
    writeFileSync(join(dir, 'm-mossmoth.json'), JSON.stringify(await moth()));
    writeFileSync(join(dir, 'broken.json'), '{oops');
    writeFileSync(join(dir, 'fake.json'), JSON.stringify({ ...(await moth()), id: 'm-fake', name: 'Fake', images: { front: ['data:image/png;base64,AAAA'], portrait: [], map: [] } }));
    const found = await importMerchants(root);
    expect(found).toEqual([{ id: 'm-mossmoth', name: 'Moss & Moth', blurb: 'Lamps and lichen', stock: 'arcane', saved: 5 }]);
    expect(warn).toHaveBeenCalledTimes(2);
    const at = (f: string) => join(root, 'public/assets', f);
    expect(await sharp(at('stall-front/stall-front-m-mossmoth-a.webp')).metadata()).toMatchObject({ width: 1600, height: 900 });
    const map = sharp(at('stall-map/stall-map-m-mossmoth.webp'));
    expect(await map.metadata()).toMatchObject({ width: 900, height: 600 });
    expect((await map.stats()).isOpaque).toBe(false);
    const token = sharp(at('token/token-m-mossmoth.webp'));
    expect(await token.metadata()).toMatchObject({ width: 400, height: 400, hasAlpha: true });
    expect((await token.stats()).isOpaque).toBe(false);
    expect(existsSync(at('thumb/stall-map/stall-map-m-mossmoth.webp'))).toBe(true);
    expect(existsSync(at('stall-front/stall-front-m-fake.webp'))).toBe(false);
    rmSync(join(dir, 'm-mossmoth.json'));
    await importMerchants(root);
    expect(existsSync(at('stall-front/stall-front-m-mossmoth.webp'))).toBe(false);
    expect(JSON.parse(readFileSync(join(root, 'public/merchants.json'), 'utf8'))).toEqual([]);
  });
});
