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

/** Bigger ones rarely fit the shop's own limit after converting, and make GitHub refuse the merchant */
const MAX_ANIMATION = 8_000_000;

/** "image/gif" or "image/webp" for a picture with several frames, else null. The build has the final say. */
async function animationType(file: Blob): Promise<string | null> {
  const b = new Uint8Array(await file.arrayBuffer());
  const text = (at: number) => String.fromCharCode(...b.subarray(at, at + 4));
  if (text(0) === 'RIFF' && text(12) === 'VP8X') return b[20] & 2 ? 'image/webp' : null;
  if (text(0) !== 'GIF8') return null;
  let frames = 0;
  for (let i = 0; i < b.length - 2 && frames < 2; i++) if (b[i] === 0x21 && b[i + 1] === 0xf9 && b[i + 2] === 4) frames++;
  return frames > 1 ? 'image/gif' : null;
}
const asDataUrl = (blob: Blob) =>
  new Promise<string>((done, fail) => {
    const reader = new FileReader();
    reader.onload = () => done(reader.result as string);
    reader.onerror = () => fail(new Error("That file can't be read."));
    reader.readAsDataURL(blob);
  });

/** Fit a picture to its slot: solid ones are cropped to fill it, map stalls are shrunk to sit inside. */
export async function preparePicture(file: Blob, slot: Slot): Promise<Picture> {
  const { width, height, transparent, label } = SLOTS[slot];
  const image = await createImageBitmap(file).catch(() => null);
  if (!image) throw new Error("That file isn't a picture this browser can open. Use PNG, JPEG, WebP or GIF.");

  const moving = slot === 'token' ? null : await animationType(file); // Tokens stay still
  if (moving && file.size > MAX_ANIMATION) throw new Error('That animation is over 8 MB. Use fewer frames or a smaller size.');
  const notes: string[] = moving ? ['Animated.'] : [];
  const [sx, sy] = [width / image.width, height / image.height];
  // A token without a see-through background is cut to a circle, so it has to fill the whole picture
  const tiny = canvas(200, 200);
  if (transparent) tiny.g.drawImage(image, 0, 0, 200, 200);
  const isBox = transparent && clearShare(tiny.g, 200, 200) < 0.02;
  const round = slot === 'token' && isBox;
  const inside = transparent && !round;
  const scale = inside ? Math.min(sx, sy) : Math.max(sx, sy);
  if (Math.abs(sx / sy - 1) > 0.02) notes.push(inside ? `Not ${width} × ${height}, so it has space around it.` : `Edges were cropped to fit ${width} × ${height}.`);
  if (scale > (moving ? 2.5 : 1.25)) notes.push(`Smaller than ${width} × ${height}, so it may look soft.`);

  const [w, h] = [image.width * scale, image.height * scale];
  const { c, g } = canvas(width, height);
  if (!transparent) {
    g.fillStyle = '#1e1915';
    g.fillRect(0, 0, width, height);
  }
  if (round) {
    g.arc(width / 2, height / 2, width / 2 - 1, 0, Math.PI * 2);
    g.clip();
    notes.push('Cut to a circle.');
  }
  g.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
  if (isBox && !round) notes.push(`No see-through background, so "${label}" will show as a box.`);
  image.close();
  // A canvas would keep only the first frame, so the build fits these to size
  if (moving) return { url: await asDataUrl(new Blob([file], { type: moving })), notes };

  // Safari can't write WebP and quietly returns PNG instead
  const webp = c.toDataURL('image/webp', 0.9);
  return { url: webp.startsWith('data:image/webp') ? webp : transparent ? webp : c.toDataURL('image/jpeg', 0.9), notes };
}
