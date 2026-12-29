import type { Stock } from './types/quartermaster';

/** An added merchant, saved as merchants/<id>.json in the repository. Shared by the "Add a merchant" page and the build. */
export interface MerchantPackage {
  format: 1;
  id: string;
  name: string;
  blurb: string;
  stock: Stock;
  /** When it was made, so the page can tell its version is live */
  saved: number;
  /** Pictures as data URLs. The first of each is the standard one. Files made before tokens existed have none. */
  images: Record<Slot, string[]>;
}
export type PublishedMerchant = Pick<MerchantPackage, 'id' | 'name' | 'blurb' | 'stock' | 'saved'>;

export type Slot = 'front' | 'portrait' | 'map' | 'token';
export const SLOTS: Record<Slot, { label: string; width: number; height: number; transparent: boolean; path: string }> = {
  front: { label: 'Stall', width: 1600, height: 900, transparent: false, path: 'stall-front/stall-front-' },
  portrait: { label: 'Merchant', width: 1024, height: 1024, transparent: false, path: 'portrait/portrait-' },
  map: { label: 'Map stall', width: 900, height: 600, transparent: true, path: 'stall-map/stall-map-' },
  token: { label: 'Token', width: 400, height: 400, transparent: true, path: 'token/token-' },
};
export const SLOT_IDS = Object.keys(SLOTS) as Slot[];
export const STOCKS: Record<Stock, string> = {
  blacksmith: 'Weapons, armor and shields',
  apothecary: 'Potions, remedies and vials',
  'general-store': 'Adventuring gear and tools',
  stables: 'Mounts, saddles and carts',
  arcane: 'Foci and a random magic haul',
};
export const MAX_VERSIONS = 6;
/** GitHub's upload page takes files up to 25 MB */
export const PACKAGE_LIMIT = 24_000_000;
export const NAME_LIMIT = 40;
export const BLURB_LIMIT = 60;

/** "Moss & Moth" becomes "m-mossmoth". No inner dashes: picture names end in "-a", "-b" for extra versions. */
export function merchantId(name: string): string | null {
  const slug = name.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 30);
  return slug.length >= 2 ? `m-${slug}` : null;
}
/** First picture "m-moth", then "m-moth-a", "m-moth-b"... */
export const versionName = (id: string, i: number) => (i === 0 ? id : `${id}-${String.fromCharCode(96 + i)}`);

export const DATA_URL = /^data:image\/(png|jpeg|webp|gif);base64,([A-Za-z0-9+/]+=*)$/;

/** Returns the package, or throws with the reason it can't be used. */
export function checkPackage(raw: unknown): MerchantPackage {
  const m = raw as MerchantPackage;
  if (typeof m !== 'object' || m === null || m.format !== 1) throw new Error('is not a merchant file');
  if (typeof m.name !== 'string' || !m.name.trim() || m.name.length > NAME_LIMIT) throw new Error('has no usable name');
  if (m.id !== merchantId(m.name)) throw new Error('has an ID that does not match its name');
  if (typeof m.blurb !== 'string' || m.blurb.length > BLURB_LIMIT) throw new Error('has no usable description');
  if (!Object.keys(STOCKS).includes(m.stock)) throw new Error('does not say what it sells');
  if (typeof m.saved !== 'number') throw new Error('has no date');
  if (typeof m.images !== 'object' || m.images === null) throw new Error('has no pictures');
  m.images.token ??= [];
  for (const slot of SLOT_IDS) {
    const list = m.images[slot];
    if (!Array.isArray(list) || list.length > MAX_VERSIONS || !list.every((i) => typeof i === 'string' && DATA_URL.test(i))) {
      throw new Error(`has unusable pictures for "${SLOTS[slot].label}"`);
    }
  }
  if (!SLOT_IDS.some((s) => m.images[s].length)) throw new Error('has no pictures');
  return m;
}
