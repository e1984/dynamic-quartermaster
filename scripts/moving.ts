import sharp from 'sharp';

/** Most a moving picture may weigh once converted, so a stall still opens quickly on a phone */
const MAX_BYTES = 4_000_000;
/** Width × height × frames that can be converted without running out of memory */
const MAX_PIXELS = 300_000_000;

/** Smaller than the still pictures: the panel is about 420 px wide, and map stalls are 150 px per square */
const WIDTHS: Record<string, number> = { 'stall-front': 800, portrait: 512 };
const CLEAR = { r: 0, g: 0, b: 0, alpha: 0 };

/**
 * The moving version of an animated GIF or WebP, or null if the picture doesn't move.
 * The panel gets an animated WebP. The map gets a GIF, the animated picture format Owlbear says it plays.
 * Throws with the reason if it can't be used; the still version is there to fall back on.
 */
export async function makeMoving(data: Uint8Array, dir: string, name: string, [width, height]: [number, number], transparent: boolean): Promise<[string, Buffer] | null> {
  const { pages = 1, width: w = 0, pageHeight, height: h = 0 } = await sharp(data).metadata();
  if (pages < 2) return null;
  if (dir === 'card') throw new Error('item cards stay still');
  if (dir === 'token') throw new Error('tokens stay still');
  if (w * (pageHeight ?? h) * pages > MAX_PIXELS) throw new Error('it has too many frames for its size');

  const map = dir === 'stall-map';
  const scale = map ? 0.5 : WIDTHS[dir] / width;
  const fitted = sharp(data, { animated: true, limitInputPixels: MAX_PIXELS }).resize({
    width: Math.round(width * scale), height: Math.round(height * scale), fit: transparent ? 'contain' : 'cover', background: CLEAR,
  });
  const image = transparent ? fitted : fitted.flatten({ background: '#1E1915' });
  for (const step of [0, 1, 2]) {
    const out = await (map
      ? image.clone().gif({ loop: 0, colours: [256, 128, 64][step], interFrameMaxError: [2, 8, 16][step] })
      : image.clone().webp({ loop: 0, quality: [75, 55, 35][step], effort: 3 })
    ).toBuffer();
    if (out.length <= MAX_BYTES) return [`moving/${dir}/${name}.${map ? 'gif' : 'webp'}`, out];
  }
  throw new Error('it is too big. Use fewer frames');
}
