import type { PresetId } from './types/quartermaster';

/** URL of a piece of artwork, or null if it hasn't been delivered yet. */
const art = (path: string) => (__ART__.includes(path) ? new URL(`${import.meta.env.BASE_URL}assets/${path}`, location.href).href : null);

export const stallFront = (preset: PresetId | 'closed') => art(`stall-front/stall-front-${preset}.webp`);
export const stallMap = (preset: PresetId) => art(`stall-map/stall-map-${preset}.webp`);
export const portrait = (preset: PresetId) => art(`portrait/portrait-${preset}.webp`);

/** Pixel sizes of the map stalls: 300 px per map square. */
export const STALL_DPI = 300;
export const stallSize = (preset: PresetId) => (preset === 'stables' ? { width: 1200, height: 900 } : { width: 900, height: 600 });
