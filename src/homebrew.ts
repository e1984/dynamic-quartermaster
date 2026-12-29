import { clip } from './api/normalize';
import { isHomebrew, nameFromKey } from './api/keys';
import type { Homebrew, LootEntry, PackedHomebrew, SrdItem, StockEntry } from './types/quartermaster';

/** Homebrew details live in the room, where every extension shares 16 kB, so they get a fixed part of it. */
export const HOMEBREW_LIMIT = 6_000;
export const LONGEST = { name: 48, category: 24, rarity: 24, description: 500 };

const line = (v: unknown, max: number) => (typeof v === 'string' ? clip(v.replace(/[\s\p{Cc}]+/gu, ' ').trim(), max) : '');
const paragraphs = (v: unknown, max: number) =>
  typeof v === 'string' ? clip(v.replace(/\r\n?/g, '\n').replace(/[^\S\n]+/g, ' ').replace(/[^\P{Cc}\n]/gu, '').replace(/ ?\n[\n ]*/g, '\n').trim(), max) : '';

/** "Moonpetal Tea +1" is kept as "hb:moonpetal-tea-plus1" */
export const homebrewKey = (name: string) =>
  `hb:${line(name, LONGEST.name).toLowerCase().normalize('NFKD').replace(/\+/g, ' plus').replace(/['’\p{M}]/gu, '').normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')}`;

/** Lines homebrew up with the shop's own categories, so one filter covers both */
const SAME_AS: [RegExp, string][] = [
  [/^weapons?$/i, 'Weapons'], [/^(armou?rs?|shields?)$/i, 'Armor'], [/^tools?$/i, 'Tools'], [/^(mounts?|vehicles?|tack)$/i, 'Mounts & Tack'],
  [/^(magic|wondrous)( items?)?$/i, 'Magic'], [/^(adventuring )?gear$/i, 'Gear'],
];
export function makeHomebrew(raw: { name: unknown; priceCp: unknown; category?: unknown; rarity?: unknown; weight?: unknown; description?: unknown }): Homebrew | null {
  const name = line(raw.name, LONGEST.name), key = homebrewKey(name);
  if (!isHomebrew(key) || !Number.isSafeInteger(raw.priceCp) || (raw.priceCp as number) < 1) return null;
  const type = line(raw.category, LONGEST.category), rarity = line(raw.rarity, LONGEST.rarity), weight = raw.weight;
  return {
    key, name, priceCp: raw.priceCp as number,
    category: SAME_AS.find(([re]) => re.test(type))?.[1] ?? (type.charAt(0).toUpperCase() + type.slice(1) || (rarity ? 'Magic' : 'Gear')),
    ...(rarity && { rarity }), ...(typeof weight === 'number' && weight > 0 && weight < 1e6 && { weight }),
    description: paragraphs(raw.description, LONGEST.description),
  };
}

export const packHomebrew = (h: Homebrew): PackedHomebrew => [h.name, h.priceCp, h.category, h.rarity ?? 0, h.weight ?? 0, h.description];
export function unpackHomebrew(p: unknown): Homebrew | null {
  if (!Array.isArray(p)) return null;
  const [name, priceCp, category, rarity, weight, description] = p;
  return makeHomebrew({ name, priceCp, category, rarity, weight, description });
}
export const homebrewBytes = (all: Homebrew[]) => new TextEncoder().encode(JSON.stringify(all.map(packHomebrew))).length;

/** Later entries replace earlier ones of the same name */
export const mergeHomebrew = (...lists: Homebrew[][]) => [...new Map(lists.flat().map((h) => [h.key, h])).values()];
/** Only what's for sale or in the pack takes up room */
export function inUse(all: Homebrew[], inventory: StockEntry[], loot: LootEntry[]): Homebrew[] {
  const used = new Set([...inventory, ...loot].map((e) => e.key));
  return all.filter((h) => used.has(h.key));
}

/** The same shape as an SRD item, so lists, details and cards treat it alike */
export function homebrewItem(key: string, all: Homebrew[]): SrdItem {
  const h = all.find((x) => x.key === key);
  const text = h?.description ? h.description.split('\n') : [];
  return {
    key, name: h?.name ?? nameFromKey(key), source: h?.rarity ? 'magic-items' : 'equipment', ruleset: null,
    category: h?.category ?? 'Gear', baseCp: h?.priceCp ?? null, weight: h?.weight, rarity: h?.rarity, isArms: false,
    summary: [h?.rarity, clip(text[0] ?? '')].filter(Boolean).join(' • ') || (h?.category ?? 'Gear'),
    stats: h?.rarity ? [['Rarity', h.rarity]] : [], description: text, variantKeys: [],
  };
}

/** What a merchant had when the GM switched to another, kept in the GM's browser until that merchant is back */
export interface SavedHomebrew { item: Homebrew; stock: number }
const STORAGE = 'quartermaster:homebrew';
let memory: Record<string, unknown> = {};
function readAll(): Record<string, unknown> {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE) ?? 'null');
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? { ...saved } : memory;
  } catch {
    return memory;
  }
}
/** `shelf` is a merchant in one room, as campaigns shouldn't share homebrew by accident */
export function savedHomebrew(shelf: string): SavedHomebrew[] {
  const mine = readAll()[shelf];
  return (Array.isArray(mine) ? mine : []).flatMap((e) => {
    const item = Array.isArray(e) ? unpackHomebrew(e[0]) : null;
    return item ? [{ item, stock: Number.isSafeInteger(e[1]) && e[1] >= -1 ? e[1] : -1 }] : [];
  });
}
export function saveHomebrew(shelf: string, list: SavedHomebrew[]) {
  memory = readAll();
  if (list.length) memory[shelf] = list.map((s) => [packHomebrew(s.item), s.stock]);
  else delete memory[shelf];
  try {
    localStorage.setItem(STORAGE, JSON.stringify(memory));
  } catch {
    // Blocked or full: it lasts until the window closes
  }
}
/** Homebrew for sale now, at its current price and stock. Pinned items go along to the next merchant instead. */
export const onShelf = (inventory: StockEntry[], all: Homebrew[]): SavedHomebrew[] =>
  inventory.flatMap((e) => {
    const item = !e.pinned && all.find((h) => h.key === e.key);
    return item ? [{ item: { ...item, priceCp: e.priceCp ?? item.priceCp }, stock: e.stock }] : [];
  });
