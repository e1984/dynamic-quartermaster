import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { importCatalog } from '../scripts/import-catalog';
import { importMerchants } from '../scripts/import-merchants';
import { fit, readCrop, USUAL, WHOLE, zoom } from '../src/crop';
import { changedKeys, checkCatalog, EMPTY, merge, withChange } from '../src/catalog';

const root = mkdtempSync(join(tmpdir(), 'catalog-'));
afterAll(() => rmSync(root, { recursive: true }));
const PIC = 'portrait/portrait-general-store-h';

describe('managed merchants', () => {
  it('lets a name be typed with spaces, and undoes cleanly', () => {
    let c = EMPTY;
    for (const name of ['O', 'Old', 'Old ', 'Old M']) c = withChange(c, PIC, { name });
    expect(c.changes[PIC]).toEqual({ name: 'Old M' });
    c = withChange(withChange(c, PIC, { removed: true }), PIC, { name: '' });
    expect(c.changes[PIC]).toEqual({ removed: true });
    expect(changedKeys(EMPTY, c)).toEqual([PIC]);
    expect(changedKeys(EMPTY, withChange(c, PIC, { removed: false }))).toEqual([]);
    expect(EMPTY.changes).toEqual({});
  });
  it("keeps other people's changes when saving", () => {
    const base = withChange(EMPTY, 'shop:arcane', { removed: true });
    const mine = withChange(withChange(base, 'shop:arcane', { removed: false }), PIC, { name: ' Marta ' });
    const latest = withChange(base, 'shop:stables', { name: 'Hooves' });
    expect(merge(base, mine, latest).changes).toEqual({ 'shop:stables': { name: 'Hooves' }, [PIC]: { name: 'Marta' } });
  });
  it('drops anything malformed', () => {
    for (const bad of [null, [], {}, { format: 1, saved: 1 }, { format: 2, saved: 1, changes: {} }]) expect(() => checkCatalog(bad)).toThrow();
    const changes = { 'shop:stables': { removed: 'yes', name: 'x'.repeat(99), more: 1 }, '../x': { removed: true }, __proto__x: { name: 'a' }, [PIC]: null, 'shop:arcane': { removed: true } };
    expect(checkCatalog({ format: 1, saved: 3, changes }).changes).toEqual({ 'shop:stables': { name: 'x'.repeat(40) }, 'shop:arcane': { removed: true } });
  });
  it('keeps crops inside the picture', () => {
    expect(fit(0.9, -1, 0.5)).toEqual([0.5, 0, 0.5]);
    expect(fit(0, 0, 0.01)[2]).toBe(0.25);
    expect(zoom([0.25, 0.25, 0.5], 0.3)).toEqual([0.35, 0.35, 0.3]);
    expect(zoom([0.5, 0.5, 0.5], 1)).toEqual(WHOLE);
    for (const bad of [null, 'x', [1, 2], [0, 0, NaN], [0, '0', 1], USUAL]) expect(readCrop(bad)).toBeUndefined();
    const c = withChange(EMPTY, PIC, { crop: WHOLE });
    expect(changedKeys(EMPTY, c)).toEqual([PIC]);
    expect(changedKeys(EMPTY, withChange(c, PIC, { crop: USUAL }))).toEqual([]);
    expect(checkCatalog({ ...c, changes: { ...c.changes, 'stall-front/stall-front-arcane': { crop: WHOLE } } }).changes).toEqual(c.changes);
  });
  it('is read by the build, newest copy first, and is never taken for a merchant', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    mkdirSync(join(root, 'merchants'));
    mkdirSync(join(root, 'public'));
    expect(importCatalog(root)).toEqual(EMPTY);
    const at = (f: string, saved: number) => writeFileSync(join(root, 'merchants', f), JSON.stringify({ ...withChange(EMPTY, PIC, { name: f }), saved }));
    at('catalog.json', 5);
    at('catalog (1).json', 9);
    writeFileSync(join(root, 'merchants/catalog (2).json'), '{oops');
    expect(importCatalog(root).changes[PIC].name).toBe('catalog (1).json');
    expect(JSON.parse(readFileSync(join(root, 'public/catalog.json'), 'utf8')).saved).toBe(9);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(await importMerchants(root)).toEqual([]);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
