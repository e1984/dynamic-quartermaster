import { describe, expect, it } from 'vitest';
import { normalize } from '../src/api/normalize';
import { toCsv, toRecords } from '../src/lootExport';
import { applyModifier, formatCp, rarityToCp } from '../src/pricing';
import { applyCommand, EMPTY_SHOP, packShop, readShop, SHOP_KEY, type RoomData } from '../src/state';
import type { StockEntry } from '../src/types/quartermaster';

const gm = { isGM: true, name: 'Greta' };
const player = { isGM: false, name: 'Pip' };
const entry = (key: string, over: Partial<StockEntry> = {}): StockEntry => ({ key, stock: -1, priceCp: null, pinned: false, ...over });
const room = (inventory: StockEntry[], over = {}): RoomData => ({
  shop: { ...EMPTY_SHOP, preset: 'blacksmith', name: 'Forge', isOpen: true, inventory, ...over }, loot: [],
});
const buy = (key: string, expectedCp: number) => ({ type: 'buy', key, expectedCp }) as const;

describe('pricing', () => {
  it('shows clean coins', () => {
    expect([150, 1500, 5, 1425, 105, 20_000_000].map(formatCp)).toEqual(['15 sp', '15 gp', '5 cp', '14 gp 2 sp 5 cp', '1 gp 5 cp', '200,000 gp']);
  });
  it('applies the haggle range and never drops below 1 cp', () => {
    expect([applyModifier(1500, -50), applyModifier(1500, 100), applyModifier(1, -50)]).toEqual([750, 3000, 1]);
  });
  it('prices by rarity, consumables at half', () => {
    expect(rarityToCp('Very Rare', false)).toBe(4_000_000);
    expect(rarityToCp('Uncommon', true)).toBe(20_000);
    expect(rarityToCp('Artifact', false)).toBeNull();
    expect(rarityToCp('Rarity Varies', false)).toBeNull();
  });
});

describe('purchases', () => {
  it('takes one from stock and refuses the next buyer when it runs out', () => {
    const after = applyCommand(room([entry('24e:club', { stock: 1 })]), buy('24e:club', 10), player, 'a', 10);
    expect(after.shop.inventory[0].stock).toBe(0);
    expect(after.loot[0]).toMatchObject({ purchasedBy: 'Pip', paidCp: 10, count: 1 });
    expect(() => applyCommand(after, buy('24e:club', 10), gm, 'b', 10)).toThrow(/last one/);
  });
  it('keeps unlimited stock unlimited and stacks repeat purchases', () => {
    let r = applyCommand(room([entry('24e:club')]), buy('24e:club', 10), player, 'a', 10);
    r = applyCommand(r, buy('24e:club', 10), player, 'b', 10);
    expect(r.shop.inventory[0].stock).toBe(-1);
    expect(r.loot).toHaveLength(1);
    expect(r.loot[0].count).toBe(2);
  });
  it('refuses closed shops, stale prices and unpriced items', () => {
    const stock = [entry('24e:club')];
    expect(() => applyCommand(room(stock, { isOpen: false }), buy('24e:club', 10), player, 'a', 10)).toThrow(/closed/);
    expect(() => applyCommand(room(stock, { priceModifier: 50 }), buy('24e:club', 10), player, 'a', 10)).toThrow(/price just changed/);
    expect(() => applyCommand(room(stock), buy('24e:club', 10), player, 'a', null)).toThrow(/set a price/);
  });
});

describe('GM commands', () => {
  it('refuses every other command from players', () => {
    expect(() => applyCommand(room([]), { type: 'shop', patch: { isOpen: true } }, player, 'a', null)).toThrow(/Only the GM/);
    expect(() => applyCommand(room([]), { type: 'loot-clear' }, player, 'a', null)).toThrow(/Only the GM/);
  });
  it('keeps pinned items and closes up when the merchant changes', () => {
    const before = room([entry('24e:club', { pinned: true, stock: 3 }), entry('24e:mace')]);
    const { shop } = applyCommand(before, { type: 'stock', preset: 'stables', name: 'Stables', ruleset: '2024', inventory: [entry('24e:club'), entry('14e:mule')] }, gm, 'a', null);
    expect(shop.inventory.map((e) => [e.key, e.stock])).toEqual([['24e:club', 3], ['14e:mule', -1]]);
    expect(shop.isOpen).toBe(false);
  });
  it('survives the round trip through room storage', () => {
    const { shop } = room([entry('24e:club'), entry('24m:bag-of-holding', { stock: 1, priceCp: 5000, pinned: true })]);
    expect(readShop(JSON.parse(JSON.stringify({ [SHOP_KEY]: packShop(shop) })))).toEqual(shop);
  });
});

describe('SRD data', () => {
  it('treats a cost of 0 as unlisted', () => {
    expect(normalize('14e:x', { index: 'x', name: 'X', cost: { quantity: 0, unit: 'cp' } }).baseCp).toBeNull();
  });
  it('accepts descriptions as text or as a list', () => {
    expect(normalize('24e:x', { index: 'x', name: 'X', description: 'One' }).description).toEqual(['One']);
    expect(normalize('24e:x', { index: 'x', name: 'X', description: ['One', 'Two'] }).description).toEqual(['One', 'Two']);
  });
});

it('exports CSV that a spreadsheet will not run', () => {
  const csv = toCsv(toRecords([{ id: '1', key: '24e:club', paidCp: 10, purchasedBy: '=HYPERLINK("x")', purchasedAt: 0, count: 1 }], {}));
  expect(csv.split('\r\n')[1]).toBe(`Club,1,0.1,,"'=HYPERLINK(""x"")",1970-01-01T00:00:00.000Z`);
});
