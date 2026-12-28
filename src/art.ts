import { stockOf } from './api/presets';
import type { PresetId, ShopState } from './types/quartermaster';

/**
 * Every picture has a name like "blacksmith" or "blacksmith-b" inside its family.
 * The GM can put any picture of a family in any slot: an apothecary's portrait at the forge, say.
 */
const FAMILIES = {
  front: { path: 'stall-front/stall-front-', standard: '' },
  portrait: { path: 'portrait/portrait-', standard: '' },
  map: { path: 'stall-map/stall-map-', standard: '' },
  closed: { path: 'stall-front/stall-front-', standard: 'closed' },
  card: { path: 'card/item-card', standard: '' },
} as const;
export type Family = keyof typeof FAMILIES;

const url = (file: string) => new URL(`${import.meta.env.BASE_URL}assets/${file}`, location.href).href;
const fileOf = (family: Family, name: string) => `${FAMILIES[family].path}${name}.webp`;
const has = (family: Family, name: string) => __ART__.includes(fileOf(family, name));

/** Which slot of the shop's look a picture fills. */
export const slotOf = (family: Family, preset: PresetId) => (family === 'closed' || family === 'card' ? family : `${family}:${preset}`);
export const standardName = (family: Family, preset: PresetId) =>
  family === 'closed' ? 'closed' : family === 'card' ? '' : preset;

/** The picture in use, or null if its artwork hasn't been delivered. */
export function chosenName(shop: Pick<ShopState, 'look'>, family: Family, preset: PresetId): string | null {
  const choice = shop.look[slotOf(family, preset)];
  if (choice !== undefined && has(family, choice)) return choice;
  // An added merchant can come without some pictures; it borrows those from the built-in one selling the same things
  return [standardName(family, preset), standardName(family, stockOf(preset) ?? 'general-store')].find((name) => has(family, name)) ?? null;
}
export function chosenUrl(shop: Pick<ShopState, 'look'>, family: Family, preset: PresetId): string | null {
  const name = chosenName(shop, family, preset);
  return name === null ? null : url(fileOf(family, name));
}

/** The animated version of the picture in use, if it has one. GIF on the map, WebP in the panel. */
export function movingUrl(shop: Pick<ShopState, 'look'>, family: Family, preset: PresetId): string | null {
  const name = chosenName(shop, family, preset);
  const file = name !== null && movingFile(family, name);
  return file ? url(file) : null;
}
const movingFile = (family: Family, name: string) => {
  const stem = `moving/${FAMILIES[family].path}${name}.`;
  return __MOVING__.find((f) => f === `${stem}webp` || f === `${stem}gif`);
};
export const moves = (family: Family, name: string) => movingFile(family, name) !== undefined;

export const thumbUrl = (family: Family, name: string) => url(`thumb/${fileOf(family, name)}`);

/** Everything the GM can choose from: this stall's own versions, then the rest of the family. */
export function choices(family: Family, preset: PresetId): { own: string[]; others: string[] } {
  const { path } = FAMILIES[family];
  const names = __ART__.filter((f) => f.startsWith(path)).map((f) => f.slice(path.length, -'.webp'.length)).sort();
  const standard = standardName(family, preset);
  const isOwn = (n: string) => n === standard || new RegExp(`^${standard}-[a-z]$`).test(n);
  const isClosed = (n: string) => n.startsWith('closed');
  return {
    own: names.filter(isOwn),
    others: family === 'closed' || family === 'card' ? [] : names.filter((n) => !isOwn(n) && !isClosed(n)),
  };
}

/** Pixel sizes of the map stalls: 300 px per map square. */
export const STALL_DPI = 300;
export const stallSize = (name: string) => (name.startsWith('stables') ? { width: 1200, height: 900 } : { width: 900, height: 600 });
