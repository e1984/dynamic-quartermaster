import { useEffect } from 'react';
import OBR from '@owlbear-rodeo/sdk';
import { create } from 'zustand';
import { fetchItem } from '../api/dnd5eClient';
import { EMPTY_SHOP, readLoot, readShop } from '../state';
import type { LootEntry, ShopState, SrdItem } from '../types/quartermaster';
import { listenForReplies } from './commands';

interface Store {
  ready: boolean;
  isGM: boolean;
  shop: ShopState;
  loot: LootEntry[];
  items: Record<string, SrdItem>;
  failed: Record<string, true>;
}
export const useStore = create<Store>(() => ({ ready: false, isGM: false, shop: EMPTY_SHOP, loot: [], items: {}, failed: {} }));

const requested = new Set<string>();
let arrived: Record<string, SrdItem> = {};
let missing: Record<string, true> = {};
let flush: ReturnType<typeof setTimeout> | undefined;

/** Load item details, adding them to the store in small batches to keep the list smooth. */
export function loadItems(keys: string[]) {
  for (const key of keys) {
    if (requested.has(key)) continue;
    requested.add(key);
    fetchItem(key)
      .then((item) => { arrived[key] = item; }, () => { missing[key] = true; })
      .finally(() => {
        flush ??= setTimeout(() => {
          const [a, m] = [arrived, missing];
          [arrived, missing, flush] = [{}, {}, undefined];
          useStore.setState((s) => ({ items: { ...s.items, ...a }, failed: { ...s.failed, ...m } }));
        }, 120);
      });
  }
}

export function retryFailed() {
  const keys = Object.keys(useStore.getState().failed);
  keys.forEach((k) => requested.delete(k));
  useStore.setState({ failed: {} });
  loadItems(keys);
}

export function useObrSync() {
  useEffect(() => {
    let stops: (() => void)[] = [];
    let live = true;
    OBR.onReady(async () => {
      if (!live) return;
      const read = (m: Record<string, unknown>) => useStore.setState({ shop: readShop(m), loot: readLoot(m) });
      stops = [
        listenForReplies(),
        OBR.room.onMetadataChange(read),
        OBR.player.onChange((p) => useStore.setState({ isGM: p.role === 'GM' })),
      ];
      const [metadata, role] = await Promise.all([OBR.room.getMetadata(), OBR.player.getRole()]);
      read(metadata);
      useStore.setState({ isGM: role === 'GM', ready: true });
    });
    return () => {
      live = false;
      stops.forEach((stop) => stop());
    };
  }, []);
}
