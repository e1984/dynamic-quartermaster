import { useState } from 'react';
import OBR from '@owlbear-rodeo/sdk';
import { Plus, Settings2 } from 'lucide-react';
import { fetchItem } from '../api/dnd5eClient';
import { buildInventory, OFFERED, presetLabel, stockOf } from '../api/presets';
import { notifyError, send } from '../obr/commands';
import { useStore } from '../obr/useObrSync';
import { onShelf, packHomebrew, savedHomebrew, saveHomebrew } from '../homebrew';
import { changesFor, loadPriceList } from '../priceList';
import type { PresetId, Ruleset, SrdItem, StockEntry } from '../types/quartermaster';

/** Apply the GM's imported price list, if there is one, to freshly stocked goods. */
async function withMyPrices(inventory: StockEntry[]): Promise<StockEntry[]> {
  const list = loadPriceList();
  if (!Object.keys(list).length) return inventory;
  const items: Record<string, SrdItem> = {};
  for (const r of await Promise.allSettled(inventory.map((e) => fetchItem(e.key)))) {
    if (r.status === 'fulfilled') items[r.value.key] = r.value;
  }
  const changes = new Map(changesFor(inventory, items, list).map((c) => [c.key, c]));
  return inventory.map((e) => {
    const c = changes.get(e.key);
    return c ? { ...e, priceCp: c.priceCp ?? null, stock: c.stock ?? e.stock } : e;
  });
}

export function ShopPresets() {
  const { shop } = useStore();
  const [busy, setBusy] = useState<PresetId | null>(null);
  // Before the first stall there is nothing in the room to hold the choice
  const [firstRuleset, setFirstRuleset] = useState<Ruleset>('2024');
  const [forgeMagic, setForgeMagic] = useState(false);
  const sells = stockOf(shop.preset);
  const ruleset = shop.preset ? shop.ruleset : firstRuleset;

  async function stock(preset: PresetId, rules = ruleset, magic = forgeMagic) {
    setBusy(preset);
    try {
      const kind = stockOf(preset);
      if (!kind) throw new Error('This merchant has left town. Choose another one.');
      const inventory = await withMyPrices(await buildInventory(kind, rules, magic));
      // Someone may have bought something while the new stock was loading
      const { shop: left, homebrew } = useStore.getState();
      const moving = preset !== left.preset;
      const shelf = (p: PresetId) => `${OBR.room.id}/${p}`;
      if (moving && left.preset) {
        // Anything still saved here couldn't be put back last time, so it isn't in the room
        const now = onShelf(left.inventory, homebrew);
        const here = new Set(left.inventory.map((e) => e.key));
        saveHomebrew(shelf(left.preset), [...savedHomebrew(shelf(left.preset)).filter((s) => !here.has(s.item.key)), ...now]);
      }
      await send({ type: 'stock', preset, name: presetLabel(preset), ruleset: rules, inventory });
      if (moving) {
        const pinned = new Set(left.inventory.filter((e) => e.pinned).map((e) => e.key));
        const back = savedHomebrew(shelf(preset)).filter((s) => !pinned.has(s.item.key));
        if (back.length) await send({ type: 'homebrew', items: back.map((s) => [packHomebrew(s.item), s.stock]) });
        saveHomebrew(shelf(preset), []);
      }
    } catch (e) {
      notifyError(e instanceof TypeError ? new Error("The item library can't be reached. Check your connection and try again.") : e);
    } finally {
      setBusy(null);
    }
  }

  function chooseRuleset(rules: Ruleset) {
    if (rules === ruleset) return;
    if (shop.preset) void stock(shop.preset, rules);
    else setFirstRuleset(rules);
  }

  return (
    <section aria-label="Stall setup" className="mb-3 rounded-lg bg-walnut p-3">
      <div className="mb-2.5 flex items-center justify-between">
        <h2 className="text-[13px] font-medium">Choose a merchant</h2>
        <div role="group" aria-label="Ruleset" className="flex rounded-md border border-cream/15 p-0.5">
          {(['2014', '2024'] as const).map((r) => (
            <button
              key={r}
              aria-pressed={r === ruleset}
              disabled={busy !== null}
              onClick={() => chooseRuleset(r)}
              className={`rounded px-2 py-0.5 font-mono text-xs ${r === ruleset ? 'bg-brass text-espresso' : 'text-pewter hover:text-cream'}`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {OFFERED.map((p) => (
          <button
            key={p.id}
            disabled={busy !== null}
            aria-pressed={shop.preset === p.id}
            onClick={() => p.id !== shop.preset && void stock(p.id)}
            className={`btn ${shop.preset === p.id ? 'border border-brass text-brass' : 'btn-plain'}`}
          >
            {busy === p.id ? 'Stocking…' : p.label}
          </button>
        ))}
        <a className="btn btn-plain border-dashed !text-pewter" href={`${import.meta.env.BASE_URL}new-merchant.html`} target="_blank" rel="noreferrer">
          <Plus size={14} /> Add a merchant
        </a>
        <a className="btn btn-plain border-dashed !text-pewter" href={`${import.meta.env.BASE_URL}manage-merchants.html`} target="_blank" rel="noreferrer">
          <Settings2 size={14} /> Manage
        </a>
      </div>
      {sells === 'blacksmith' && (
        <label className="mt-3 flex items-center gap-2 text-[13px]">
          <input
            type="checkbox"
            className="size-4 accent-brass"
            checked={forgeMagic}
            disabled={busy !== null}
            onChange={(e) => {
              setForgeMagic(e.target.checked);
              void stock(shop.preset!, ruleset, e.target.checked);
            }}
          />
          Stock magic arms (Uncommon and up)
        </label>
      )}
      {(sells === 'arcane' || (sells === 'blacksmith' && forgeMagic)) && (
        <button className="btn btn-plain mt-3" disabled={busy !== null} onClick={() => void stock(shop.preset!)}>
          Reroll magic items
        </button>
      )}
      {sells === 'stables' && ruleset === '2024' && (
        <p className="mt-3 text-xs text-pewter">The 2024 item data has no mounts or tack, so this stall sells the 2014 versions.</p>
      )}
      {shop.inventory.some((e) => e.pinned) && <p className="mt-3 text-xs text-pewter">Pinned items stay when you restock or switch merchants.</p>}
    </section>
  );
}
