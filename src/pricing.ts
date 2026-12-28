import type { ShopCost } from './types/quartermaster';

export const TO_CP = { cp: 1, sp: 10, ep: 50, gp: 100, pp: 1000 } as const;

/** Default prices by rarity, because the SRD data has none. */
const RARITY_GP: [RegExp, number][] = [
  [/^common/i, 100],
  [/^uncommon/i, 400],
  [/^rare/i, 4_000],
  [/^very rare/i, 40_000],
  [/^legendary/i, 200_000],
];

export const costToCp = (cost: ShopCost) => cost.quantity * TO_CP[cost.unit];

export function rarityToCp(rarity: string, consumable: boolean): number | null {
  const gp = RARITY_GP.find(([re]) => re.test(rarity))?.[1];
  return gp === undefined ? null : gp * 100 * (consumable ? 0.5 : 1);
}

export const applyModifier = (baseCp: number, percent: number) => Math.max(1, Math.round((baseCp * (100 + percent)) / 100));

/** Whole gp or sp when it divides cleanly ("15 sp", never "1.5 gp"); otherwise split into coins. */
export function formatCp(cp: number): string {
  const n = (v: number) => v.toLocaleString('en-US');
  if (cp % 100 === 0) return `${n(cp / 100)} gp`;
  if (cp % 10 === 0) return `${n(cp / 10)} sp`;
  if (cp < 100) return `${cp} cp`;
  const sp = Math.floor((cp % 100) / 10);
  return [`${n(Math.floor(cp / 100))} gp`, sp ? `${sp} sp` : '', `${cp % 10} cp`].filter(Boolean).join(' ');
}
