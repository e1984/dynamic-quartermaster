import { useEffect } from 'react';
import OBR from '@owlbear-rodeo/sdk';
import { X } from 'lucide-react';
import { pictureFrom } from '../art';
import { notifyError } from '../obr/commands';
import { NAMESPACE } from '../state';
import { Art } from './ShopHeader';

const ID = `${NAMESPACE}/picture`;

/** Shows a picture whole, in a window over the map. `key` is its catalog key, such as "portrait/portrait-arcane-h". */
export function openPicture(key: string) {
  const ratio = key.startsWith('portrait/') ? 1 : 16 / 9;
  const width = Math.round(Math.max(300, Math.min(key.startsWith('portrait/') ? 1024 : 1400, screen.availWidth - 80, (screen.availHeight - 220) * ratio)));
  void OBR.modal.open({ id: ID, url: `${import.meta.env.BASE_URL}?picture=${encodeURIComponent(key)}`, width, height: Math.round(width / ratio) }).catch(notifyError);
}

export function Viewer({ picture }: { picture: string }) {
  const close = () => void OBR.modal.close(ID);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);
  const shown = pictureFrom(picture);
  return (
    <main className="relative h-full overflow-hidden">
      {shown ? <Art src={shown.url} moving={shown.moving} alt={shown.name ?? 'The whole picture'} className="size-full object-contain" /> : <p className="p-8 text-center text-pewter">That picture is no longer here.</p>}
      {shown?.name && <p className="absolute bottom-3 left-3 rounded-md bg-espresso/85 px-3 py-1.5 font-display text-base font-semibold">{shown.name}</p>}
      <button autoFocus className="btn-icon absolute right-2 top-2 !bg-espresso/85 !text-cream" aria-label="Close" onClick={close}><X size={18} /></button>
    </main>
  );
}
