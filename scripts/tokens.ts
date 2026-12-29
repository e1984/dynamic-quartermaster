import sharp from 'sharp';
import { USUAL, type Crop } from '../src/crop';

/** A map square at 400 px, sharp enough to zoom in on */
export const TOKEN_SIZE = 400;
const RING = 10;
const mid = TOKEN_SIZE / 2;
const svg = (inner: string) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${TOKEN_SIZE}" height="${TOKEN_SIZE}">${inner}</svg>`);
const DISC = svg(`<circle cx="${mid}" cy="${mid}" r="${mid - 1}"/>`);
const EDGE = svg(`<circle cx="${mid}" cy="${mid}" r="${mid - 1 - RING / 2}" fill="none" stroke="#d4a24c" stroke-width="${RING}"/>`);

/** The round map token of a merchant: the part of the portrait the shop shows, in a brass ring. Owlbear can't cut pictures to shape itself. */
export async function tokenFrom(portrait: Buffer | string, [x, y, size]: Crop = USUAL): Promise<Buffer> {
  const { width = 0, height = 0 } = await sharp(portrait).metadata();
  const side = Math.max(1, Math.round(Math.min(width, height) * size));
  const at = (v: number, whole: number) => Math.min(whole - side, Math.round(v * whole));
  return sharp(portrait)
    .extract({ left: at(x, width), top: at(y, height), width: side, height: side })
    .resize(TOKEN_SIZE, TOKEN_SIZE)
    .composite([{ input: EDGE }, { input: DISC, blend: 'dest-in' }])
    .webp({ quality: 86, alphaQuality: 95 })
    .toBuffer();
}

/** A token picture as supplied. One without a see-through background is cut to a circle. */
export async function fitToken(data: Uint8Array): Promise<Buffer> {
  const isBox = (await sharp(data).stats()).isOpaque;
  const fitted = await sharp(data, { limitInputPixels: 50_000_000 })
    .resize({ width: TOKEN_SIZE, height: TOKEN_SIZE, fit: isBox ? 'cover' : 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  return sharp(fitted).composite(isBox ? [{ input: DISC, blend: 'dest-in' }] : []).webp({ quality: 86, alphaQuality: 95 }).toBuffer();
}
