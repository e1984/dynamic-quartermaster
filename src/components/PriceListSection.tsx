import { useEffect, useRef, useState } from 'react';
import { fetchItem, fetchNames } from '../api/dnd5eClient';
import { isHomebrew, nameFromKey } from '../api/keys';
import { download } from '../download';
import { makeHomebrew, packHomebrew } from '../homebrew';
import { toRows } from '../lootExport';
import { notifyError, send } from '../obr/commands';
import { useStore } from '../obr/useObrSync';
import { changesFor, closest, loadPriceList, nameId, parsePriceList, savePriceList, type ListedValue, type PriceList } from '../priceList';
import type { PackedHomebrew, SrdItem } from '../types/quartermaster';
import { HomebrewReview, type Unknown } from './HomebrewReview';

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/** More than this can't fit in a room anyway */
const MOST_NEW = 200;
const nameList = (values: { name: string }[]) => values.map((v) => v.name).join(', ');

/** Bring in prices, stock and homebrew from a file on the GM's computer. */
export function PriceListSection() {
  const { shop, items } = useStore();
  const [list, setList] = useState(loadPriceList);
  const [report, setReport] = useState<{ text: string; details: string[] } | null>(null);
  const [unknown, setUnknown] = useState<Unknown[]>([]);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const size = Object.keys(list).length;
  // Another merchant's file has nothing to do with this one
  useEffect(() => setUnknown([]), [shop.preset]);

  /** Keep the prices, and use them for whatever is in this stall. Returns how many that was. */
  async function usePrices(values: PriceList, stocked: Record<string, SrdItem>) {
    if (!Object.keys(values).length) return 0;
    const merged = { ...loadPriceList(), ...values };
    savePriceList(merged);
    setList(merged);
    const changes = changesFor(useStore.getState().shop.inventory, stocked, values);
    if (changes.length) await send({ type: 'values', changes });
    return changes.length;
  }

  /** Names have to be loaded before they can be matched */
  async function loadStall() {
    const byKey: Record<string, SrdItem> = {};
    for (const r of await Promise.allSettled(shop.inventory.filter((e) => !isHomebrew(e.key)).map((e) => fetchItem(e.key)))) {
      if (r.status === 'fulfilled') byKey[r.value.key] = r.value;
    }
    return byKey;
  }

  async function importFile(file: File) {
    setBusy(true);
    setReport(null);
    setUnknown([]);
    try {
      if (file.size > 1_000_000) throw new Error("That file is too big for a price list. It should be a small text or CSV file.");
      const parsed = parsePriceList(await file.text());
      if (!Object.keys(parsed.list).length) {
        setReport({ text: 'No prices found in that file. Download the template to see the layout.', details: parsed.problems });
        return;
      }
      const [stocked, known] = await Promise.all([loadStall(), fetchNames().catch(() => null)]);
      const { shop: now, homebrew } = useStore.getState();
      const here = new Set(Object.values(stocked).map((i) => nameId(i.name)));
      const ours = new Map(homebrew.filter((h) => now.inventory.some((e) => e.key === h.key)).map((h) => [nameId(h.name), h]));
      const library = known && new Set(known.map(nameId));

      const prices: PriceList = {};
      const updates: [PackedHomebrew, number | null][] = [];
      const strangers: ListedValue[] = [], elsewhere: ListedValue[] = [], unused: ListedValue[] = [];
      for (const [id, { details, ...value }] of Object.entries(parsed.list)) {
        const old = ours.get(id);
        if (old) {
          // Blank cells leave things as they are, including a price the GM changed by hand
          const priceCp = value.priceCp ?? now.inventory.find((e) => e.key === old.key)?.priceCp ?? old.priceCp;
          const next = makeHomebrew({ ...old, ...details, priceCp });
          if (next) updates.push([packHomebrew(next), value.stock ?? null]);
        } else if (library && !here.has(id) && !library.has(id)) {
          strangers.push({ ...value, details });
        } else {
          if (value.priceCp !== undefined || value.stock !== undefined) prices[id] = value;
          if (!here.has(id)) elsewhere.push(value);
          if (details) unused.push(value);
        }
      }
      if (updates.length) await send({ type: 'homebrew', items: updates });
      const changed = (await usePrices(prices, stocked)) + updates.length;
      const saved = Object.keys(prices).length;
      setUnknown(strangers.slice(0, MOST_NEW).map((value) => ({ value, meant: closest(value.name, known ?? []) })));
      const summary = saved || updates.length
        ? `${saved ? `Saved prices for ${plural(saved, 'item')}. ` : ''}${changed ? `${changed} updated in this stall.` : 'None are in this stall yet.'}`
        : '';
      setReport({
        text: [summary, !known && "The item library didn't answer, so new items couldn't be checked. Import the file again to add homebrew."].filter(Boolean).join(' '),
        details: [
          ...parsed.problems,
          ...(elsewhere.length ? [`Not in this stall: ${nameList(elsewhere)}`] : []),
          ...(unused.length ? [`Already in the item library, so only the price and stock were used: ${nameList(unused)}`] : []),
          ...(strangers.length > MOST_NEW ? [`Too many new items at once. These were left out: ${nameList(strangers.slice(MOST_NEW))}`] : []),
        ],
      });
    } catch (e) {
      notifyError(e);
    } finally {
      setBusy(false);
    }
  }

  async function finishReview(used: { value: ListedValue; as: string }[], added: number) {
    const prices: PriceList = Object.fromEntries(
      used.filter(({ value }) => value.priceCp !== undefined || value.stock !== undefined)
        .map(({ value, as }) => [nameId(as), { name: as, priceCp: value.priceCp, stock: value.stock }]),
    );
    // The new items are in by now, so a problem here shouldn't bring the questions back
    const changed = await loadStall().then((stocked) => usePrices(prices, stocked)).catch((e) => (notifyError(e), 0));
    const saved = Object.keys(prices).length;
    setUnknown([]);
    setReport({
      text: [added && `Added ${plural(added, 'new item')} to this stall.`, saved && `Saved prices for ${plural(saved, 'item')}, ${changed} in this stall.`].filter(Boolean).join(' '),
      details: [],
    });
  }

  function template() {
    const rows = shop.inventory.map((e) => {
      const item = items[e.key];
      const cp = e.priceCp ?? item?.baseCp;
      const own = isHomebrew(e.key) && item ? [item.category, item.rarity ?? '', item.weight ?? '', item.description.join('\n')] : ['', '', '', ''];
      return [item?.name ?? nameFromKey(e.key), cp == null ? '' : cp / 100, e.stock < 0 ? 'unlimited' : e.stock, ...own];
    });
    download('stall-prices.csv', 'text/csv', toRows([['Name', 'Price (gp)', 'Stock', 'Type', 'Rarity', 'Weight (lb)', 'Description'], ...rows]));
  }

  async function forget() {
    const undo = shop.inventory.flatMap((e) => {
      const hit = !isHomebrew(e.key) && items[e.key] && list[nameId(items[e.key].name)];
      return hit && hit.priceCp !== undefined && hit.priceCp === e.priceCp ? [{ key: e.key, priceCp: null }] : [];
    });
    savePriceList({});
    setList({});
    setReport(null);
    if (undo.length) await send({ type: 'values', changes: undo }).catch(notifyError);
  }

  return (
    <div className="border-t border-cream/10 pt-3">
      <h3 className="text-[13px] font-medium">Your own prices and items</h3>
      <p className="mt-1 text-xs leading-relaxed text-pewter">
        {size
          ? `Prices for ${plural(size, 'item')} saved in this browser. They apply to every stall you stock.`
          : 'Load prices, stock and homebrew items from a CSV or text file. Download the template, edit it in any spreadsheet, then import it.'}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <input
          ref={input} type="file" accept=".csv,.txt,.tsv,text/csv,text/plain" className="hidden" aria-label="Price list file"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = ''; // So the same file can be picked again after an edit
            if (file) void importFile(file);
          }}
        />
        <button className="btn btn-plain" disabled={busy} onClick={() => input.current?.click()}>{busy ? 'Reading…' : 'Import file'}</button>
        <button className="btn btn-plain" onClick={template}>Download template</button>
        {size > 0 && <button className="btn btn-plain" disabled={busy} onClick={() => void forget()}>Forget my prices</button>}
      </div>
      {report && (report.text || report.details.length > 0) && (
        <div role="status" className="mt-2 text-xs leading-relaxed">
          <p>{report.text}</p>
          {report.details.length > 0 && (
            <details className="mt-1 text-pewter">
              <summary className="cursor-pointer">{plural(report.details.length, 'note')}</summary>
              <ul className="mt-1 max-h-32 space-y-1 overflow-y-auto">{report.details.map((d) => <li key={d}>{d}</li>)}</ul>
            </details>
          )}
        </div>
      )}
      {unknown.length > 0 && <HomebrewReview key={unknown.map((u) => u.value.name).join('|')} unknown={unknown} onDone={finishReview} onCancel={() => setUnknown([])} />}
    </div>
  );
}
