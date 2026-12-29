import { useState } from 'react';
import { HOMEBREW_LIMIT, homebrewBytes, homebrewKey, inUse, LONGEST, makeHomebrew, mergeHomebrew, packHomebrew } from '../homebrew';
import { notifyError, send } from '../obr/commands';
import { useStore } from '../obr/useObrSync';
import type { ListedValue } from '../priceList';
import { formatCp } from '../pricing';

/** A name from the file that no library item has, and the item it was probably meant to be */
export interface Unknown { value: ListedValue; meant: string | null }
type Choice = 'add' | 'meant' | 'skip';

const make = ({ name, priceCp, details }: ListedValue) => makeHomebrew({ name, priceCp, ...details });
const firstChoice = ({ value, meant }: Unknown): Choice => (meant && !value.details ? 'meant' : make(value) ? 'add' : meant ? 'meant' : 'skip');

interface Props { unknown: Unknown[]; onDone: (used: { value: ListedValue; as: string }[], added: number) => Promise<void>; onCancel: () => void }

/** Asks the GM what each unrecognized name is before anything goes on sale. */
export function HomebrewReview({ unknown, onDone, onCancel }: Props) {
  const { shop, loot, homebrew } = useStore();
  const [choices, setChoices] = useState<Choice[]>(() => unknown.map(firstChoice));
  const [busy, setBusy] = useState(false);

  const adding = unknown.flatMap(({ value }, i) => (choices[i] === 'add' ? [{ item: make(value)!, stock: value.stock ?? null }] : []));
  const after = mergeHomebrew(inUse(homebrew, shop.inventory, loot), adding.map((a) => a.item));
  const percent = Math.ceil((homebrewBytes(after) / HOMEBREW_LIMIT) * 100);
  const tooMuch = adding.length > 0 && percent > 100;
  const using = unknown.flatMap(({ value, meant }, i) => (choices[i] === 'meant' && meant ? [{ value, as: meant }] : []));
  const setAll = (to: 'add' | 'skip') => setChoices(unknown.map((u) => (to === 'add' && make(u.value) ? 'add' : 'skip')));

  async function apply() {
    setBusy(true);
    try {
      if (adding.length) await send({ type: 'homebrew', items: adding.map((a) => [packHomebrew(a.item), a.stock]) });
      await onDone(using, new Set(adding.map((a) => a.item.key)).size);
    } catch (e) {
      notifyError(e);
      setBusy(false);
    }
  }

  return (
    <section aria-label="New items" className="mt-3 rounded-lg border border-brass/40 p-3">
      <h4 className="text-[13px] font-medium">{unknown.length === 1 ? "1 name the shop doesn't know" : `${unknown.length} names the shop doesn't know`}</h4>
      <p className="mt-1 text-xs leading-relaxed text-pewter">Choose what each one is. New items go on sale in this stall and get their own item card.</p>
      {unknown.length > 3 && (
        <div className="mt-2 flex gap-2">
          <button className="btn btn-plain !py-1" disabled={busy} onClick={() => setAll('add')}>Add all</button>
          <button className="btn btn-plain !py-1" disabled={busy} onClick={() => setAll('skip')}>Add none</button>
        </div>
      )}
      <ul className="mt-2 max-h-72 space-y-2 overflow-y-auto">
        {unknown.map(({ value, meant }, i) => {
          const item = make(value);
          const cut = [value.name.length > LONGEST.name && 'name', (value.details?.description?.length ?? 0) > LONGEST.description && 'description'].filter(Boolean).join(' and ');
          return (
            <li key={homebrewKey(value.name) + i} className="rounded-md bg-espresso p-2">
              <div className="flex items-baseline justify-between gap-2">
                <span className="min-w-0 break-words text-[13px] font-medium">{value.name}</span>
                {value.priceCp !== undefined && <span className="price shrink-0 !text-xs">{formatCp(value.priceCp)}</span>}
              </div>
              <select
                aria-label={`What is ${value.name}?`} className="field mt-1.5 w-full !text-xs" value={choices[i]} disabled={busy}
                onChange={(e) => setChoices(choices.map((c, j) => (j === i ? (e.target.value as Choice) : c)))}
              >
                {meant && <option value="meant">It's {meant}</option>}
                {item && <option value="add">New homebrew item</option>}
                <option value="skip">Leave it out</option>
              </select>
              {!item && <p className="mt-1 text-xs text-pewter">Needs a price in the file to be sold as a new item.</p>}
              {choices[i] === 'add' && cut && <p className="mt-1 text-xs text-pewter">The {cut} will be shortened to fit.</p>}
            </li>
          );
        })}
      </ul>
      {adding.length > 0 && (
        <p role={tooMuch ? 'alert' : undefined} className={`mt-2 text-xs leading-relaxed ${tooMuch ? 'text-crimson-light' : 'text-pewter'}`}>
          {tooMuch
            ? `That's ${percent}% of the space for homebrew in this room. Leave some out, or shorten their descriptions in the file.`
            : `Uses ${percent}% of the space for homebrew in this room.`}
        </p>
      )}
      <div className="mt-2 flex gap-2">
        <button className="btn btn-brass" disabled={busy || tooMuch || (!adding.length && !using.length)} onClick={() => void apply()}>{busy ? 'Saving…' : 'Done'}</button>
        <button className="btn btn-plain" disabled={busy} onClick={onCancel}>Cancel</button>
      </div>
    </section>
  );
}
