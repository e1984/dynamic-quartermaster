import { useEffect, useState } from 'react';
import OBR from '@owlbear-rodeo/sdk';
import { Sparkles, X } from 'lucide-react';
import { aiSettings, writeQuote } from '../ai/quoteWriter';
import { nameFromKey } from '../api/keys';
import { download } from '../download';
import { notifyError, send } from '../obr/commands';
import { currentCards, mayChange, watchCards, type PlacedCard } from '../obr/cards';
import { viewCenter } from '../obr/stall';
import { useStore } from '../obr/useObrSync';
import type { CardCommand, SrdItem } from '../types/quartermaster';
import { formatCp } from '../pricing';
import { toCsv, toRecords } from '../lootExport';

export function PartyLootTab({ onOpen }: { onOpen: (key: string) => void }) {
  const { loot, items, isGM } = useStore();
  const [confirming, setConfirming] = useState(false);
  const [writing, setWriting] = useState<string | null>(null);
  const [cards, setCards] = useState<PlacedCard[]>([]);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [placing, setPlacing] = useState<string | null>(null);
  useEffect(() => watchCards(setCards), []);
  useEffect(() => {
    void OBR.room.getPermissions().then(setPermissions);
    return OBR.room.onPermissionsChange(setPermissions);
  }, []);
  const ai = isGM ? aiSettings() : null;
  const me = { id: OBR.player.id, isGM };

  async function dropCard(id: string, quote?: { text: string; by: string }) {
    setPlacing(id);
    try {
      if (!(await OBR.scene.isReady())) throw new Error('The GM needs to open a scene first.');
      await send({ type: 'card-drop', id, position: await viewCenter(), quote });
    } catch (e) {
      notifyError(e);
    } finally {
      setPlacing(null);
    }
  }
  const change = (type: Exclude<CardCommand['type'], 'card-drop'>, id: string) => void send({ type, id }).catch(notifyError);

  async function dropAiCard(id: string, item: SrdItem) {
    setWriting(id);
    try {
      const quote = await writeQuote(item, ai!).catch((e: Error) => {
        notifyError(new Error(`${e.message} The card has a ready-made quote instead.`));
        return undefined;
      });
      await dropCard(id, quote);
    } finally {
      setWriting(null);
    }
  }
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
          const placed = currentCards(cards.filter((c) => c.entry === e.id && mayChange(c, me, permissions.includes('NOTE_UPDATE'))));
          const hidden = placed.some((c) => !c.visible);
          const removable = placed.some((c) => mayChange(c, me, permissions.includes('NOTE_DELETE')));
          return (
            <li key={e.id} className="flex flex-wrap items-center justify-end gap-2 rounded-lg bg-walnut py-2 pl-3 pr-2">
              <button className="min-w-28 flex-1 text-left" onClick={() => onOpen(e.key)} aria-label={`Details for ${name}`}>
                <span className="block truncate font-medium hover:text-brass">{name}{e.count > 1 && <span className="price text-pewter"> ×{e.count}</span>}</span>
                <span className="block truncate text-xs text-pewter">{e.purchasedBy} paid {formatCp(e.paidCp)}{e.count > 1 && ' each'}</span>
              </button>
              <button className="btn btn-plain !py-1" disabled={!item || placing !== null} aria-label={`Drop item card for ${name}`} onClick={() => void dropCard(e.id)}>{ai ? 'Drop card' : 'Drop Item Card'}</button>
              {ai && (
                <button className="btn btn-plain !px-2 !py-1" disabled={!item || writing !== null} aria-label={`Drop item card for ${name} with an AI quote`} onClick={() => void dropAiCard(e.id, item)}>
                  <Sparkles size={14} /> {writing === e.id ? 'Writing…' : 'AI quote'}
                </button>
              )}
              {isGM && <button className="btn-icon" aria-label={`Remove ${name} from the pack`} title="Remove from the pack" onClick={() => send({ type: 'loot-remove', id: e.id }).catch(notifyError)}><X size={16} /></button>}
              {placed.length > 0 && (
                <div className="flex w-full items-center gap-2 border-t border-cream/10 pr-1 pt-2">
                  <span className="min-w-0 flex-1 text-xs text-pewter">{hidden ? 'Card is hidden from players.' : 'Everyone can see the card.'}</span>
                  {hidden
                    ? <button className="btn btn-brass !py-1" aria-label={`Show the card for ${name}`} onClick={() => change('card-show', e.id)}>Show card</button>
                    : <button className="btn btn-plain !py-1" aria-label={`Hide the card for ${name}`} onClick={() => change('card-hide', e.id)}>Hide card</button>}
                  {removable && <button className="btn btn-plain !py-1" aria-label={`Remove the card for ${name}`} onClick={() => change('card-remove', e.id)}>Remove</button>}
                </div>
              )}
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
