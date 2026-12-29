import { stockOf } from './api/presets';
import { USUAL, type Crop } from './crop';
import { published } from './published';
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
  token: { path: 'token/token-', standard: '' },
  card: { path: 'card/item-card', standard: '' },
} as const;
export type Family = keyof typeof FAMILIES;

/** The choice of token that follows the merchant's portrait, instead of a token picture */
export const FROM_PORTRAIT = 'portrait';

const url = (file: string) => new URL(`${import.meta.env.BASE_URL}assets/${file}`, location.href).href;
const fileOf = (family: Family, name: string) => `${FAMILIES[family].path}${name}.webp`;
/** How the "Manage merchants" page refers to a picture */
export const pictureKey = (family: Family, name: string) => fileOf(family, name).replace(/\.webp$/, '');
const has = (family: Family, name: string) => published.art.includes(fileOf(family, name)) && !published.catalog.changes[pictureKey(family, name)]?.removed;

/** Which slot of the shop's look a picture fills. */
export const slotOf = (family: Family, preset: PresetId) => (family === 'closed' || family === 'card' ? family : `${family}:${preset}`);
export const standardName = (family: Family, preset: PresetId) =>
  family === 'closed' ? 'closed' : family === 'card' ? '' : preset;

/** The picture in use, or null if its artwork hasn't been delivered. */
export function chosenName(shop: Pick<ShopState, 'look'>, family: Family, preset: PresetId): string | null {
  const choice = shop.look[slotOf(family, preset)];
  if (family === 'token') {
    // Never borrowed by itself: without a token of its own, a merchant's token is made from its portrait
    if (choice === FROM_PORTRAIT) return null;
    return choice !== undefined && has(family, choice) ? choice : ownPictures(family, preset).find((name) => has(family, name)) ?? null;
  }
  if (choice !== undefined && has(family, choice)) return choice;
  // An added merchant can come without some pictures; it borrows those from the built-in one selling the same things
  // If the usual picture was removed, the next of its own versions steps in
  return [preset, stockOf(preset) ?? 'general-store'].flatMap((p) => ownPictures(family, p)).find((name) => has(family, name)) ?? null;
}
export function chosenUrl(shop: Pick<ShopState, 'look'>, family: Family, preset: PresetId): string | null {
  const name = chosenName(shop, family, preset);
  return name === null ? null : url(fileOf(family, name));
}

/** The catalog key of the picture in use, such as "portrait/portrait-arcane-h" */
export function chosenKey(shop: Pick<ShopState, 'look'>, family: Family, preset: PresetId): string | null {
  const name = chosenName(shop, family, preset);
  return name === null ? null : pictureKey(family, name);
}
export const cropOf = (key: string | null): Crop => (key !== null && published.catalog.changes[key]?.crop) || USUAL;
/** A picture by its catalog key, if there is one. Anything else is refused, so a link can't show pictures from elsewhere. */
export function pictureFrom(key: string) {
  const moving = published.moving.find((f) => f === `moving/${key}.webp`);
  return published.art.includes(`${key}.webp`) ? { url: url(`${key}.webp`), moving: moving ? url(moving) : null, name: published.catalog.changes[key]?.name } : null;
}

/** The animated version of the picture in use, if it has one. GIF on the map, WebP in the panel. */
export function movingUrl(shop: Pick<ShopState, 'look'>, family: Family, preset: PresetId): string | null {
  const name = chosenName(shop, family, preset);
  const file = name !== null && movingFile(family, name);
  return file ? url(file) : null;
}
const movingFile = (family: Family, name: string) => {
  const stem = `moving/${FAMILIES[family].path}${name}.`;
  return published.moving.find((f) => f === `${stem}webp` || f === `${stem}gif`);
};
export const moves = (family: Family, name: string) => movingFile(family, name) !== undefined;

export const pictureUrl = (family: Family, name: string) => url(fileOf(family, name));
export const thumbUrl = (family: Family, name: string) => url(`thumb/${fileOf(family, name)}`);

const names = (family: Family) => {
  const { path } = FAMILIES[family];
  return published.art.filter((f) => f.startsWith(path)).map((f) => f.slice(path.length, -'.webp'.length)).sort();
};
/** A stall's own versions, removed ones included. The standard one sorts first. */
export function ownPictures(family: Family, preset: PresetId): string[] {
  const standard = standardName(family, preset);
  return names(family).filter((n) => n === standard || (n.startsWith(`${standard}-`) && /^-[a-z]$/.test(n.slice(standard.length))));
}
/** "stables" is version 1, "stables-a" version 2 */
export const versionOf = (name: string) => (/-[a-z]$/.test(name) ? name.charCodeAt(name.length - 1) - 95 : 1);
export const givenName = (family: Family, name: string) => published.catalog.changes[pictureKey(family, name)]?.name;

/** Everything the GM can choose from: this stall's own versions, then the rest of the family. */
export function choices(family: Family, preset: PresetId): { own: string[]; others: string[] } {
  const own = ownPictures(family, preset);
  return {
    own: own.filter((n) => has(family, n)),
    others: family === 'closed' || family === 'card' ? [] : names(family).filter((n) => !own.includes(n) && !n.startsWith('closed') && has(family, n)),
  };
}

/** The file in assets/token/ for the merchant in use: its own token picture, or the one the build makes from its cropped portrait. */
export function tokenName(shop: Pick<ShopState, 'look'>, preset: PresetId): string | null {
  const own = chosenName(shop, 'token', preset);
  if (own !== null) return `token-${own}`;
  const portrait = chosenName(shop, 'portrait', preset);
  return portrait === null ? null : `portrait-${portrait}`;
}
export const tokenUrl = (name: string) => url(`token/${name}.webp`);

/** Pixel sizes of the map stalls: 300 px per map square. */
export const STALL_DPI = 300;
export const stallSize = (name: string) => (name.startsWith('stables') ? { width: 1200, height: 900 } : { width: 900, height: 600 });
