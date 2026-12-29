import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { X } from 'lucide-react';
import { Face } from '../components/ShopHeader';
import { fit, SMALLEST, USUAL, WHOLE, zoom, type Crop } from '../crop';

/** Choose which part of a merchant the shop shows: drag the frame, zoom with the slider */
export function CropModal({ src, title, crop: start, onDone, onClose }: { src: string; title: string; crop: Crop; onDone: (crop: Crop) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const grab = useRef<{ x: number; y: number; crop: Crop } | null>(null);
  const [crop, setCrop] = useState(start);
  useEffect(() => ref.current?.showModal(), []);
  const [x, y, size] = crop;

  function move(e: PointerEvent) {
    const from = grab.current;
    if (!from) return;
    const width = area.current!.clientWidth;
    setCrop(fit(from.crop[0] + (e.clientX - from.x) / width, from.crop[1] + (e.clientY - from.y) / width, from.crop[2]));
  }
  function nudge(e: KeyboardEvent) {
    const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!by) return;
    e.preventDefault();
    setCrop(fit(x + by[0] * 0.01, y + by[1] * 0.01, size));
  }

  return (
    <dialog ref={ref} aria-labelledby="crop-title" onClose={onClose} className="m-auto max-h-[calc(100%-24px)] w-[calc(100%-24px)] max-w-3xl overflow-y-auto rounded-xl border border-line-strong bg-espresso p-5 text-cream backdrop:bg-black/65">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 id="crop-title" className="font-display text-lg font-semibold leading-tight">Crop {title}</h2>
          <p className="mt-1 text-pewter">Drag the frame to what the shop and the map token should show.</p>
        </div>
        <button className="btn-icon" aria-label="Close without changing" onClick={() => ref.current?.close()}><X size={18} /></button>
      </div>
      <div className="grid gap-6 sm:grid-cols-[1fr_200px]">
        <div ref={area} className="relative mx-auto aspect-square w-full max-w-[min(480px,55vh)] select-none overflow-hidden rounded-md bg-walnut">
          <img src={src} alt="" draggable={false} className="size-full object-cover" />
          <div
            role="application" tabIndex={0} aria-label="Crop frame. Move it with the arrow keys."
            className="absolute cursor-move touch-none border-2 border-brass shadow-[0_0_0_9999px_rgba(20,16,12,0.72)]"
            style={{ left: `${x * 100}%`, top: `${y * 100}%`, width: `${size * 100}%`, height: `${size * 100}%` }}
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); grab.current = { x: e.clientX, y: e.clientY, crop }; }}
            onPointerMove={move} onPointerUp={() => (grab.current = null)} onPointerCancel={() => (grab.current = null)} onKeyDown={nudge}
          />
        </div>
        <div>
          <p className="mb-2 font-medium">In the shop</p>
          <Face src={src} crop={crop} alt="Preview of the crop" className="size-36 rounded-xl border-2 border-brass/60" />
          <p className="mb-2 mt-4 font-medium">On the map</p>
          <Face src={src} crop={crop} alt="Preview of the token" className="size-20 rounded-full border-2 border-brass" />
          <label className="mt-5 block">
            <span className="mb-1 block font-medium">Zoom</span>
            <input type="range" className="w-full accent-brass" min={0} max={1 - SMALLEST} step={0.01} value={1 - size} onChange={(e) => setCrop(zoom(crop, 1 - Number(e.target.value)))} />
          </label>
          <div className="mt-4 flex flex-wrap gap-2">
            <button className="action action-plain" onClick={() => setCrop(WHOLE)}>Show whole picture</button>
            <button className="action action-plain" onClick={() => setCrop(USUAL)}>Reset</button>
          </div>
        </div>
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <button className="action action-plain" onClick={() => ref.current?.close()}>Cancel</button>
        <button className="action action-main" onClick={() => { onDone(crop); ref.current?.close(); }}>Use this crop</button>
      </div>
    </dialog>
  );
}
