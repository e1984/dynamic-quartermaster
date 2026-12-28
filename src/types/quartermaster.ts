export type Ruleset = '2014' | '2024';
/** What a stall sells. Each one is also a built-in merchant. */
export type Stock = 'blacksmith' | 'apothecary' | 'general-store' | 'stables' | 'arcane';
/** A built-in merchant, or an added one such as "m-mossandmoth" */
export type PresetId = string;
export type CoinUnit = 'cp' | 'sp' | 'ep' | 'gp' | 'pp';
export type Source = 'equipment' | 'magic-items';

export interface ShopCost {
  quantity: number;
  unit: CoinUnit;
}

/** An SRD item loaded from the API. Never written to the room: it would not fit in Owlbear's 16 kB. */
export interface SrdItem {
  key: string;
  name: string;
  source: Source;
  ruleset: Ruleset;
  category: string;
  /** null when the SRD gives no price */
  baseCp: number | null;
  weight?: number;
  rarity?: string;
  /** Magic weapon, armor or ammunition */
  isArms: boolean;
  /** One-line preview, e.g. "1d8 slashing • Versatile" */
  summary: string;
  stats: [label: string, value: string][];
  description: string[];
  /** Set on "parent" magic items that only exist to list their variants */
  variantKeys: string[];
}

export interface StockEntry {
  key: string;
  /** -1 for unlimited */
  stock: number;
  /** GM price override in copper */
  priceCp: number | null;
  pinned: boolean;
}

export interface ShopState {
  preset: PresetId | null;
  name: string;
  isOpen: boolean;
  ruleset: Ruleset;
  /** -50 to +100 (percent) */
  priceModifier: number;
  inventory: StockEntry[];
  /** Chosen artwork by slot, e.g. { "portrait:stables": "arcane-b" }. Missing slots use the standard picture. */
  look: Record<string, string>;
}

export interface LootEntry {
  id: string;
  key: string;
  paidCp: number;
  purchasedBy: string;
  purchasedAt: number;
  count: number;
}

/** null puts the SRD price back; undefined leaves the value alone */
export interface ValueChange { key: string; priceCp?: number | null; stock?: number }

export type Command =
  | { type: 'stock'; preset: PresetId; name: string; ruleset: Ruleset; inventory: StockEntry[] }
  | { type: 'shop'; patch: Partial<Pick<ShopState, 'name' | 'isOpen' | 'priceModifier'>> }
  | { type: 'item'; key: string; patch: Partial<Omit<StockEntry, 'key'>> }
  | { type: 'values'; changes: ValueChange[] }
  | { type: 'look'; slot: string; choice: string | null }
  | { type: 'remove'; key: string }
  | { type: 'buy'; key: string; expectedCp: number }
  | { type: 'loot-remove'; id: string }
  | { type: 'loot-clear' };

/** `id` is the pack entry. Any player can send these; the GM's side checks who may do what. */
export type CardCommand =
  | { type: 'card-drop'; id: string; position: { x: number; y: number }; quote?: { text: string; by: string } }
  | { type: 'card-show' | 'card-hide' | 'card-remove'; id: string };
