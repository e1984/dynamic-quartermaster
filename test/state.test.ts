import { describe, expect, it, vi } from 'vitest';
import { normalize } from '../src/api/normalize';
import { toCsv, toRecords } from '../src/lootExport';
import { changesFor, parsePriceList } from '../src/priceList';
import { cardDescription, layoutCard, LINE_HEIGHT, TEXT_AREA } from '../src/obr/cardText';
import { ALL_QUOTES, quotesFor, randomQuote } from '../src/data/quotes';
import { ALL_SUMMARIES, summaryOf } from '../src/data/summaries';
import { applyModifier, formatCp, rarityToCp } from '../src/pricing';
import { applyCommand, EMPTY_SHOP, LOOT_KEY, packLoot, packShop, readLoot, readShop, SHOP_KEY, type RoomData } from '../src/state';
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

describe('room data', () => {
  it('drops damaged entries instead of failing', () => {
    const good = entry('24e:club', { stock: 3, priceCp: 50 });
    const loot = { id: 'a', key: '24e:club', paidCp: 5, purchasedBy: 'Pip', purchasedAt: 1, count: 1 };
    const shop = { ...packShop({ ...EMPTY_SHOP, preset: 'blacksmith', inventory: [good] }) };
    expect(readShop({ [SHOP_KEY]: { ...shop, inventory: [...shop.inventory, ...shop.inventory, null, 5, '../../x', ['24e:rope', 'many', null, 0], ['24e:rope', 1, -5, 0]], name: {}, priceModifier: 'x', look: { a: 1 }, ruleset: 9 } }))
      .toEqual({ ...EMPTY_SHOP, preset: 'blacksmith', inventory: [good] });
    for (const bad of [null, 'x', 7, [], {}, { inventory: 'x', look: null }]) expect(readShop({ [SHOP_KEY]: bad })).toEqual(EMPTY_SHOP);
    const packed = packLoot([loot]);
    expect(readLoot({ [LOOT_KEY]: [...packed, ...packed, null, 'x', ['b', 'bad key', 1, 'P', 1, 1], ['c', '24e:club', 1, 'P', 9e15, 1], ['d', '24e:club', 1, {}, 1, 1]] })).toEqual([loot]);
    for (const bad of [null, 'x', {}]) expect(readLoot({ [LOOT_KEY]: bad })).toEqual([]);
  });
  it('refuses a purchase sent twice', () => {
    const once = applyCommand(room([entry('24e:club')]), buy('24e:club', 10), player, 'a', 10);
    expect(() => applyCommand(once, buy('24e:club', 10), player, 'a', 10)).toThrow(/already/);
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

describe('price list files', () => {
  const values = (text: string) => Object.values(parsePriceList(text).list).map((v) => [v.name, v.priceCp, v.stock]);
  it('reads CSV with a header in any order, quotes and blanks', () => {
    expect(values('\uFEFFStock,Item,Cost\r\n3,"Horse, riding","1,500 gp"\r\n,Club,2 sp\r\nunlimited,Mace,\r\n')).toEqual([
      ['Horse, riding', 150000, 3], ['Club', 20, undefined], ['Mace', undefined, -1],
    ]);
  });
  it('reads headerless CSV, tabs, a coin in the header and plain text', () => {
    expect(values('Club,1.5\nMace,5,2')).toEqual([['Club', 150, undefined], ['Mace', 500, 2]]);
    expect(values('Name\tPrice (sp)\nClub\t3')).toEqual([['Club', 30, undefined]]);
    expect(values('Longsword: 20 gp')).toEqual([['Longsword', 2000, undefined]]);
    expect(values('Holy Water 25 gp\nRope: 5 sp')).toEqual([['Holy Water', 2500, undefined], ['Rope', 50, undefined]]);
  });
  it('reports what it cannot read, never guesses', () => {
    const { list, problems } = parsePriceList('Name,Price\nClub,cheap\nPlate,1,500\nMace,0\nDagger,2');
    expect(Object.keys(list)).toEqual(['dagger']);
    expect(problems).toHaveLength(3);
    expect(parsePriceList('Plate Armor,1,500 gp').problems).toHaveLength(1);
    expect(values('Plate Armor: 1,500 gp\nHalf Plate 1,750\nShield - 10,,')).toEqual([['Plate Armor', 150000, undefined], ['Half Plate', 175000, undefined]]);
  });
  it('matches names loosely and skips prices equal to the SRD', () => {
    const item = (key: string, name: string) => normalize(key, { index: 'x', name, cost: { quantity: 2, unit: 'gp' } });
    const items = { '14e:a': item('14e:a', 'Horse, riding'), '14e:b': item('14e:b', 'Club') };
    const { list } = parsePriceList('Name,Price\nhorse (Riding),90\nCLUB,2');
    expect(changesFor([entry('14e:a'), entry('14e:b')], items, list)).toEqual([
      { key: '14e:a', priceCp: 9000, stock: undefined }, { key: '14e:b', priceCp: null, stock: undefined },
    ]);
  });
});

describe('item cards', () => {
  it('always carry the name and facts, and shrink and grow to hold whole descriptions', () => {
    const sword = normalize('24e:longsword', { index: 'longsword', name: 'Longsword', cost: { quantity: 15, unit: 'gp' }, weight: 3, damage: { damage_dice: '1d8', damage_type: { index: 'slashing', name: 'Slashing' } } });
    const card = layoutCard(sword);
    expect(card.title.text).toBe('Longsword');
    expect(card.body.text).toMatch(/1d8/);
    expect(card.body.text.match(/3 lb/g)).toHaveLength(1);
    const bag = layoutCard({ ...sword, name: 'Bag of Holding' }).title;
    expect(bag.height).toBeCloseTo(bag.size * LINE_HEIGHT); // One line, so no gap is left under it
    const long = layoutCard({ ...sword, description: [`${'word '.repeat(1000)}end`, '| d4 | Effect |', '|---|---|', '| 1 | Bang |'] });
    expect(long.body.text).toMatch(/1d8[^]*word end\nd4 – Effect\n1 – Bang$/);
    expect(long.scale).toBe(2);
    expect(long.title.height + long.body.height).toBeLessThan(TEXT_AREA.height);
  });
  it('use a short version of long descriptions, and only of long ones', () => {
    const bag = (words: number) => normalize('24m:bag-of-holding', { index: 'bag-of-holding', name: 'Bag of Holding', desc: ['Wondrous Item (Uncommon)', 'word '.repeat(words)] });
    expect(cardDescription(bag(200))).toMatch(/always weighs 5 pounds[^]*Full rules/);
    expect(cardDescription(bag(90))).toMatch(/^word/);
    expect(summaryOf('14m:bag-of-holding')).toMatch(/always weighs 15 pounds/);
    for (const [name, text] of ALL_SUMMARIES) expect(text.split(/\s+/).length, name).toBeLessThanOrEqual(100);
  });
  it('use every quote for an item before repeating one', () => {
    const kept = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v) });
    const wand = { key: '24m:wand-of-secrets', source: 'magic-items' } as const;
    const all = quotesFor(wand).length;
    const said = Array.from({ length: all * 2 }, () => randomQuote(wand).text);
    expect(new Set(said.slice(0, all)).size).toBe(all);
    expect(said.slice(all)).toEqual(said.slice(0, all));
    vi.unstubAllGlobals();
    expect(randomQuote(wand).text).toMatch(/^“/);
  });
  it('carry a quote that suits the item and fits under the text', () => {
    const every = ALL_QUOTES.flat();
    expect(new Set(every.map((q) => q.text)).size).toBe(every.length);
    for (const { text, by } of every) {
      expect(text.split(' ').length, text).toBeLessThanOrEqual(30);
      expect(text).toMatch(/^“.+”$/);
      expect(by).toMatch(/^— .+, (human|elf|half-elf|dwarf|halfling|gnome|half-orc|tiefling|dragonborn|goliath|goblin|kobold) .+, aged \d+$/);
    }
    const said = (index: string) => quotesFor({ key: `24m:${index}`, source: 'magic-items' });
    expect(said('ring-of-the-ram')).toEqual(said('ring-of-warmth'));
    expect(said('ring-mail')).toEqual(said('plate-armor'));
    expect(said('something-new')).toHaveLength(16);
    const card = layoutCard(normalize('24e:rope', { index: 'rope', name: 'Rope', desc: 'word '.repeat(95) }), said('rope')[0]);
    expect(card.title.height + card.body.height + card.quote!.height).toBeLessThan(TEXT_AREA.height);
  });
});
