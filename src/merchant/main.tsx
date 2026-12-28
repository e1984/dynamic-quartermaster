import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { Download, ImagePlus, X } from 'lucide-react';
import '@fontsource/cinzel/600.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/jetbrains-mono/500.css';
import '../index.css';
import { Face } from '../components/ShopHeader';
import { download } from '../download';
import {
  BLURB_LIMIT, checkPackage, MAX_VERSIONS, merchantId, NAME_LIMIT, PACKAGE_LIMIT, SLOT_IDS, SLOTS, STOCKS,
  type MerchantPackage, type PublishedMerchant, type Slot,
} from '../merchantPackage';
import type { Stock } from '../types/quartermaster';
import { ART_FOLDER, KEY_PAGE, openMerchant, publish, publishedMerchants, rememberKey, REPO, savedKey, toFile, UPLOAD_PAGE } from './github';
import { preparePicture, type Picture } from './picture';

type Pictures = Record<Slot, Picture[]>;
const NONE: Pictures = { front: [], portrait: [], map: [] };
const HINTS: Record<Slot, string> = {
  front: 'The shop’s banner, seen from the street.',
  portrait: 'The keeper from the waist up, facing us.',
  map: 'Seen from above, on a see-through background.',
};
const asset = (file: string) => `${import.meta.env.BASE_URL}${file}`;
const message = (e: unknown) => (e instanceof TypeError ? 'No connection. Check your internet and try again.' : (e as Error).message);
const link = 'text-brass underline underline-offset-2';

/** `saved` is the version we are waiting to see on the public site */
type Status = { kind: 'idle' } | { kind: 'saving' } | { kind: 'waiting' | 'live' | 'slow'; id: string; saved: number; name: string } | { kind: 'error'; text: string };

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="border-t border-cream/10 py-7">
      <h2 className="mb-4 font-display text-lg font-semibold"><span className="mr-2 text-brass">{n}.</span>{title}</h2>
      {children}
    </section>
  );
}

function Page() {
  const [name, setName] = useState('');
  const [blurb, setBlurb] = useState('');
  const [stock, setStock] = useState<Stock>('general-store');
  const [pictures, setPictures] = useState(NONE);
  const [problem, setProblem] = useState<Partial<Record<Slot, string>>>({});
  const [others, setOthers] = useState<PublishedMerchant[]>([]);
  const [opened, setOpened] = useState<string | null>(null);
  const [openError, setOpenError] = useState('');
  const [key, setKey] = useState(savedKey);
  const [remember, setRemember] = useState(() => savedKey() !== '');
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  useEffect(() => void publishedMerchants().then(setOthers, () => {}), []);

  const id = merchantId(name);
  const missing = [!id && 'a name with at least two letters or numbers', !SLOT_IDS.some((s) => pictures[s].length) && 'at least one picture'].filter(Boolean).join(' and ');
  const tooBig = SLOT_IDS.flatMap((s) => pictures[s]).reduce((n, p) => n + p.url.length, 0) > PACKAGE_LIMIT;
  const existing = others.find((o) => o.id === id);
  const busy = status.kind === 'saving' || status.kind === 'waiting';

  const build = (): MerchantPackage =>
    checkPackage({
      format: 1, id, name: name.trim(), blurb: blurb.trim() || STOCKS[stock], stock, saved: Date.now(),
      images: Object.fromEntries(SLOT_IDS.map((s) => [s, pictures[s].map((p) => p.url)])),
    });

  async function add(slot: Slot, files: File[]) {
    setProblem((p) => ({ ...p, [slot]: files.length + pictures[slot].length > MAX_VERSIONS ? `Up to ${MAX_VERSIONS} versions. The rest were left out.` : '' }));
    for (const file of files.slice(0, MAX_VERSIONS - pictures[slot].length)) {
      try {
        const picture = await preparePicture(file, slot);
        setPictures((p) => ({ ...p, [slot]: [...p[slot], picture] }));
      } catch (e) {
        setProblem((p) => ({ ...p, [slot]: `${file.name}: ${message(e)}` }));
      }
    }
  }

  async function open(which: string) {
    setOpenError('');
    if (!which) {
      setOpened(null); setName(''); setBlurb(''); setStock('general-store'); setPictures(NONE);
      return;
    }
    try {
      const m = checkPackage(await openMerchant(which));
      setOpened(which); setName(m.name); setBlurb(m.blurb); setStock(m.stock);
      setPictures(Object.fromEntries(SLOT_IDS.map((s) => [s, m.images[s].map((url) => ({ url, notes: [] }))])) as unknown as Pictures);
    } catch (e) {
      setOpenError(message(e));
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (missing || tooBig || busy) return;
    setStatus({ kind: 'saving' });
    try {
      const m = build();
      const cleanKey = key.trim();
      await publish(m, cleanKey);
      rememberKey(remember ? cleanKey : null);
      const wait = { id: m.id, saved: m.saved, name: m.name };
      setStatus({ kind: 'waiting', ...wait });
      const end = Date.now() + 6 * 60_000;
      while (Date.now() < end) {
        await new Promise((r) => setTimeout(r, 5000));
        const now = await publishedMerchants().catch(() => null);
        if (now?.some((x) => x.id === m.id && x.saved === m.saved)) {
          setOthers(now);
          return setStatus({ kind: 'live', ...wait });
        }
      }
      setStatus({ kind: 'slow', ...wait });
    } catch (err) {
      setStatus({ kind: 'error', text: message(err) });
    }
  }

  // Slots without their own picture show the built-in one, as the shop will
  const shown = useMemo(
    () => ({
      front: pictures.front[0]?.url ?? asset(`assets/stall-front/stall-front-${stock}.webp`),
      portrait: pictures.portrait[0]?.url ?? asset(`assets/portrait/portrait-${stock}.webp`),
      map: pictures.map[0]?.url ?? asset(`assets/stall-map/stall-map-${stock}.webp`),
    }),
    [pictures, stock],
  );

  return (
    <main className="mx-auto max-w-5xl px-5 pb-20 pt-10">
      <h1 className="font-display text-3xl font-semibold text-brass">Add a merchant</h1>
      <p className="mt-2 max-w-[60ch] text-[15px] leading-relaxed text-pewter">
        Bring your own artwork. Once published, the merchant appears in everyone’s Dynamic Quartermaster. Only the owner of the{' '}
        <a className={link} href={`https://github.com/${REPO.owner}/${REPO.name}`}>GitHub repository</a> can publish.
      </p>
      <a className="btn btn-plain mt-4" href={asset('templates/merchant-template.zip')} download><Download size={15} /> Download art template</a>
      <p className="mt-4 max-w-[60ch] text-pewter">
        Just adding more pictures for the built-in merchants? Drop a zip of them in the <a className={link} href={ART_FOLDER} target="_blank" rel="noreferrer">art folder on GitHub</a>. The names to use are listed there.
      </p>

      <form onSubmit={submit} className="mt-8 grid gap-x-10 lg:grid-cols-[1fr_340px]">
        <div>
          <Step n={1} title="Who are they?">
            {others.length > 0 && (
              <label className="mb-5 block">
                <span className="mb-1 block font-medium">Start from</span>
                <select className="field w-full max-w-sm" value={opened ?? ''} onChange={(e) => void open(e.target.value)}>
                  <option value="">A new merchant</option>
                  {others.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                </select>
                {openError && <span role="alert" className="mt-1 block text-crimson-light">{openError}</span>}
              </label>
            )}
            <label className="mb-4 block">
              <span className="mb-1 block font-medium">Shop name</span>
              <input className="field w-full max-w-sm" value={name} maxLength={NAME_LIMIT} placeholder="Moss & Moth" onChange={(e) => setName(e.target.value)} />
            </label>
            <label className="mb-4 block">
              <span className="mb-1 block font-medium">What they sell</span>
              <select className="field w-full max-w-sm" value={stock} onChange={(e) => setStock(e.target.value as Stock)}>
                {Object.entries(STOCKS).map(([k, text]) => <option key={k} value={k}>{text}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block font-medium">Line under the name</span>
              <input className="field w-full max-w-sm" value={blurb} maxLength={BLURB_LIMIT} placeholder={STOCKS[stock]} onChange={(e) => setBlurb(e.target.value)} />
            </label>
            {opened && id !== opened && <p className="mt-3 max-w-[55ch] text-pewter">A new name makes a second merchant. To drop the old one, delete its file from the merchants folder on GitHub.</p>}
          </Step>

          <Step n={2} title="Artwork">
            <p className="mb-5 max-w-[60ch] text-pewter">Add several versions of a picture and the GM can switch between them. Leave one out and the built-in art for these goods is used. Animated GIF and WebP files up to 8 MB work too.</p>
            <div className="space-y-6">
              {SLOT_IDS.map((slot) => {
                const { label, width, height } = SLOTS[slot];
                return (
                  <div key={slot} role="group" aria-label={label}>
                    <h3 className="font-medium">{label} <span className="ml-1 font-mono text-xs text-pewter">{width} × {height}</span></h3>
                    <p className="mb-2 text-pewter">{HINTS[slot]}</p>
                    <div className="flex flex-wrap items-start gap-3">
                      {pictures[slot].map((p, i) => (
                        <figure key={i} className="w-36">
                          <div className="relative">
                            <img src={p.url} alt={`${label} version ${i + 1}`} style={{ aspectRatio: width / height }} className={`w-full rounded-md ${slot === 'map' ? 'checker object-contain' : 'bg-walnut object-cover'}`} />
                            <button type="button" className="absolute right-1 top-1 rounded-full bg-espresso/85 p-1 hover:bg-crimson" aria-label={`Remove ${label} version ${i + 1}`} onClick={() => setPictures((all) => ({ ...all, [slot]: all[slot].filter((_, j) => j !== i) }))}><X size={14} /></button>
                          </div>
                          <figcaption className="mt-1 text-xs text-pewter">{i === 0 ? 'Shown first. ' : ''}{p.notes.join(' ')}</figcaption>
                        </figure>
                      ))}
                      {pictures[slot].length < MAX_VERSIONS && (
                        <label className="flex h-24 w-36 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-md border border-dashed border-cream/25 text-pewter focus-within:outline-2 focus-within:outline-brass hover:border-brass hover:text-cream">
                          <ImagePlus size={18} />{pictures[slot].length ? 'Another version' : 'Choose picture'}
                          <input
                            type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" aria-label={`Add ${label} picture`}
                            onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ''; void add(slot, files); }}
                          />
                        </label>
                      )}
                    </div>
                    {problem[slot] && <p role="alert" className="mt-2 text-crimson-light">{problem[slot]}</p>}
                  </div>
                );
              })}
            </div>
          </Step>

          <Step n={3} title="Publish to everyone">
            <label className="block">
              <span className="mb-1 block font-medium">GitHub key</span>
              <input className="field w-full max-w-sm font-mono" type="password" autoComplete="off" value={key} placeholder="github_pat_…" onChange={(e) => setKey(e.target.value)} />
            </label>
            <label className="mt-2 flex items-center gap-2">
              <input type="checkbox" className="size-4 accent-brass" checked={remember} onChange={(e) => { setRemember(e.target.checked); if (!e.target.checked) rememberKey(null); }} />
              Remember it in this browser
            </label>
            <details className="mt-3 max-w-[60ch] leading-relaxed">
              <summary className="cursor-pointer text-brass">How to get a key</summary>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-pewter">
                <li>Open <a className={link} href={KEY_PAGE} target="_blank" rel="noreferrer">GitHub’s new key page</a> and pick an expiry date.</li>
                <li>Under “Repository access”, choose “Only select repositories”, then <b className="font-medium text-cream">{REPO.name}</b>.</li>
                <li>Under “Permissions”, make sure “Contents” is there and set to “Read and write”.</li>
                <li>Generate the key and paste it here.</li>
              </ol>
              <p className="mt-2 text-pewter">The key goes only to GitHub. Treat it like a password: anyone who has it can change this repository.</p>
            </details>
            {existing && !busy && status.kind !== 'live' && <p className="mt-4 text-brass">{existing.name} is already published. Publishing now replaces it.</p>}
            <button className="btn btn-brass mt-5 !px-5 !py-2.5 !text-sm" disabled={!!missing || tooBig || !key.trim() || busy}>
              {status.kind === 'saving' ? 'Saving to GitHub…' : status.kind === 'waiting' ? 'Going live…' : existing ? 'Replace merchant' : 'Publish merchant'}
            </button>
            <p className="mt-2 text-pewter">{missing ? `Still needs ${missing}.` : tooBig ? 'The pictures are too big together for GitHub. Remove a version, or use smaller animations.' : !key.trim() && status.kind === 'idle' ? 'Paste a key to publish, or use the file below.' : ''}</p>
            <div role="status" className="mt-2 max-w-[60ch] leading-relaxed">
              {status.kind === 'waiting' && <p>Saved. {status.name} goes live in about two minutes. You can close this page.</p>}
              {status.kind === 'live' && <p className="text-sage-light">{status.name} is live. Reload your Owlbear room to see it under “Choose a merchant”.</p>}
              {status.kind === 'slow' && <p>{status.name} is saved, but isn’t live yet. See the <a className={link} href={`https://github.com/${REPO.owner}/${REPO.name}/actions`}>Actions page</a> for its progress.</p>}
              {status.kind === 'error' && <p className="text-crimson-light">{status.text}</p>}
            </div>

            <div className="mt-6 max-w-[60ch] leading-relaxed text-pewter">
              <p className="mb-2">No key? Save the merchant as a file, then drop it on <a className={link} href={UPLOAD_PAGE} target="_blank" rel="noreferrer">GitHub’s upload page</a> and commit it.</p>
              <button type="button" className="btn btn-plain" disabled={!!missing || tooBig} onClick={() => { const m = build(); download(`${m.id}.json`, 'application/json', toFile(m)); }}><Download size={15} /> Save merchant file</button>
            </div>
          </Step>
        </div>

        <aside aria-label="Preview" className="order-first mb-4 lg:order-none lg:mb-0">
          <div className="lg:sticky lg:top-6">
            <p className="mb-2 text-pewter">Preview</p>
            <div className="overflow-hidden rounded-xl border border-cream/10 bg-espresso">
              <div className="relative aspect-video">
                <img src={shown.front} alt="Stall front" className="size-full object-cover" />
                <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-espresso to-transparent" />
                <span className="absolute right-3 top-3 rounded-full bg-sage-deep px-3 py-1 text-xs font-medium text-white">Open for Business</span>
              </div>
              <div className="relative -mt-14 flex items-end gap-3 px-3 pb-3">
                <Face src={shown.portrait} alt="Merchant" className="size-24 rounded-xl border-2 border-brass/60 shadow-lg" />
                <div className="min-w-0">
                  <p className="truncate font-display text-xl font-semibold leading-tight">{name.trim() || 'Shop name'}</p>
                  <p className="mt-0.5 truncate text-xs text-pewter">{blurb.trim() || STOCKS[stock]}</p>
                </div>
              </div>
            </div>
            <div className="map-grid mt-3 hidden rounded-xl p-6 lg:block"><img src={shown.map} alt="Stall on the map" className="mx-auto max-h-40" /></div>
          </div>
        </aside>
      </form>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<Page />);
