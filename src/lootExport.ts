import { nameFromKey } from './api/keys';
import type { LootEntry, SrdItem } from './types/quartermaster';

export const toRecords = (loot: LootEntry[], items: Record<string, SrdItem>) =>
  loot.map((e) => ({
    item: items[e.key]?.name ?? nameFromKey(e.key),
    quantity: e.count,
    priceEachGp: e.paidCp / 100,
    weightEachLb: items[e.key]?.weight ?? null,
    purchasedBy: e.purchasedBy,
    purchasedAt: new Date(e.purchasedAt).toISOString(),
  }));

/** Player names are free text, so neutralize anything a spreadsheet would run as a formula. */
function cell(value: string | number | null): string {
  if (typeof value !== 'string') return value === null ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

export const toRows = (rows: (string | number | null)[][]) => rows.map((row) => row.map(cell).join(',')).join('\r\n');

export function toCsv(records: ReturnType<typeof toRecords>): string {
  const header = ['Item', 'Quantity', 'Price each (gp)', 'Weight each (lb)', 'Purchased by', 'Purchased at'];
  return toRows([header, ...records.map((r) => Object.values(r))]);
}
