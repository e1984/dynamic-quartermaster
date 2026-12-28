import OBR, { buildImage, buildLabel, isImage } from '@owlbear-rodeo/sdk';
import { chosenName, chosenUrl, movingUrl, STALL_DPI, stallSize } from '../art';
import { isStallShown, STALL_KEY } from '../state';
import type { PresetId, ShopState } from '../types/quartermaster';

export async function viewCenter() {
  const [width, height] = await Promise.all([OBR.viewport.getWidth(), OBR.viewport.getHeight()]);
  return OBR.viewport.inverseTransformPoint({ x: width / 2, y: height / 2 });
}

function stallPicture(shop: ShopState, preset: PresetId) {
  const url = chosenUrl(shop, 'map', preset);
  if (!url) return null;
  const size = stallSize(chosenName(shop, 'map', preset)!);
  const moving = movingUrl(shop, 'map', preset);
  if (moving) {
    // Moving stalls are half the size in pixels, so half the pixels per square
    const [width, height] = [size.width / 2, size.height / 2];
    return { image: { width, height, url: moving, mime: 'image/gif' }, grid: { dpi: STALL_DPI / 2, offset: { x: width / 2, y: height / 2 } } };
  }
  return {
    image: { ...size, url, mime: 'image/webp' },
    grid: { dpi: STALL_DPI, offset: { x: size.width / 2, y: size.height / 2 } },
  };
}

/** Put the merchant's stall in the middle of the GM's view. Hidden from players until the shop opens. */
export async function placeStall(shop: ShopState & { preset: PresetId }) {
  if (!(await OBR.scene.isReady())) throw new Error('Open a scene first, then place the stall.');
  const picture = stallPicture(shop, shop.preset);
  const builder = picture
    ? buildImage(picture.image, picture.grid)
    : buildLabel().plainText(shop.name).backgroundColor('#2B231D').backgroundOpacity(0.92).fillColor('#D4A24C');
  await OBR.scene.items.addItems([
    builder
      .name(shop.name)
      .description(`${shop.name}, a merchant's stall`)
      .layer('PROP')
      .position(await viewCenter())
      .visible(isStallShown(shop, shop.preset))
      .metadata({ [STALL_KEY]: shop.preset })
      .build(),
  ]);
}

/** Show the open shop's stall, hide the others, and keep each one's picture up to date. */
export async function syncStalls(shop: ShopState) {
  if (!(await OBR.scene.isReady())) return;
  await OBR.scene.items.updateItems(
    (item) => STALL_KEY in item.metadata,
    (items) => {
      for (const item of items) {
        const preset = item.metadata[STALL_KEY] as PresetId;
        item.visible = isStallShown(shop, preset);
        const picture = stallPicture(shop, preset);
        if (picture && isImage(item) && item.image.url !== picture.image.url) Object.assign(item, picture);
      }
    },
  );
}
