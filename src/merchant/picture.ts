import { SLOTS, type Slot } from '../merchantPackage';

export interface Picture { url: string; notes: string[] }

function canvas(width: number, height: number) {
  const c = Object.assign(document.createElement('canvas'), { width, height });
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingQuality = 'high';
  return { c, g };
}

/** Share of pixels that are see-through */
function clearShare(g: CanvasRenderingContext2D, w: number, h: number) {
  const { data } = g.getImageData(0, 0, w, h);
  let clear = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] < 20) clear++;
  return clear / (w * h);
}

/** Fit a picture to its slot: solid ones are cropped to fill it, map stalls are shrunk to sit inside. */
export async function preparePicture(file: Blob, slot: Slot): Promise<Picture> {
  const { width, height, transparent, label } = SLOTS[slot];
  const image = await createImageBitmap(file).catch(() => null);
  if (!image) throw new Error("That file isn't a picture this browser can open. Use PNG, JPEG or WebP.");

  const notes: string[] = [];
  const [sx, sy] = [width / image.width, height / image.height];
  const scale = transparent ? Math.min(sx, sy) : Math.max(sx, sy);
  if (Math.abs(sx / sy - 1) > 0.02) notes.push(transparent ? `Not ${width} × ${height}, so it has space around it.` : `Edges were cropped to fit ${width} × ${height}.`);
  if (scale > 1.25) notes.push(`Smaller than ${width} × ${height}, so it may look soft.`);

  const [w, h] = [image.width * scale, image.height * scale];
  const { c, g } = canvas(width, height);
  if (!transparent) {
    g.fillStyle = '#1e1915';
    g.fillRect(0, 0, width, height);
  }
  g.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
  if (transparent) {
    const small = canvas(200, 200);
    small.g.drawImage(image, 0, 0, 200, 200);
    if (clearShare(small.g, 200, 200) < 0.02) notes.push(`No see-through background, so "${label}" will show as a box.`);
  }
  image.close();

  // Safari can't write WebP and quietly returns PNG instead
  const webp = c.toDataURL('image/webp', 0.9);
  return { url: webp.startsWith('data:image/webp') ? webp : transparent ? webp : c.toDataURL('image/jpeg', 0.9), notes };
}
