import type { CSSProperties } from 'react';

/** The square part of a merchant's picture the shop shows: left, top and side, each a share of the picture's width */
export type Crop = [x: number, y: number, size: number];
/** From the top of the head to the belt, a bit over half of the picture */
export const USUAL: Crop = [0.125, 0.02, 0.75];
export const WHOLE: Crop = [0, 0, 1];
export const SMALLEST = 0.25;

const round = (n: number) => Math.round(n * 1000) / 1000;
/** Keeps a crop inside the picture. Zooming holds the middle still. */
export function fit(x: number, y: number, size: number): Crop {
  const s = round(Math.min(1, Math.max(SMALLEST, size)));
  const at = (v: number) => round(Math.min(1 - s, Math.max(0, v)));
  return [at(x), at(y), s];
}
export const zoom = ([x, y, s]: Crop, size: number): Crop => {
  const next = Math.min(1, Math.max(SMALLEST, size));
  return fit(x + (s - next) / 2, y + (s - next) / 2, next);
};
export const sameCrop = (a: Crop = USUAL, b: Crop = USUAL) => a.every((n, i) => n === b[i]);

/** Undefined for the usual crop, or for anything that isn't one */
export function readCrop(raw: unknown): Crop | undefined {
  if (!Array.isArray(raw) || raw.length !== 3 || !raw.every((n) => typeof n === 'number' && Number.isFinite(n))) return undefined;
  const crop = fit(raw[0], raw[1], raw[2]);
  return sameCrop(crop) ? undefined : crop;
}
export const cropStyle = ([x, y, s]: Crop): CSSProperties => ({ position: 'absolute', maxWidth: 'none', width: `${100 / s}%`, height: `${100 / s}%`, left: `${(-100 * x) / s}%`, top: `${(-100 * y) / s}%` });
