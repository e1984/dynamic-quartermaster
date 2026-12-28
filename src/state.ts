import { applyModifier } from './pricing';
import type { Command, LootEntry, PresetId, ShopState, StockEntry } from './types/quartermaster';

export const NAMESPACE = 'io.github.e1984.quartermaster';
export const SHOP_KEY = `${NAMESPACE}/state`;
export const LOOT_KEY = `${NAMESPACE}/loot`;
export const STALL_KEY = `${NAMESPACE}/stall`;
export const CARD_KEY = `${NAMESPACE}/card`;
export const CHANNEL = { command: `${NAMESPACE}/command`, reply: `${NAMESPACE}/reply`, purchase: `${NAMESPACE}/purchase` };

/** Owlbear allows 16 kB of room metadata across every extension; stay a little under. */
export const ROOM_LIMIT = 16_000;

export const EMPTY_SHOP: ShopState = {
  preset: null,
  name: '',
  isOpen: false,
  ruleset: '2024',
  priceModifier: 0,
  inventory: [],
  look: {},
};

// Compact room format: an ordinary item is just its key; anything customized becomes a tuple.
type PackedStock = string | [key: string, stock: number, priceCp: number | null, pinned: 0 | 1];
type PackedLoot = [id: string, key: string, paidCp: number, by: string, at: number, count: number];

const packStock = (e: StockEntry): PackedStock =>
  e.stock === -1 && e.priceCp === null && !e.pinned ? e.key : [e.key, e.stock, e.priceCp, e.pinned ? 1 : 0];
const unpackStock = (p: PackedStock): StockEntry =>
  typeof p === 'string'
    ? { key: p, stock: -1, priceCp: null, pinned: false }
    : { key: p[0], stock: p[1], priceCp: p[2], pinned: p[3] === 1 };

export const packShop = (s: ShopState) => ({ ...s, inventory: s.inventory.map(packStock) });
export const packLoot = (l: LootEntry[]): PackedLoot[] =>
  l.map((e) => [e.id, e.key, e.paidCp, e.purchasedBy, e.purchasedAt, e.count]);

export function readShop(metadata: Record<string, unknown>): ShopState {
  const raw = metadata[SHOP_KEY] as ReturnType<typeof packShop> | undefined;
  return raw ? { ...EMPTY_SHOP, ...raw, inventory: raw.inventory.map(unpackStock) } : EMPTY_SHOP;
}
export function readLoot(metadata: Record<string, unknown>): LootEntry[] {
  return ((metadata[LOOT_KEY] as PackedLoot[] | undefined) ?? []).map(([id, key, paidCp, purchasedBy, purchasedAt, count]) => ({
    id, key, paidCp, purchasedBy, purchasedAt, count,
  }));
}

export interface RoomData { shop: ShopState; loot: LootEntry[] }
export interface Sender { isGM: boolean; name: string }

/** A problem worth showing to the person who caused it. */
export class ShopError extends Error {}

/**
 * Apply one command. `baseCp` is the SRD price of the item in a "buy" command.
 * The sender's role comes from Owlbear, never from the message itself.
 */
export function applyCommand(room: RoomData, cmd: Command, sender: Sender, id: string, baseCp: number | null, now = Date.now()): RoomData {
  const { shop, loot } = room;
  if (cmd.type !== 'buy' && !sender.isGM) throw new ShopError('Only the GM can do that.');

  switch (cmd.type) {
    case 'stock': {
      const pinned = shop.inventory.filter((e) => e.pinned);
      const kept = new Set(pinned.map((e) => e.key));
      const samePreset = cmd.preset === shop.preset;
      return {
        loot,
        shop: {
          ...shop,
          preset: cmd.preset,
          name: samePreset ? shop.name : cmd.name,
          ruleset: cmd.ruleset,
          // A new merchant sets up in private
          isOpen: samePreset && shop.isOpen,
          inventory: [...pinned, ...cmd.inventory.filter((e) => !kept.has(e.key))],
        },
      };
    }
    case 'shop': {
      if (cmd.patch.isOpen && !shop.preset) throw new ShopError('Set up a stall first.');
      const next = { ...shop, ...cmd.patch };
      next.priceModifier = Math.min(100, Math.max(-50, Math.round(next.priceModifier)));
      next.name = next.name.slice(0, 40);
      return { loot, shop: next };
    }
    case 'item':
      return { loot, shop: { ...shop, inventory: shop.inventory.map((e) => (e.key === cmd.key ? { ...e, ...cmd.patch } : e)) } };
    case 'values': {
      const changes = new Map(cmd.changes.map((c) => [c.key, c]));
      return {
        loot,
        shop: {
          ...shop,
          inventory: shop.inventory.map((e) => {
            const c = changes.get(e.key);
            return c ? { ...e, priceCp: c.priceCp === undefined ? e.priceCp : c.priceCp, stock: c.stock ?? e.stock } : e;
          }),
        },
      };
    }
    case 'look': {
      const { [cmd.slot]: _, ...look } = shop.look;
      return { loot, shop: { ...shop, look: cmd.choice === null ? look : { ...look, [cmd.slot]: cmd.choice } } };
    }
    case 'remove':
      return { loot, shop: { ...shop, inventory: shop.inventory.filter((e) => e.key !== cmd.key) } };
    case 'buy': {
      if (!shop.isOpen && !sender.isGM) throw new ShopError('The shop has just closed.');
      const entry = shop.inventory.find((e) => e.key === cmd.key);
      if (!entry) throw new ShopError('That item is no longer for sale.');
      if (entry.stock === 0) throw new ShopError('Someone just bought the last one.');
      const base = entry.priceCp ?? baseCp;
      if (base === null) throw new ShopError('The GM needs to set a price for that first.');
      const paidCp = applyModifier(base, shop.priceModifier);
      if (paidCp !== cmd.expectedCp) throw new ShopError('The price just changed. Take another look.');
      const same = loot.find((l) => l.key === cmd.key && l.paidCp === paidCp && l.purchasedBy === sender.name);
      return {
        shop: {
          ...shop,
          inventory: shop.inventory.map((e) => (e === entry && e.stock > 0 ? { ...e, stock: e.stock - 1 } : e)),
        },
        loot: same
          ? loot.map((l) => (l === same ? { ...l, count: l.count + 1, purchasedAt: now } : l))
          : [...loot, { id, key: cmd.key, paidCp, purchasedBy: sender.name, purchasedAt: now, count: 1 }],
      };
    }
    case 'loot-remove':
      return { shop, loot: loot.filter((l) => l.id !== cmd.id) };
    case 'loot-clear':
      return { shop, loot: [] };
  }
}

export const isStallShown = (shop: ShopState, preset: PresetId) => shop.isOpen && shop.preset === preset;
