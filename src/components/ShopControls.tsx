import { useEffect, useRef, useState } from 'react';
import { notifyError, send } from '../obr/commands';
import { LookModal } from './LookModal';
import { PriceListSection } from './PriceListSection';
import { placeStall } from '../obr/stall';
import { openPlacing } from '../obr/token';
import { useStore } from '../obr/useObrSync';
import type { PresetId, ShopState } from '../types/quartermaster';

/** Open/closed switch, shop name, haggle slider and stall placement (GM only). */
export function ShopControls() {
  const { shop } = useStore();
  const [name, setName] = useState(shop.name);
  const [styling, setStyling] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [switching, setSwitching] = useState(false);
  useEffect(() => setName(shop.name), [shop.name]);

  const run = async (setBusy: (b: boolean) => void, action: () => Promise<void>) => {
    setBusy(true);
    await action().catch(notifyError);
    setBusy(false);
  };
  const saveName = () => {
    const next = name.trim();
    if (!next) setName(shop.name);
    else if (next !== shop.name) void send({ type: 'shop', patch: { name: next } }).catch(notifyError);
  };

  return (
    <section aria-label="Shop controls" className="mb-4 space-y-3 rounded-lg bg-walnut p-3">
      <div className="flex gap-2">
        <input
          aria-label="Shop name"
          className="field min-w-0 flex-1 !bg-espresso"
          value={name}
          maxLength={40}
          onChange={(e) => setName(e.target.value)}
          onBlur={saveName}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
        <button
          className={`btn ${shop.isOpen ? 'btn-plain' : 'btn-brass'}`}
          disabled={switching}
          onClick={() => run(setSwitching, () => send({ type: 'shop', patch: { isOpen: !shop.isOpen } }))}
        >
          {shop.isOpen ? 'Close shop' : 'Open shop'}
        </button>
      </div>
      <HaggleSlider value={shop.priceModifier} />
      <div className="flex gap-2">
        <button className="btn btn-plain flex-1" onClick={() => setStyling(true)}>Customize look</button>
        <button
          className="btn btn-plain flex-1"
          disabled={placing}
          onClick={() => run(setPlacing, () => placeStall(shop as ShopState & { preset: PresetId }))}
        >
          Place stall on map
        </button>
      </div>
      <p className="text-xs leading-relaxed text-pewter">
        Drag the merchant’s picture onto the map for a token, or <button className="text-brass underline underline-offset-2" onClick={() => openPlacing(shop, shop.preset!)}>click to place one</button>.
      </p>
      <PriceListSection />
      {styling && <LookModal preset={shop.preset!} onClose={() => setStyling(false)} />}
    </section>
  );
}

function HaggleSlider({ value }: { value: number }) {
  const [draft, setDraft] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const latest = useRef(value);
  const shown = draft ?? value;

  // Live, but at most five updates a second reach the room
  function change(next: number) {
    setDraft(next);
    latest.current = next;
    timer.current ??= setTimeout(async () => {
      timer.current = undefined;
      const sent = latest.current;
      await send({ type: 'shop', patch: { priceModifier: sent } }).catch(notifyError);
      if (latest.current === sent) setDraft(null);
    }, 200);
  }

  const tone = shown < 0 ? 'text-sage-light' : shown > 0 ? 'text-crimson-light' : 'text-cream';
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <label htmlFor="haggle" className="text-[13px] font-medium">Haggle</label>
        <output htmlFor="haggle" className={`price ${tone}`}>{shown > 0 ? '+' : ''}{shown}%</output>
      </div>
      <input
        id="haggle" type="range" min={-50} max={100} step={5} value={shown}
        className="mt-1 w-full accent-brass"
        onChange={(e) => change(Number(e.target.value))}
      />
      <div className="relative h-4 text-[11px] text-pewter">
        <span className="absolute left-0">-50% (Old Friend)</span>
        <span className="absolute left-1/3 -translate-x-[15%] pl-3">0% (Fair Price)</span>
        <span className="absolute right-0">+100% (Scarcity)</span>
      </div>
    </div>
  );
}
