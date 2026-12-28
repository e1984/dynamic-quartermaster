import { useEffect, useState } from 'react';
import { InventoryList } from './components/InventoryList';
import { ItemDetailModal } from './components/ItemDetailModal';
import { PartyLootTab } from './components/PartyLootTab';
import { ShopControls } from './components/ShopControls';
import { ShopHeader } from './components/ShopHeader';
import { ShopPresets } from './components/ShopPresets';
import { loadItems, useObrSync, useStore } from './obr/useObrSync';

export function App() {
  useObrSync();
  const { ready, isGM, shop, loot } = useStore();
  const [tab, setTab] = useState<'shop' | 'loot'>('shop');
  const [openKey, setOpenKey] = useState<string | null>(null);
  const canBrowse = shop.preset !== null && (shop.isOpen || isGM);

  useEffect(() => {
    if (canBrowse) loadItems(shop.inventory.map((e) => e.key));
    loadItems(loot.map((e) => e.key));
  }, [canBrowse, shop.inventory, loot]);

  if (!ready) return <p className="p-6 text-center text-pewter">Unlocking the stall…</p>;

  const packed = loot.reduce((n, e) => n + e.count, 0);
  const canSeeOpen = openKey && (loot.some((e) => e.key === openKey) || (canBrowse && shop.inventory.some((e) => e.key === openKey)));
  return (
    <div className="h-full overflow-y-auto" id="scroller">
      <ShopHeader />
      <nav className="sticky top-0 z-20 flex border-b border-cream/10 bg-espresso px-3" role="tablist" aria-label="Quartermaster">
        {([['shop', 'Stall'], ['loot', `Party's pack${packed ? ` (${packed})` : ''}`]] as const).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`-mb-px border-b-2 px-3 py-2.5 text-[13px] font-medium ${tab === id ? 'border-brass text-brass' : 'border-transparent text-pewter hover:text-cream'}`}
          >
            {label}
          </button>
        ))}
      </nav>
      <main className="px-3 pb-6 pt-3">
        {tab === 'loot' ? (
          <PartyLootTab onOpen={setOpenKey} />
        ) : (
          <>
            {isGM && <ShopPresets />}
            {isGM && shop.preset && <ShopControls />}
            {canBrowse ? (
              <InventoryList onOpen={setOpenKey} />
            ) : (
              !isGM && <p className="py-8 text-center text-pewter">The shutters are down. Check back when the merchant opens up.</p>
            )}
          </>
        )}
        <footer className="mt-8 text-[11px] leading-relaxed text-pewter">
          Includes material from the System Reference Documents 5.1 and 5.2 by Wizards of the Coast LLC, licensed under{' '}
          <a className="underline" href="https://creativecommons.org/licenses/by/4.0/legalcode" target="_blank" rel="noreferrer">CC BY 4.0</a>.
          Item data from dnd5eapi.co.
        </footer>
      </main>
      {canSeeOpen && <ItemDetailModal itemKey={openKey} onClose={() => setOpenKey(null)} />}
    </div>
  );
}
