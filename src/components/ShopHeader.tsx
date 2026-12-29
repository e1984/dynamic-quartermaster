import { useRef, type DragEvent, type ImgHTMLAttributes } from 'react';
import { chosenKey, chosenUrl, cropOf, movingUrl, tokenName, tokenUrl } from '../art';
import { PRESETS, presetLabel } from '../api/presets';
import { cropStyle, USUAL, type Crop } from '../crop';
import { DRAG_TYPE, openPlacing, useMayPlace } from '../obr/token';
import { useStore } from '../obr/useObrSync';
import type { PresetId, ShopState } from '../types/quartermaster';
import { openPicture } from './Viewer';

/** A picture that moves if it can, unless this person's device asks for less motion. */
export function Art({ src, moving, ...rest }: { src: string; moving?: string | null } & ImgHTMLAttributes<HTMLImageElement>) {
  if (!moving) return <img src={src} {...rest} />;
  return (
    <picture className="contents">
      <source media="(prefers-reduced-motion: reduce)" srcSet={src} />
      <img src={moving} {...rest} />
    </picture>
  );
}

/** The part of the merchant's picture chosen on the "Manage merchants" page. */
export function Face({ src, moving, alt, crop = USUAL, className = '' }: { src: string; moving?: string | null; alt: string; crop?: Crop; className?: string }) {
  return (
    <span className={`relative block shrink-0 overflow-hidden bg-espresso ${className}`}>
      <Art src={src} moving={moving} alt={alt} draggable={false} style={cropStyle(crop)} className="object-cover" />
    </span>
  );
}

export function ShopHeader() {
  const { shop, isGM } = useStore();
  const mayPlace = useMayPlace(isGM);
  const dragPicture = useRef<HTMLImageElement>(null);
  const preset = shop.isOpen || isGM ? shop.preset : null;
  const info = PRESETS.find((p) => p.id === preset);
  // Which stall stands behind the closed shutters doesn't matter: that picture is shared
  const front = preset ? chosenUrl(shop, 'front', preset) : chosenUrl(shop, 'closed', 'blacksmith');
  const face = preset && chosenUrl(shop, 'portrait', preset);
  const frontKey = preset ? chosenKey(shop, 'front', preset) : chosenKey(shop, 'closed', 'blacksmith');
  const faceKey = preset && chosenKey(shop, 'portrait', preset);
  const movingFront = preset ? movingUrl(shop, 'front', preset) : movingUrl(shop, 'closed', 'blacksmith');

  const token = mayPlace && preset ? tokenName(shop, preset) : null;
  const look = () => faceKey && openPicture(faceKey);
  const startDrag = (e: DragEvent) => {
    e.dataTransfer.setData(DRAG_TYPE, '1');
    e.dataTransfer.effectAllowed = 'copy';
    if (dragPicture.current) e.dataTransfer.setDragImage(dragPicture.current, 36, 36);
    openPlacing(shop, preset!, e);
  };

  return (
    <>
    <header className="relative">
      <div className={`relative ${front ? 'aspect-video' : 'h-24'} overflow-hidden bg-gradient-to-b from-walnut to-espresso`}>
        {front && <Art src={front} moving={movingFront} alt="" className="size-full object-cover" />}
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-espresso to-transparent" />
        {frontKey && <button className="absolute inset-0 cursor-zoom-in !-outline-offset-4" aria-label="See the whole stall" title="See the whole stall" onClick={() => openPicture(frontKey)} />}
        <span className={`pointer-events-none absolute right-3 top-3 rounded-full px-3 py-1 text-xs font-medium text-white shadow ${shop.isOpen ? 'bg-sage-deep' : 'bg-crimson'}`}>
          {shop.isOpen ? 'Open for Business' : 'Closed — Prep Mode'}
        </span>
      </div>
      <div className={`pointer-events-none relative flex items-end gap-3 px-3 pb-3 ${face ? '-mt-24' : '-mt-10'}`}>
        {face && faceKey && (
          // Not a <button>: Firefox doesn't let those be dragged
          <div
            role="button" tabIndex={0} className={`pointer-events-auto shrink-0 select-none rounded-xl shadow-lg ${token ? 'cursor-grab' : 'cursor-zoom-in'}`}
            title={token ? 'Drag onto the map for a token. Click to see the whole picture.' : 'See the whole picture'}
            draggable={token !== null} onDragStart={startDrag} onClick={look}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); look(); } }}
          >
            <Face src={face} moving={movingUrl(shop, 'portrait', preset)} crop={cropOf(faceKey)} alt={`The ${info?.label ?? 'stall'} merchant`} className="size-36 rounded-xl border-2 border-brass/60 hover:border-brass" />
          </div>
        )}
        <div className="min-w-0">
          <h1 className="line-clamp-2 font-display text-xl font-semibold leading-tight">
            {preset ? shop.name || presetLabel(preset) : isGM ? 'Set up a stall' : 'The market is quiet'}
          </h1>
          <p className="mt-0.5 text-xs text-pewter">{info?.blurb ?? (isGM ? 'Pick a merchant to stock the shelves' : 'No shop is open right now')}</p>
        </div>
      </div>
    </header>
    {/* What the pointer carries. It has to be on the page, so it waits out of sight. */}
    {token && <img ref={dragPicture} src={tokenUrl(token)} alt="" aria-hidden className="fixed -left-96 top-0 size-[72px]" />}
    </>
  );
}

/** Small preview of a shop's look: stall front with the merchant's face over it. */
export function LookPreview({ shop, preset }: { shop: ShopState; preset: PresetId }) {
  const front = chosenUrl(shop, 'front', preset);
  const face = chosenUrl(shop, 'portrait', preset);
  return (
    <div className="relative aspect-video overflow-hidden rounded-lg bg-walnut">
      {front && <Art src={front} moving={movingUrl(shop, 'front', preset)} alt="Current stall front" className="size-full object-cover" />}
      {face && <Face src={face} moving={movingUrl(shop, 'portrait', preset)} crop={cropOf(chosenKey(shop, 'portrait', preset))} alt="Current merchant" className="!absolute bottom-2 left-2 size-28 rounded-lg border-2 border-brass/60" />}
    </div>
  );
}
