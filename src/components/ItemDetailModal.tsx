import { useEffect, useRef, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { nameFromKey } from '../api/keys';
import { notifyError, send } from '../obr/commands';
import { useStore } from '../obr/useObrSync';
import { applyModifier } from '../pricing';
import type { SrdItem, StockEntry } from '../types/quartermaster';
import { BuyButton, Price } from './Purchase';

export function ItemDetailModal({ itemKey, onClose }: { itemKey: string; onClose: () => void }) {
  const { shop, items, isGM, failed } = useStore();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);

  const item: SrdItem | undefined = items[itemKey];
  const entry = shop.isOpen || isGM ? shop.inventory.find((e) => e.key === itemKey) : undefined;
  const base = entry?.priceCp ?? item?.baseCp ?? null;
  const cp = base === null ? null : applyModifier(base, shop.priceModifier);
  const name = item?.name ?? nameFromKey(itemKey);

  return (
    <dialog
      ref={ref}
      aria-labelledby="item-name"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
      className="m-auto max-h-[calc(100%-24px)] w-[calc(100%-24px)] max-w-lg flex-col overflow-hidden rounded-xl border border-brass/30 bg-espresso text-cream backdrop:bg-black/65 open:flex"
    >
      <div className="flex items-start gap-2 border-b border-cream/10 p-4 pb-3">
        <div className="min-w-0 flex-1">
          <h2 id="item-name" className="font-display text-lg font-semibold leading-tight">{name}</h2>
          {item && <p className="mt-1 text-xs text-pewter">{item.category}{item.ruleset && ` · ${item.ruleset} rules`}{item.weight ? ` · ${item.weight} lb` : ''}</p>}
        </div>
        <button className="btn-icon" aria-label="Close" onClick={() => ref.current?.close()}><X size={18} /></button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {!item && <p className="text-pewter">{failed[itemKey] ? "These details didn't load. Close this and choose Try again." : 'Fetching details…'}</p>}
        {item && item.stats.length > 0 && (
          <dl className="mb-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[13px]">
            {item.stats.map(([label, value]) => (
              <div key={label} className="contents"><dt className="text-pewter">{label}</dt><dd>{value}</dd></div>
            ))}
          </dl>
        )}
        {item && <Description lines={item.description} />}
        {isGM && entry && <GmItemControls entry={entry} item={item} />}
      </div>
      {entry && (
        <div className="flex items-center justify-between gap-3 border-t border-cream/10 bg-walnut px-4 py-3">
          <span>
            <Price cp={cp} modifier={shop.priceModifier} loading={!item} />
            {entry.stock >= 0 && <span className="ml-3 text-xs text-pewter">{entry.stock === 0 ? 'Out of stock' : `${entry.stock} left`}</span>}
          </span>
          <BuyButton itemKey={itemKey} name={name} cp={cp} stock={entry.stock} />
        </div>
      )}
    </dialog>
  );
}

function GmItemControls({ entry, item }: { entry: StockEntry; item?: SrdItem }) {
  const patch = (p: Partial<StockEntry>) => send({ type: 'item', key: entry.key, patch: p }).catch(notifyError);
  const listed = entry.priceCp ?? item?.baseCp ?? null;
  const asText = listed === null ? '' : String(listed / 100);
  const [price, setPrice] = useState(asText);
  useEffect(() => setPrice(asText), [asText]);

  function savePrice() {
    const cp = Math.round(Number(price) * 100);
    if (price === asText) return;
    if (price.trim() === '') void patch({ priceCp: null });
    else if (Number.isFinite(cp) && cp > 0) void patch({ priceCp: cp === item?.baseCp ? null : cp });
    else setPrice(asText);
  }

  return (
    <fieldset className="mt-5 space-y-3 rounded-lg border border-cream/15 p-3">
      <legend className="px-1 text-xs text-pewter">Only you can see this</legend>
      <div className="flex items-center justify-between">
        <span className="text-[13px]">Stock</span>
        <div className="flex items-center gap-1">
          <button className="btn-icon" aria-label="Less stock" disabled={entry.stock <= 0} onClick={() => patch({ stock: entry.stock - 1 })}><Minus size={16} /></button>
          <span className="w-20 text-center font-mono text-[13px]">{entry.stock < 0 ? 'Unlimited' : entry.stock}</span>
          <button className="btn-icon" aria-label="More stock" onClick={() => patch({ stock: Math.max(entry.stock, 0) + 1 })}><Plus size={16} /></button>
          {entry.stock >= 0 && <button className="btn btn-plain !py-1" onClick={() => patch({ stock: -1 })}>Unlimited</button>}
        </div>
      </div>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor="base-price" className="text-[13px]">Price before haggling</label>
        <span className="flex items-center gap-1.5">
          <input
            id="base-price" inputMode="decimal" className="field w-24 text-right font-mono" value={price} placeholder="None"
            onChange={(e) => setPrice(e.target.value)} onBlur={savePrice} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          />
          gp
        </span>
      </div>
      {entry.priceCp !== null && item?.baseCp != null && (
        <button className="btn btn-plain w-full" onClick={() => patch({ priceCp: null })}>Use the listed price</button>
      )}
    </fieldset>
  );
}

const cells = (row: string) => row.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
const clean = (s: string) => s.replace(/\*{2,3}|^#+\s*/g, '');

/** SRD text is plain paragraphs plus the occasional Markdown table. */
function Description({ lines }: { lines: string[] }) {
  const blocks: (string | string[][])[] = [];
  for (const line of lines) {
    if (!line.startsWith('|')) blocks.push(clean(line));
    else if (!/^[|\s:-]+$/.test(line)) {
      const last = blocks[blocks.length - 1];
      if (Array.isArray(last)) last.push(cells(clean(line)));
      else blocks.push([cells(clean(line))]);
    }
  }
  return (
    <div className="space-y-2.5 text-[13px] leading-relaxed">
      {blocks.map((b, i) =>
        typeof b === 'string' ? (
          <p key={i}>{b}</p>
        ) : (
          <div key={i} className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead><tr>{b[0].map((c, j) => <th key={j} className="border-b border-cream/20 py-1 pr-3 font-medium">{c}</th>)}</tr></thead>
              <tbody>{b.slice(1).map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k} className="border-b border-cream/10 py-1 pr-3">{c}</td>)}</tr>)}</tbody>
            </table>
          </div>
        ),
      )}
    </div>
  );
}
