import OBR from '@owlbear-rodeo/sdk';
import { useEffect, useState } from 'react';
import { tokenName } from '../art';
import { presetLabel } from '../api/presets';
import { NAMESPACE } from '../state';
import type { PresetId, ShopState } from '../types/quartermaster';
import { notifyError } from './commands';

/** Tells the sheet over the room that a drag is one of ours */
export const DRAG_TYPE = 'application/x-quartermaster-token';
export const PLACE_ID = `${NAMESPACE}/place`;

/**
 * Covers the room with a see-through sheet (src/place.ts) that takes the drop, because a panel can't see what happens outside itself.
 * With no drag to follow, the sheet lets the person click a spot instead.
 */
export function openPlacing(shop: ShopState, preset: PresetId, drag?: { clientX: number; clientY: number; screenX: number; screenY: number }) {
  const token = tokenName(shop, preset);
  if (!token) return;
  const query = new URLSearchParams({ token, name: shop.name || presetLabel(preset) });
  // Where the panel is, seen from the pointer. Dropping back on it cancels.
  if (drag) query.set('panel', [drag.screenX - drag.clientX, drag.screenY - drag.clientY, innerWidth, innerHeight].map(Math.round).join());
  void OBR.modal.open({ id: PLACE_ID, url: `${import.meta.env.BASE_URL}place.html?${query}`, fullScreen: true, hidePaper: true, hideBackdrop: true }).catch(notifyError);
}

/** GMs always may add tokens; players only if the room's permissions say so */
export function useMayPlace(isGM: boolean) {
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    if (isGM) return;
    let live = true;
    const read = () => void OBR.player.hasPermission('CHARACTER_CREATE').then((yes) => live && setAllowed(yes), () => {});
    read();
    const stop = OBR.room.onPermissionsChange(read);
    return () => { live = false; stop(); };
  }, [isGM]);
  return isGM || allowed;
}
