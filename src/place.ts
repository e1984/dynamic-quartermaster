import OBR, { buildImage } from '@owlbear-rodeo/sdk';
import { NAMESPACE } from './state';

const PLACE_ID = `${NAMESPACE}/place`;
const SIZE = 400;
const query = new URLSearchParams(location.search);
const token = query.get('token') ?? '';
const name = (query.get('name') ?? '').slice(0, 40);
const panel = query.get('panel')?.split(',').map(Number);
// Only the shop's own pictures
const url = new URL(`${import.meta.env.BASE_URL}assets/token/${token}.webp`, location.href).href;
const usable = /^(portrait|token)-[a-z0-9-]{1,60}$/.test(token);

const ghost = document.querySelector<HTMLImageElement>('#ghost')!;
const hint = document.querySelector<HTMLElement>('#hint')!;
let dragged = false;
let clicking = false;
let done = false;

const close = () => { done = true; return OBR.modal.close(PLACE_ID); };
const cancel = () => { if (!done) void close(); };
const overPanel = (e: MouseEvent) => {
  if (!panel) return false;
  const [x, y] = [e.screenX - panel[0], e.screenY - panel[1]];
  return x >= 0 && y >= 0 && x < panel[2] && y < panel[3];
};

async function place(e: MouseEvent) {
  if (done) return;
  done = true;
  try {
    const at = await OBR.viewport.inverseTransformPoint({ x: e.clientX, y: e.clientY });
    // The middle of a square, so it fills exactly one
    const position = await OBR.scene.grid.snapPosition(at, 1, false, true);
    await OBR.scene.items.addItems([
      buildImage({ width: SIZE, height: SIZE, url, mime: 'image/webp' }, { dpi: SIZE, offset: { x: SIZE / 2, y: SIZE / 2 } })
        .name(name)
        .description(`${name}, a merchant`)
        .textItemType('LABEL')
        .plainText(name)
        .layer('CHARACTER')
        .position(position)
        .build(),
    ]);
  } catch (err) {
    await OBR.notification.show(err instanceof Error ? err.message : 'The token could not be placed.', 'ERROR').catch(() => {});
  }
  await close();
}

/** Let the person click a spot: from the button, or if they let go before this sheet was up */
async function startClicking() {
  clicking = true;
  hint.querySelector('span')!.textContent = `Click where ${name} should stand`;
  hint.hidden = false;
  ghost.src = url;
  window.focus();
  const [dpi, scale] = await Promise.all([OBR.scene.grid.getDpi(), OBR.viewport.getScale()]);
  ghost.width = ghost.height = Math.max(24, dpi * scale);
}

OBR.onReady(async () => {
  if (!usable) return cancel();
  hint.querySelector('button')!.addEventListener('click', cancel);
  addEventListener('keydown', (e) => e.key === 'Escape' && cancel());
  const over = (e: DragEvent) => {
    dragged = true;
    e.preventDefault();
    e.dataTransfer!.dropEffect = overPanel(e) ? 'none' : 'copy';
  };
  addEventListener('dragenter', over);
  addEventListener('dragover', over);
  addEventListener('drop', (e) => {
    e.preventDefault();
    if (overPanel(e)) cancel();
    else void place(e);
  });
  // The pointer stays silent during a drag, so hearing from it means the drag is over
  const moved = (e: PointerEvent) => {
    if (dragged) return cancel();
    if (!clicking) void startClicking();
    ghost.hidden = false;
    ghost.style.left = `${e.clientX}px`;
    ghost.style.top = `${e.clientY}px`;
  };
  addEventListener('pointermove', moved);
  addEventListener('pointerdown', moved);
  addEventListener('click', (e) => { if (clicking && !hint.contains(e.target as Node)) void place(e); });

  if (!panel) void startClicking();
  if (!(await OBR.scene.isReady())) {
    await OBR.notification.show('Open a scene first, then place the merchant.', 'ERROR');
    cancel();
  }
});
