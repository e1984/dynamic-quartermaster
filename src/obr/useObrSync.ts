import { useEffect } from 'react';
import OBR from '@owlbear-rodeo/sdk';
import { create } from 'zustand';
import { fetchItem } from '../api/dnd5eClient';
import { isHomebrew } from '../api/keys';
import { homebrewItem } from '../homebrew';
import { EMPTY_SHOP, readRoom } from '../state';
import type { Homebrew, LootEntry, ShopState, SrdItem } from '../types/quartermaster';
import { listenForReplies } from './commands';

interface Store {
  ready: boolean;
  isGM: boolean;
  shop: ShopState;
  loot: LootEntry[];
  homebrew: Homebrew[];
  items: Record<string, SrdItem>;
  failed: Record<string, true>;
}
export const useStore = create<Store>(() => ({ ready: false, isGM: false, shop: EMPTY_SHOP, loot: [], homebrew: [], items: {}, failed: {} }));

const requested = new Set<string>();
let arrived: Record<string, SrdItem> = {};
let missing: Record<string, true> = {};
let flush: ReturnType<typeof setTimeout> | undefined;

/** Load item details, adding them to the store in small batches to keep the list smooth. */
export function loadItems(keys: string[]) {
  for (const key of keys) {
    if (requested.has(key) || isHomebrew(key)) continue;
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

/** Homebrew comes with the room itself, so it's ready at once and follows the GM's changes */
const read = (metadata: Record<string, unknown>) => useStore.setState((s) => {
  const room = readRoom(metadata);
  const ours = [...new Set([...room.shop.inventory, ...room.loot].map((e) => e.key).filter(isHomebrew))];
  const library = Object.entries(s.items).filter(([key]) => !isHomebrew(key));
  return { ...room, items: ours.length || library.length < Object.keys(s.items).length ? Object.fromEntries([...library, ...ours.map((key) => [key, homebrewItem(key, room.homebrew)])]) : s.items };
});

export function useObrSync() {
  useEffect(() => {
    let stops: (() => void)[] = [];
    let live = true;
    OBR.onReady(async () => {
      if (!live) return;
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
