import { useState } from 'react';
import { X } from 'lucide-react';
import { nameFromKey } from '../api/keys';
import { notifyError, send } from '../obr/commands';
import { dropItemCard } from '../obr/itemCardBuilder';
import { useStore } from '../obr/useObrSync';
import { formatCp } from '../pricing';
import { toCsv, toRecords } from '../lootExport';

function download(name: string, type: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function PartyLootTab({ onOpen }: { onOpen: (key: string) => void }) {
  const { loot, items, isGM } = useStore();
  const [confirming, setConfirming] = useState(false);
  if (!loot.length) return <p className="py-8 text-center text-pewter">The party's pack is empty. Purchases show up here for everyone.</p>;

  const spent = loot.reduce((n, e) => n + e.paidCp * e.count, 0);
  const weight = loot.reduce((n, e) => n + (items[e.key]?.weight ?? 0) * e.count, 0);
  const records = () => toRecords(loot, items);

  return (
    <section aria-label="Party's pack">
      <p className="mb-2 text-xs text-pewter">
        <span className="price !text-xs">{formatCp(spent)}</span> spent · <span className="price !text-xs">{Number(weight.toFixed(2))} lb</span> carried
      </p>
      <ul className="space-y-1.5">
        {[...loot].sort((a, b) => b.purchasedAt - a.purchasedAt).map((e) => {
          const item = items[e.key];
          const name = item?.name ?? nameFromKey(e.key);
          return (
            <li key={e.id} className="flex items-center gap-2 rounded-lg bg-walnut py-2 pl-3 pr-2">
              <button className="min-w-0 flex-1 text-left" onClick={() => onOpen(e.key)} aria-label={`Details for ${name}`}>
                <span className="block truncate font-medium hover:text-brass">{name}{e.count > 1 && <span className="price text-pewter"> ×{e.count}</span>}</span>
                <span className="block truncate text-xs text-pewter">{e.purchasedBy} paid {formatCp(e.paidCp)}{e.count > 1 && ' each'}</span>
              </button>
              <button className="btn btn-plain !py-1" disabled={!item} aria-label={`Drop item card for ${name}`} onClick={() => dropItemCard(item).catch(notifyError)}>Drop Item Card</button>
              {isGM && <button className="btn-icon" aria-label={`Remove ${name} from the pack`} title="Remove from the pack" onClick={() => send({ type: 'loot-remove', id: e.id }).catch(notifyError)}><X size={16} /></button>}
            </li>
          );
        })}
      </ul>
      <div className="mt-4 flex flex-wrap gap-2">
        <button className="btn btn-plain" onClick={() => download('party-pack.csv', 'text/csv', toCsv(records()))}>Export CSV</button>
        <button className="btn btn-plain" onClick={() => download('party-pack.json', 'application/json', JSON.stringify(records(), null, 2))}>Export JSON</button>
        {isGM && !confirming && <button className="btn btn-plain ml-auto" onClick={() => setConfirming(true)}>Clear pack</button>}
      </div>
      {isGM && confirming && (
        <div role="alertdialog" aria-label="Clear the pack?" className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-crimson/25 p-3 text-[13px]">
          <span className="flex-1">Remove everything from the pack? This can't be undone.</span>
          <button className="btn btn-plain" onClick={() => setConfirming(false)}>Keep it</button>
          <button className="btn bg-crimson text-white" onClick={() => { setConfirming(false); send({ type: 'loot-clear' }).catch(notifyError); }}>Clear pack</button>
        </div>
      )}
    </section>
  );
}
