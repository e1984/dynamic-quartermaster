import { TO_CP } from './pricing';
import type { SrdItem, StockEntry, ValueChange } from './types/quartermaster';

/** Values for one item from the GM's own file. */
export interface ListedValue { name: string; priceCp?: number; stock?: number }
export type PriceList = Record<string, ListedValue>;
export interface ParsedList { list: PriceList; problems: string[] }

/** "Horse, Riding", "horse riding" and "Horse (riding)" are the same item. */
export const nameId = (name: string) => name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9+]/g, '');

/** Split one line of CSV, honoring "quoted, cells". */
function splitRow(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted) {
      if (c === '"' && line[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && cell.trim() === '') { quoted = true; cell = ''; }
    else if (c === delimiter) { cells.push(cell.trim()); cell = ''; }
    else cell += c;
  }
  cells.push(cell.trim());
  return cells;
}

type Unit = keyof typeof TO_CP;
const PRICE = /^(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?\s*(cp|sp|ep|gp|pp)?$/i;

/** "Longsword: 1,500 gp", "Longsword 1,500 gp" or "Club 2", where the comma belongs to the number. */
const TEXT_LINE = /^(.*[^\s,:=\d-])(?:\s*[:=]\s*|\s+[-–—]\s*|\s+)((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?\s*(?:cp|sp|ep|gp|pp)?)$/i;

function parsePrice(text: string, unit: Unit): number | null {
  const m = PRICE.exec(text.trim());
  if (!m) return null;
  const cp = Math.round(Number(m[1].replaceAll(',', '') + (m[2] ?? '')) * TO_CP[(m[3]?.toLowerCase() as Unit) ?? unit]);
  return cp > 0 ? cp : null;
}

function parseStock(text: string): number | null {
  if (/^(unlimited|infinite|∞|-1)$/i.test(text)) return -1;
  return /^\d{1,6}$/.test(text) ? Number(text) : null;
}

/**
 * Reads CSV, tab- or semicolon-separated files, and plain text lines such as "Longsword: 20 gp".
 * With a header row the columns can be in any order; without one they are name, price, stock.
 * Prices without a coin are gold. Blank cells leave that value alone.
 */
export function parsePriceList(text: string): ParsedList {
  const rows = text.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/);
  const first = rows.find((r) => r.trim()) ?? '';
  const delimiter = ['\t', ';'].find((d) => first.includes(d)) ?? ',';

  const header = splitRow(first, delimiter).map((h) => h.toLowerCase());
  const column = (re: RegExp) => header.findIndex((h) => re.test(h));
  const priceCol = column(/price|cost|value/);
  const nameCol = column(/^(item|name|item name)$/);
  const hasHeader = nameCol >= 0;
  const stockCol = hasHeader ? column(/stock|quantity|qty/) : 2;
  const unit = (hasHeader && priceCol >= 0 && (/(?:^|[^a-z])(cp|sp|ep|gp|pp)(?:$|[^a-z])/.exec(header[priceCol])?.[1] as Unit)) || 'gp';

  const list: PriceList = {};
  const problems: string[] = [];
  let headerSeen = !hasHeader;
  rows.forEach((line, i) => {
    if (!line.trim() || line.startsWith('#')) return;
    if (!headerSeen) { headerSeen = true; return; }
    const bad = (why: string) => problems.push(`Line ${i + 1}: ${why}`);

    let cells = splitRow(line, delimiter);
    while (cells.length > 1 && !cells[cells.length - 1]) cells.pop(); // Spreadsheets pad short rows
    if (!hasHeader) {
      const m = TEXT_LINE.exec(line.trim());
      if (m) cells = [m[1], m[2]];
    }
    const get = (c: number) => (c >= 0 ? cells[c] ?? '' : '');
    const name = get(hasHeader ? nameCol : 0);
    // A price like 1,500 without quotes would otherwise be read as 1
    const width = hasHeader ? header.length : 3;
    if (cells.length > width || (!hasHeader && /^\d{3}\s*[a-z]/i.test(get(2)))) {
      return bad(`"${name}" has too many commas. Put quotes around names or prices that contain one.`);
    }
    if (!name) return bad('no item name');
    const priceText = get(hasHeader ? priceCol : 1);
    const stockText = get(stockCol);
    const priceCp = priceText ? parsePrice(priceText, unit) : undefined;
    const stock = stockText ? parseStock(stockText) : undefined;
    if (priceCp === null) return bad(`can't read the price "${priceText}" for ${name}`);
    if (stock === null) return bad(`can't read the stock "${stockText}" for ${name}`);
    if (priceCp !== undefined || stock !== undefined) list[nameId(name)] = { name, priceCp, stock };
  });
  return { list, problems };
}

/** What the list changes in a stall. A price equal to the SRD's needs no override. */
export function changesFor(inventory: StockEntry[], items: Record<string, SrdItem>, list: PriceList): ValueChange[] {
  return inventory.flatMap(({ key }) => {
    const item = items[key];
    const hit = item && list[nameId(item.name)];
    if (!hit) return [];
    return [{ key, priceCp: hit.priceCp === item.baseCp ? null : hit.priceCp, stock: hit.stock }];
  });
}

const STORAGE = 'quartermaster:price-list';
let memory: PriceList = {};
/** The list stays in the GM's own browser, so it can cover every item without filling the room. */
export function loadPriceList(): PriceList {
  try {
    return JSON.parse(localStorage.getItem(STORAGE) ?? 'null') ?? memory;
  } catch {
    return memory;
  }
}
export function savePriceList(list: PriceList) {
  memory = list;
  try {
    localStorage.setItem(STORAGE, JSON.stringify(list));
  } catch {
    // Blocked or full: it lasts until the window closes
  }
}
