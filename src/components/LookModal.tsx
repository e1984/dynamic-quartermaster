import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { choices, chosenName, chosenUrl, givenName, moves, movingUrl, slotOf, standardName, thumbUrl, versionOf, type Family } from '../art';
import { presetLabel } from '../api/presets';
import { notifyError, send } from '../obr/commands';
import { useStore } from '../obr/useObrSync';
import type { PresetId } from '../types/quartermaster';
import { Art, LookPreview } from './ShopHeader';

const TABS: { id: Family; label: string; shape: string }[] = [
  { id: 'front', label: 'Stall', shape: 'aspect-video' },
  { id: 'portrait', label: 'Merchant', shape: 'aspect-square' },
  { id: 'map', label: 'On the map', shape: 'aspect-[3/2]' },
  { id: 'closed', label: 'Closed', shape: 'aspect-video' },
  { id: 'card', label: 'Item card', shape: 'aspect-[5/7]' },
];

export function LookModal({ preset, onClose }: { preset: PresetId; onClose: () => void }) {
  const { shop } = useStore();
  const ref = useRef<HTMLDialogElement>(null);
  const [family, setFamily] = useState<Family>('front');
  useEffect(() => ref.current?.showModal(), []);

  const { shape, label } = TABS.find((t) => t.id === family)!;
  const { own, others } = choices(family, preset);
  const current = chosenName(shop, family, preset);
  const pick = (name: string) =>
    send({ type: 'look', slot: slotOf(family, preset), choice: name === standardName(family, preset) ? null : name }).catch(notifyError);

  const grid = (names: string[], describe: (name: string) => string) => (
    <div className={`grid gap-2 ${family === 'portrait' || family === 'card' ? 'grid-cols-4' : 'grid-cols-3'}`}>
      {names.map((name) => (
        <button
          key={name}
          aria-label={`${givenName(family, name) ?? describe(name)}${moves(family, name) ? ', animated' : ''}`}
          aria-pressed={name === current}
          onClick={() => void pick(name)}
          className={`relative self-start overflow-hidden rounded-md border-2 bg-walnut ${name === current ? 'border-brass' : 'border-transparent hover:border-cream/30'}`}
        >
          <img src={thumbUrl(family, name)} alt="" loading="lazy" className={`w-full object-contain ${shape}`} />
          {givenName(family, name) && <span className="block truncate px-1.5 py-1 text-xs" title={givenName(family, name)}>{givenName(family, name)}</span>}
          {moves(family, name) && <span className="absolute right-1 top-1 rounded bg-espresso/85 px-1.5 py-0.5 text-[10px] font-medium text-cream">Animated</span>}
        </button>
      ))}
    </div>
  );

  return (
    <dialog
      ref={ref}
      aria-labelledby="look-title"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
      className="m-auto h-[calc(100%-24px)] w-[calc(100%-24px)] max-w-lg flex-col overflow-hidden rounded-xl border border-brass/30 bg-espresso text-cream backdrop:bg-black/65 open:flex"
    >
      <div className="flex items-center justify-between px-4 py-3">
        <h2 id="look-title" className="font-display text-lg font-semibold leading-tight">{presetLabel(preset)} look</h2>
        <button className="btn-icon" aria-label="Close" onClick={() => ref.current?.close()}><X size={18} /></button>
      </div>
      <div className="px-4">
        {family === 'front' || family === 'portrait' ? (
          <LookPreview shop={shop} preset={preset} />
        ) : (
          <div className="flex aspect-video items-center justify-center rounded-lg bg-walnut p-2">
            {current !== null && <Art src={chosenUrl(shop, family, preset)!} moving={movingUrl(shop, family, preset)} alt={`Current choice: ${label}`} className="max-h-full max-w-full rounded" />}
          </div>
        )}
      </div>
      <div role="tablist" aria-label="Part to change" className="mt-2 flex border-b border-cream/10 px-3">
        {TABS.map((t) => (
          <button
            key={t.id} role="tab" aria-selected={t.id === family} onClick={() => setFamily(t.id)}
            className={`-mb-px border-b-2 px-2 py-2 text-xs font-medium ${t.id === family ? 'border-brass text-brass' : 'border-transparent text-pewter hover:text-cream'}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4" key={family}>
        {own.length === 0 && others.length === 0 && <p className="text-pewter">There's no artwork for this yet.</p>}
        {grid(own, (name) => `${label} version ${versionOf(name)}`)}
        {(family === 'closed' || family === 'card') && <p className="mt-3 text-xs text-pewter">Used by every merchant.</p>}
        {others.length > 0 && (
          <>
            <h3 className="mb-2 mt-5 text-xs text-pewter">Borrow from another merchant</h3>
            {grid(others, (name) => {
              const owner = name.replace(/-[a-z]$/, '');
              return `${label} from ${presetLabel(owner)}, version ${versionOf(name)}`;
            })}
          </>
        )}
      </div>
    </dialog>
  );
}
