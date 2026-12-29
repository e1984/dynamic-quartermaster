import type { PresetId, Ruleset, SrdItem, Stock, StockEntry } from '../types/quartermaster';
import { shopKey } from '../catalog';
import { published } from '../published';
import { fetchCategory, fetchItem, fetchMagicIndex } from './dnd5eClient';

export interface Preset { id: PresetId; label: string; blurb: string; stock: Stock }
const BUILT_IN: (Omit<Preset, 'stock'> & { id: Stock })[] = [
  { id: 'blacksmith', label: 'Blacksmith', blurb: 'Weapons, armor and shields' },
  { id: 'apothecary', label: 'Apothecary', blurb: 'Potions, remedies and vials' },
  { id: 'general-store', label: 'General Store', blurb: 'Adventuring gear and tools' },
  { id: 'stables', label: 'Stables & Tack', blurb: 'Mounts, saddles and carts' },
  { id: 'arcane', label: 'Arcane Oddities', blurb: 'Foci and a random magic haul' },
];
/** The five built-in merchants, then the ones added through the "Add a merchant" page. */
export const ORIGINALS: Preset[] = [
  ...BUILT_IN.map((p) => ({ ...p, stock: p.id })),
  ...published.merchants.map((m) => ({ id: m.id, label: m.name, blurb: m.blurb, stock: m.stock })),
];
/** The same, with the names given on the "Manage merchants" page. A removed one still works where it's already set up. */
export const PRESETS: Preset[] = ORIGINALS.map((p) => ({ ...p, label: published.catalog.changes[shopKey(p.id)]?.name ?? p.label }));
export const OFFERED = PRESETS.filter((p) => !published.catalog.changes[shopKey(p.id)]?.removed);
const preset = (id: PresetId | null) => PRESETS.find((p) => p.id === id);
// A room can remember a merchant that has since been taken out of the extension
export const presetLabel = (id: PresetId) => preset(id)?.label ?? 'Merchant';
export const stockOf = (id: PresetId | null) => preset(id)?.stock ?? null;

const ARCANE_COUNT = 20;
const FORGE_MAGIC_COUNT = 8;
const REMEDIES = /acid|alchemist|antitoxin|healer|herbalism|holy-water|incense|oil|perfume|poison|potion|vial|flask|component-pouch/;

const isMagic = (key: string) => key[2] === 'm';
const entry = (key: string, stock = -1): StockEntry => ({ key, stock, priceCp: null, pinned: false });

async function categories(ruleset: Ruleset, ...names: string[]) {
  return [...new Set((await Promise.all(names.map((n) => fetchCategory(ruleset, n)))).flat())];
}
const ordinary = async (ruleset: Ruleset, ...names: string[]) => (await categories(ruleset, ...names)).filter((k) => !isMagic(k));

function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** A sellable item, not a "parent" entry that only lists its variants, and not a priceless artifact. */
const sellable = (i: SrdItem) => i.variantKeys.length === 0 && i.baseCp !== null;
const load = async (keys: string[]) =>
  (await Promise.allSettled(keys.map(fetchItem))).flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));

async function pickMagic(pool: string[], count: number, wanted: (i: SrdItem) => boolean = () => true) {
  const queue = shuffle(pool);
  const picked: SrdItem[] = [];
  while (picked.length < count && queue.length) {
    const batch = await load(queue.splice(0, count));
    if (!batch.length) throw new Error('The item library is not answering');
    picked.push(...batch.filter((i) => sellable(i) && wanted(i)));
  }
  return picked.slice(0, count).map((i) => entry(i.key, 1));
}

export async function buildInventory(stock: Stock, ruleset: Ruleset, forgeMagic: boolean): Promise<StockEntry[]> {
  switch (stock) {
    case 'blacksmith': {
      const goods = await ordinary(ruleset, ruleset === '2014' ? 'weapon' : 'weapons', 'armor', 'shields');
      const plain = goods.map((k) => entry(k));
      if (!forgeMagic) return plain;
      // 2014 lists magic arms inside the weapon and armor categories; 2024 only in the full magic list.
      const pool = ruleset === '2014' ? (await categories(ruleset, 'weapon', 'armor')).filter(isMagic) : await fetchMagicIndex(ruleset);
      const isArms = (i: SrdItem) => i.isArms && !/^common/i.test(i.rarity ?? '');
      return [...(await pickMagic(pool, FORGE_MAGIC_COUNT, isArms)), ...plain];
    }
    case 'apothecary': {
      const gear = (await ordinary(ruleset, 'adventuring-gear', 'tools')).filter((k) => REMEDIES.test(k));
      const listed = await load(await categories(ruleset, ruleset === '2014' ? 'potion' : 'potions'));
      const variants = await load(listed.flatMap((i) => i.variantKeys));
      // 2024 folds the stronger healing potions into one unsellable entry; the 2014 ones heal the same amounts.
      if (ruleset === '2024') {
        variants.push(...(await load(['greater', 'superior', 'supreme'].map((s) => `14m:potion-of-healing-${s}`))));
      }
      const names = new Set((await load(gear)).map((i) => i.name));
      const potions = new Map([...listed, ...variants].filter((i) => sellable(i) && !names.has(i.name)).map((i) => [i.key, i]));
      return [...gear, ...potions.keys()].map((k) => entry(k));
    }
    case 'general-store':
      return (await ordinary(ruleset, 'adventuring-gear', 'tools', ...(ruleset === '2014' ? ['kits'] : []))).map((k) => entry(k));
    case 'stables': {
      // The 2024 data has no mounts, tack or vehicles, so both rulesets sell the 2014 list. Ships stay in port.
      const [all, ships] = await Promise.all([
        ordinary('2014', 'mounts-and-vehicles', 'tack-harness-and-drawn-vehicles'),
        fetchCategory('2014', 'waterborne-vehicles'),
      ]);
      return all.filter((k) => !ships.includes(k)).map((k) => entry(k));
    }
    case 'arcane': {
      const [foci, pool] = await Promise.all([ordinary(ruleset, 'arcane-foci', 'druidic-foci'), fetchMagicIndex(ruleset)]);
      return [...(await pickMagic(pool, ARCANE_COUNT)), ...foci.map((k) => entry(k))];
    }
  }
}
