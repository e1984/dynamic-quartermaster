import { TO_CP } from './pricing';
import type { SrdItem, StockEntry, ValueChange } from './types/quartermaster';

/** Values for one item from the GM's own file. */
export interface ListedValue { name: string; priceCp?: number; stock?: number; details?: ListedDetails }
/** Only homebrew uses these. Items from the library have their own. */
export interface ListedDetails { category?: string; rarity?: string; weight?: number; description?: string }
export type PriceList = Record<string, ListedValue>;
export interface ParsedList { list: PriceList; problems: string[] }

/** "Horse, Riding", "horse riding" and "Horse (riding)" are the same item. */
export const nameId = (name: string) => name.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}+]/gu, '');

/** Split one line of CSV, honoring "quoted, cells". */
function splitRow(line: string, delimiter: string): string[] {
  return readRow(line, delimiter).cells;
}
function readRow(line: string, delimiter: string): { cells: string[]; open: boolean } {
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
  return { cells, open: quoted };
}

/** A quoted description can run over several lines. A quote that never closes counts for its own line only. */
function joinQuoted(lines: string[], delimiter: string): { line: string; at: number }[] {
  const rows: { line: string; at: number }[] = [];
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i], end = i;
    while (readRow(line, delimiter).open && end + 1 < lines.length && end - i < 40) line += `\n${lines[++end]}`;
    const whole = end > i && !readRow(line, delimiter).open;
    rows.push({ line: whole ? line : lines[i], at: i + 1 });
    if (whole) i = end;
  }
  return rows;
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
  const typeCol = hasHeader ? column(/^(item )?(type|category|kind)$/) : -1;
  const rarityCol = hasHeader ? column(/^rarity/) : -1;
  const weightCol = hasHeader ? column(/^(weight|lbs?\b)/) : -1;
  const textCol = hasHeader ? column(/^(desc|details|effect|notes?$|text$)/) : -1;
  const unit = (hasHeader && priceCol >= 0 && (/(?:^|[^a-z])(cp|sp|ep|gp|pp)(?:$|[^a-z])/.exec(header[priceCol])?.[1] as Unit)) || 'gp';

  const list: PriceList = {};
  const problems: string[] = [];
  let headerSeen = !hasHeader;
  const all = hasHeader ? joinQuoted(rows, delimiter) : rows.map((line, i) => ({ line, at: i + 1 }));
  all.forEach(({ line, at }) => {
    if (!line.trim() || line.startsWith('#')) return;
    if (!headerSeen) { headerSeen = true; return; }
    const bad = (why: string) => problems.push(`Line ${at}: ${why}`);

    let cells = splitRow(line, delimiter);
    while (cells.length > 1 && !cells[cells.length - 1]) cells.pop(); // Spreadsheets pad short rows
    if (!hasHeader) {
      const m = TEXT_LINE.exec(line.trim());
      if (m) cells = [m[1], m[2]];
    }
    const get = (c: number) => (c >= 0 ? cells[c] ?? '' : '').replace(/^'(?=[=+\-@])/, ''); // Our own template guards these with '
    const name = get(hasHeader ? nameCol : 0);
    // A price like 1,500 without quotes would otherwise be read as 1
    const width = hasHeader ? header.length : 3;
    if (cells.length > width || (!hasHeader && /^\d{3}\s*[a-z]/i.test(get(2)))) {
      return bad(`"${name}" has too many commas. Put quotes around anything that contains one.`);
    }
    if (!name) return bad('no item name');
    const priceText = get(hasHeader ? priceCol : 1);
    const stockText = get(stockCol);
    const priceCp = priceText ? parsePrice(priceText, unit) : undefined;
    const stock = stockText ? parseStock(stockText) : undefined;
    if (priceCp === null) return bad(`can't read the price "${priceText}" for ${name}`);
    if (stock === null) return bad(`can't read the stock "${stockText}" for ${name}`);
    const weightText = get(weightCol);
    const weight = /^(\d+(?:\.\d+)?|\.\d+)\s*(lbs?\.?|pounds?)?$/i.exec(weightText)?.[1];
    if (weightText && !weight && !/^[-–—]$/.test(weightText)) bad(`can't read the weight "${weightText}" for ${name}, so it was left out`);
    const details: ListedDetails = {
      ...(get(typeCol) && { category: get(typeCol) }), ...(get(rarityCol) && { rarity: get(rarityCol) }),
      ...(Number(weight) > 0 && { weight: Number(weight) }), ...(get(textCol) && { description: get(textCol) }),
    };
    const described = Object.keys(details).length > 0;
    const id = nameId(name);
    if (!id) return bad(`"${name}" has no letters or numbers in its name`);
    if (priceCp !== undefined || stock !== undefined || described) list[id] = { name, priceCp, stock, ...(described && { details }) };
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

const wordsOf = (name: string) => name.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').split(/[^\p{L}\p{N}+]+/u).filter((w) => w && !/^(of|the|a|an|and)$/.test(w)).sort();
/** How alike two names are, from 0 to 1, by the letters that would have to change. Two swapped letters count once. */
function alike(a: string, b: string): number {
  let before: number[] = [], row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], before[j - 2] + 1);
    }
    [before, row] = [row, next];
  }
  return 1 - row[b.length] / Math.max(a.length, b.length, 1);
}
/** Finds the known item a name was probably meant to be: a typo, or the same words in another order. */
export function closest(name: string, known: string[]): string | null {
  const mine = wordsOf(name).join(' ');
  const numbers = (s: string) => s.match(/\d+/g)?.join() ?? '';
  let best: string | null = null, score = 0.8;
  for (const k of known) {
    const theirs = wordsOf(k).join(' ');
    // "+1" and "+2" are one letter apart but never the same item
    if (Math.abs(mine.length - theirs.length) > 4 || numbers(mine) !== numbers(theirs)) continue;
    const s = Math.max(alike(mine, theirs), alike(nameId(name), nameId(k)));
    if (s >= score && (best === null || s > score)) [best, score] = [k, s];
  }
  return best;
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
