import { readCrop, sameCrop, type Crop } from './crop';
import { NAME_LIMIT } from './merchantPackage';

/**
 * What the "Manage merchants" page changes: shops and pictures taken out, their names, and how merchants are cropped.
 * Nothing is deleted, so anything can be put back. Saved as merchants/catalog.json.
 * Keys are "shop:stables" for a shop and "portrait/portrait-stables-c" for a picture.
 */
export interface Change { removed?: true; name?: string; crop?: Crop }
export interface Catalog {
  format: 1;
  /** When it was saved, so the newest of two copies wins and the page can tell its version is live */
  saved: number;
  changes: Record<string, Change>;
}
export const EMPTY: Catalog = { format: 1, saved: 0, changes: {} };
/** Saving the file twice gives "catalog (1).json", so that counts too */
export const isCatalogFile = (name: string) => /^catalog\b.*\.json$/i.test(name);
export const shopKey = (id: string) => `shop:${id}`;

const KEY = /^(shop:[a-z0-9-]{1,40}|(portrait|stall-front|stall-map|token|card)\/[a-z0-9-]{1,60})$/;

/** Returns a clean copy, or throws with the reason it can't be used. */
export function checkCatalog(raw: unknown): Catalog {
  const c = raw as Catalog;
  if (typeof c !== 'object' || c === null || c.format !== 1 || typeof c.saved !== 'number' || typeof c.changes !== 'object' || c.changes === null) {
    throw new Error('is not a list of changes');
  }
  const changes: Catalog['changes'] = {};
  for (const [key, change] of Object.entries(c.changes)) {
    if (KEY.test(key) && typeof change === 'object' && change !== null) put(changes, key, change);
  }
  return { format: 1, saved: c.saved, changes };
}

function put(changes: Catalog['changes'], key: string, { removed, name, crop: raw }: Change) {
  const trimmed = typeof name === 'string' ? name.trim().slice(0, NAME_LIMIT) : '';
  const crop = key.startsWith('portrait/') ? readCrop(raw) : undefined;
  delete changes[key];
  if (removed === true || trimmed || crop) changes[key] = { ...(removed === true && { removed }), ...(trimmed && { name: trimmed }), ...(crop && { crop }) };
}
export function withChange(c: Catalog, key: string, change: { removed?: boolean; name?: string; crop?: Crop }): Catalog {
  // Not trimmed yet, or nobody could type a space
  const { removed, name, crop } = { ...c.changes[key], ...change };
  return { ...c, changes: { ...c.changes, [key]: { ...(removed && { removed }), ...(name && { name }), ...(crop && !sameCrop(crop) && { crop }) } } };
}

export const newest = (all: Catalog[]) => all.reduce((a, b) => (b.saved > a.saved ? b : a), EMPTY);

const same = (a?: Change, b?: Change) => a?.removed === b?.removed && (a?.name ?? '').trim() === (b?.name ?? '').trim() && sameCrop(a?.crop, b?.crop);
export const changedKeys = (from: Catalog, to: Catalog) =>
  [...new Set([...Object.keys(from.changes), ...Object.keys(to.changes)])].filter((k) => !same(from.changes[k], to.changes[k]));

/** Puts what was edited on this page onto the latest saved copy, so someone else's changes survive */
export function merge(from: Catalog, edited: Catalog, latest: Catalog): Catalog {
  const changes = { ...latest.changes };
  for (const key of changedKeys(from, edited)) put(changes, key, edited.changes[key] ?? {});
  return { format: 1, saved: Date.now(), changes };
}
