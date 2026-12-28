import { useMemo, useState } from 'react';
import { Pin, X } from 'lucide-react';
import { nameFromKey } from '../api/keys';
import { notifyError, send } from '../obr/commands';
import { retryFailed, useStore } from '../obr/useObrSync';
import { applyModifier } from '../pricing';
import type { SrdItem, StockEntry } from '../types/quartermaster';
import { BuyButton, Price } from './Purchase';

export function InventoryList({ onOpen }: { onOpen: (key: string) => void }) {
  const { shop, items, failed, isGM } = useStore();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');

  const rows = useMemo(
    () =>
      shop.inventory
        .map((entry) => ({ entry, item: items[entry.key], name: items[entry.key]?.name ?? nameFromKey(entry.key) }))
        .sort((a, b) => Number(b.entry.pinned) - Number(a.entry.pinned) || a.name.localeCompare(b.name)),
    [shop.inventory, items],
  );
  const categories = [...new Set(rows.flatMap((r) => r.item?.category ?? []))].sort();
  const active = categories.includes(category) ? category : '';
  const needle = search.trim().toLowerCase();
  const visible = rows.filter(
    ({ item, name }) => (!active || item?.category === active) && `${name} ${item?.summary ?? ''}`.toLowerCase().includes(needle),
  );
  const loaded = rows.filter((r) => r.item).length;
  const failures = rows.filter((r) => failed[r.entry.key]).length;

  return (
    <section aria-label="For sale">
      <div className="sticky top-[42px] z-10 -mx-3 flex gap-2 bg-espresso px-3 pb-2 pt-1">
        <input type="search" aria-label="Search the stall" placeholder="Search the stall" className="field min-w-0 flex-1" value={search} onChange={(e) => setSearch(e.target.value)} />
        {categories.length > 1 && (
          <select aria-label="Category" className="field" value={active} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All goods</option>
            {categories.map((c) => <option key={c}>{c}</option>)}
          </select>
        )}
      </div>
      {failures > 0 ? (
        <p role="alert" className="mb-2 flex items-center justify-between gap-2 rounded-md bg-crimson/25 px-3 py-2 text-xs">
          Details for {failures} {failures === 1 ? 'item' : 'items'} didn't load.
          <button className="btn btn-plain !py-1" onClick={retryFailed}>Try again</button>
        </p>
      ) : (
        loaded < rows.length && <p role="status" className="mb-2 text-xs text-pewter">Stocking the shelves: {loaded} of {rows.length}</p>
      )}
      {rows.length === 0 ? (
        <p className="py-8 text-center text-pewter">The shelves are bare.</p>
      ) : visible.length === 0 ? (
        <p className="py-8 text-center text-pewter">Nothing in the back room matches that search.</p>
      ) : (
        <ul className="space-y-1.5">
          {visible.map((r) => <Row key={r.entry.key} {...r} isGM={isGM} modifier={shop.priceModifier} onOpen={onOpen} />)}
        </ul>
      )}
    </section>
  );
}

interface RowProps { entry: StockEntry; item?: SrdItem; name: string; isGM: boolean; modifier: number; onOpen: (key: string) => void }

function Row({ entry, item, name, isGM, modifier, onOpen }: RowProps) {
  const base = entry.priceCp ?? item?.baseCp ?? null;
  const cp = base === null ? null : applyModifier(base, modifier);
  return (
    <li className={`flex items-center gap-2 rounded-lg bg-walnut py-2 pl-3 pr-2 ${entry.stock === 0 ? 'opacity-70' : ''}`}>
      <button className="min-w-0 flex-1 text-left" onClick={() => onOpen(entry.key)} aria-label={`Details for ${name}`}>
        <span className="block truncate font-medium hover:text-brass">{name}</span>
        <span className="block truncate text-xs text-pewter">{item?.summary ?? 'Fetching details…'}</span>
        <span className="mt-0.5 flex gap-2 text-xs text-pewter">
          {item?.weight ? <span className="font-mono tabular-nums">{item.weight} lb</span> : null}
          {entry.stock > 0 && <span>{entry.stock} left</span>}
          {entry.stock === 0 && <span className="font-medium text-crimson-light">Out of stock</span>}
        </span>
      </button>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <Price cp={cp} modifier={modifier} loading={!item && entry.priceCp === null} />
        {isGM ? (
          <div className="-mb-1 -mr-1 flex">
            <button
              className={`btn-icon ${entry.pinned ? '!text-brass' : ''}`}
              aria-pressed={entry.pinned}
              aria-label={`Pin ${name}`}
              title={entry.pinned ? 'Unpin' : 'Pin: keep at the top and through restocks'}
              onClick={() => send({ type: 'item', key: entry.key, patch: { pinned: !entry.pinned } }).catch(notifyError)}
            >
              <Pin size={16} fill={entry.pinned ? 'currentColor' : 'none'} />
            </button>
            <button className="btn-icon" aria-label={`Remove ${name}`} title="Remove from stall" onClick={() => send({ type: 'remove', key: entry.key }).catch(notifyError)}>
              <X size={16} />
            </button>
          </div>
        ) : (
          <BuyButton itemKey={entry.key} name={name} cp={cp} stock={entry.stock} />
        )}
      </div>
    </li>
  );
}
