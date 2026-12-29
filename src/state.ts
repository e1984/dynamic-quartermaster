import { isHomebrew, parseKey } from './api/keys';
import { HOMEBREW_LIMIT, homebrewBytes, inUse, mergeHomebrew, packHomebrew, unpackHomebrew } from './homebrew';
import { applyModifier } from './pricing';
import type { Command, Homebrew, LootEntry, PresetId, ShopState, StockEntry } from './types/quartermaster';

export const NAMESPACE = 'io.github.e1984.quartermaster';
export const SHOP_KEY = `${NAMESPACE}/state`;
export const LOOT_KEY = `${NAMESPACE}/loot`;
export const HOMEBREW_KEY = `${NAMESPACE}/homebrew`;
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

// Every browser in the room can write room data, so nothing here is trusted: one bad entry would otherwise blank the shop for everyone.
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const whole = (v: unknown, least: number): v is number => Number.isSafeInteger(v) && (v as number) >= least;
const isKey = (v: unknown): v is string => {
  try {
    return typeof v === 'string' && (isHomebrew(v) || !!parseKey(v));
  } catch {
    return false;
  }
};
const inRange = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) ? Math.min(100, Math.max(-50, Math.round(n))) : 0);

export function readShop(metadata: Record<string, unknown>): ShopState {
  const raw = metadata[SHOP_KEY] as Partial<Record<keyof ShopState, unknown>> | null | undefined;
  if (!raw || typeof raw !== 'object') return EMPTY_SHOP;
  const look = raw.look && typeof raw.look === 'object' ? Object.entries(raw.look).filter((e): e is [string, string] => typeof e[1] === 'string') : [];
  const seen = new Set<string>();
  return {
    preset: typeof raw.preset === 'string' ? (raw.preset as PresetId) : null,
    name: typeof raw.name === 'string' ? raw.name.slice(0, 40) : '',
    isOpen: raw.isOpen === true,
    ruleset: raw.ruleset === '2014' ? '2014' : '2024',
    priceModifier: inRange(raw.priceModifier),
    inventory: list(raw.inventory).flatMap((p) => {
      const e = typeof p === 'string' || Array.isArray(p) ? unpackStock(p as PackedStock) : null;
      if (!e || !isKey(e.key) || seen.has(e.key) || !whole(e.stock, -1) || !(e.priceCp === null || whole(e.priceCp, 0))) return [];
      seen.add(e.key);
      return [e];
    }),
    look: Object.fromEntries(look),
  };
}
export function readLoot(metadata: Record<string, unknown>): LootEntry[] {
  const seen = new Set<string>();
  return list(metadata[LOOT_KEY]).flatMap((p) => {
    const [id, key, paidCp, purchasedBy, purchasedAt, count] = list(p) as PackedLoot;
    const good = typeof id === 'string' && !seen.has(id) && isKey(key) && whole(paidCp, 0) && typeof purchasedBy === 'string' && whole(purchasedAt, 0) && purchasedAt < 8.64e15 && whole(count, 1);
    if (!good) return [];
    seen.add(id);
    return [{ id, key, paidCp, purchasedBy, purchasedAt, count }];
  });
}

export const readHomebrew = (metadata: Record<string, unknown>): Homebrew[] => mergeHomebrew(list(metadata[HOMEBREW_KEY]).flatMap((p) => unpackHomebrew(p) ?? []));

export interface RoomData { shop: ShopState; loot: LootEntry[]; homebrew: Homebrew[] }
export const readRoom = (metadata: Record<string, unknown>): RoomData => ({ shop: readShop(metadata), loot: readLoot(metadata), homebrew: readHomebrew(metadata) });
export const packRoom = ({ shop, loot, homebrew }: RoomData) => ({ [SHOP_KEY]: packShop(shop), [LOOT_KEY]: packLoot(loot), [HOMEBREW_KEY]: homebrew.map(packHomebrew) });
export interface Sender { isGM: boolean; name: string }

/** A problem worth showing to the person who caused it. */
export class ShopError extends Error {}

/**
 * Apply one command. `baseCp` is the listed price of the item in a "buy" command.
 * The sender's role comes from Owlbear, never from the message itself.
 */
export function applyCommand(room: RoomData, cmd: Command, sender: Sender, id: string, baseCp: number | null, now = Date.now()): RoomData {
  const added = cmd.type === 'homebrew' && sender.isGM ? list(cmd.items).flatMap((e) => unpackHomebrew(list(e)[0]) ?? []) : [];
  const { shop, loot } = change(room, cmd, sender, id, baseCp, now);
  const homebrew = inUse(mergeHomebrew(room.homebrew, added), shop.inventory, loot);
  if (added.length && homebrewBytes(homebrew) > HOMEBREW_LIMIT) throw new ShopError("That's more homebrew than the room can hold. Add fewer items, or shorten some descriptions.");
  return { shop, loot, homebrew };
}

function change(room: RoomData, cmd: Command, sender: Sender, id: string, baseCp: number | null, now: number): Omit<RoomData, 'homebrew'> {
  const { shop, loot } = room;
  if (cmd.type !== 'buy' && !sender.isGM) throw new ShopError('Only the GM can do that.');

  switch (cmd.type) {
    case 'stock': {
      const samePreset = cmd.preset === shop.preset;
      const pinned = shop.inventory.filter((e) => e.pinned || (samePreset && isHomebrew(e.key)));
      const kept = new Set(pinned.map((e) => e.key));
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
      next.priceModifier = inRange(next.priceModifier);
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
    case 'homebrew': {
      if (!shop.preset) throw new ShopError('Set up a stall first.');
      const inventory = new Map(shop.inventory.map((e) => [e.key, e]));
      for (const e of list(cmd.items)) {
        const [packed, amount] = list(e), item = unpackHomebrew(packed);
        if (!item) continue;
        const old = inventory.get(item.key);
        inventory.set(item.key, { key: item.key, stock: whole(amount, -1) ? amount : old?.stock ?? -1, priceCp: null, pinned: old?.pinned ?? false });
      }
      return { loot, shop: { ...shop, inventory: [...inventory.values()] } };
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
      if (loot.some((l) => l.id === id)) throw new ShopError('That went through already.');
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
