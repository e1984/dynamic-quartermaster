import { portrait, stallFront } from '../art';
import { PRESETS } from '../api/presets';
import { useStore } from '../obr/useObrSync';

export function ShopHeader() {
  const { shop, isGM } = useStore();
  const preset = shop.isOpen || isGM ? shop.preset : null;
  const front = stallFront(preset ?? 'closed');
  const face = preset && portrait(preset);
  const info = PRESETS.find((p) => p.id === preset);

  return (
    <header className="relative">
      <div className={`relative ${front ? 'aspect-video' : 'h-24'} overflow-hidden bg-gradient-to-b from-walnut to-espresso`}>
        {front && <img src={front} alt="" className="size-full object-cover" />}
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-espresso to-transparent" />
        <span className={`absolute right-3 top-3 rounded-full px-3 py-1 text-xs font-medium text-white shadow ${shop.isOpen ? 'bg-sage-deep' : 'bg-crimson'}`}>
          {shop.isOpen ? 'Open for Business' : 'Closed — Prep Mode'}
        </span>
      </div>
      <div className={`relative flex items-end gap-3 px-3 pb-3 ${face ? '-mt-14' : '-mt-10'}`}>
        {face && <img src={face} alt={`The ${info!.label} merchant`} className="size-24 shrink-0 rounded-xl border-2 border-brass/60 bg-espresso object-cover shadow-lg" />}
        <div className="min-w-0">
          <h1 className="truncate font-display text-xl font-semibold leading-tight">
            {preset ? shop.name || info!.label : isGM ? 'Set up a stall' : 'The market is quiet'}
          </h1>
          <p className="mt-0.5 text-xs text-pewter">{info?.blurb ?? (isGM ? 'Pick a merchant to stock the shelves' : 'No shop is open right now')}</p>
        </div>
      </div>
    </header>
  );
}
