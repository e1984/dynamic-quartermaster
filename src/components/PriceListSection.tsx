import { useRef, useState } from 'react';
import { fetchItem } from '../api/dnd5eClient';
import { nameFromKey } from '../api/keys';
import { download } from '../download';
import { toRows } from '../lootExport';
import { notifyError, send } from '../obr/commands';
import { useStore } from '../obr/useObrSync';
import { changesFor, loadPriceList, nameId, parsePriceList, savePriceList } from '../priceList';
import type { SrdItem } from '../types/quartermaster';

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/** Bring in prices and stock from a file on the GM's computer. */
export function PriceListSection() {
  const { shop, items } = useStore();
  const [list, setList] = useState(loadPriceList);
  const [report, setReport] = useState<{ text: string; details: string[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const size = Object.keys(list).length;

  async function importFile(file: File) {
    setBusy(true);
    setReport(null);
    try {
      if (file.size > 1_000_000) throw new Error("That file is too big for a price list. It should be a small text or CSV file.");
      const parsed = parsePriceList(await file.text());
      const found = Object.keys(parsed.list).length;
      if (!found) {
        setReport({ text: 'No prices found in that file. Download the template to see the layout.', details: parsed.problems });
        return;
      }
      const merged = { ...list, ...parsed.list };
      savePriceList(merged);
      setList(merged);

      // Names have to be loaded before they can be matched
      const loaded = await Promise.allSettled(shop.inventory.map((e) => fetchItem(e.key)));
      const byKey: Record<string, SrdItem> = {};
      for (const r of loaded) if (r.status === 'fulfilled') byKey[r.value.key] = r.value;
      const changes = changesFor(shop.inventory, byKey, parsed.list);
      if (changes.length) await send({ type: 'values', changes });
      const here = new Set(Object.values(byKey).map((i) => nameId(i.name)));
      const elsewhere = Object.entries(parsed.list).filter(([id]) => !here.has(id)).map(([, v]) => v.name);
      setReport({
        text: `Saved ${plural(found, 'item')}. ${changes.length ? `${changes.length} updated in this stall.` : 'None are in this stall yet.'}`,
        details: [...parsed.problems, ...(elsewhere.length ? [`Not in this stall: ${elsewhere.join(', ')}`] : [])],
      });
    } catch (e) {
      notifyError(e);
    } finally {
      setBusy(false);
    }
  }

  function template() {
    const rows = shop.inventory.map((e) => {
      const cp = e.priceCp ?? items[e.key]?.baseCp;
      return [items[e.key]?.name ?? nameFromKey(e.key), cp == null ? '' : cp / 100, e.stock < 0 ? 'unlimited' : e.stock];
    });
    download('stall-prices.csv', 'text/csv', toRows([['Name', 'Price (gp)', 'Stock'], ...rows]));
  }

  async function forget() {
    const undo = shop.inventory.flatMap((e) => {
      const hit = items[e.key] && list[nameId(items[e.key].name)];
      return hit?.priceCp !== undefined && hit.priceCp === e.priceCp ? [{ key: e.key, priceCp: null }] : [];
    });
    savePriceList({});
    setList({});
    setReport(null);
    if (undo.length) await send({ type: 'values', changes: undo }).catch(notifyError);
  }

  return (
    <div className="border-t border-cream/10 pt-3">
      <h3 className="text-[13px] font-medium">Your own prices</h3>
      <p className="mt-1 text-xs leading-relaxed text-pewter">
        {size
          ? `${plural(size, 'item')} saved in this browser. They apply to every stall you stock.`
          : 'Load prices and stock from a CSV or text file. Download the template, edit it in any spreadsheet, then import it.'}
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
      {report && (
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
    </div>
  );
}
