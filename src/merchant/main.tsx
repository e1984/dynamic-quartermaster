import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { start } from './start';
import { Download, FolderInput, ImagePlus, Upload, X } from 'lucide-react';
import './studio.css';
import { Face } from '../components/ShopHeader';
import { shopKey } from '../catalog';
import { download } from '../download';
import {
  BLURB_LIMIT, checkPackage, MAX_VERSIONS, merchantId, NAME_LIMIT, PACKAGE_LIMIT, SLOT_IDS, SLOTS, STOCKS,
  type MerchantPackage, type PublishedMerchant, type Slot,
} from '../merchantPackage';
import { published } from '../published';
import type { Stock } from '../types/quartermaster';
import { ACTIONS_PAGE, ART_FOLDER, message, openMerchant, publish, publishedMerchants, REPO, toFile, untilLive, UPLOAD_PAGE } from './github';
import { KeyField, useGitHubKey } from './KeyField';
import { preparePicture, type Picture } from './picture';
import { asset, Shell } from './Shell';

type Pictures = Record<Slot, Picture[]>;
const NONE: Pictures = { front: [], portrait: [], map: [], token: [] };
const HINTS: Record<Slot, string> = {
  front: 'The shop’s banner, seen from the street.',
  portrait: 'The keeper from the waist up, facing us.',
  map: 'Seen from above, transparent background.',
  token: 'Circular, transparent. Left out, the merchant’s picture makes it.',
};
const SHAPES: Record<Slot, string> = { front: 'bg-walnut object-cover', portrait: 'bg-walnut object-cover', map: 'checker object-contain', token: 'checker object-contain p-1' };

/** `saved` is the version we are waiting to see on the public site */
type Status = { kind: 'idle' } | { kind: 'saving' } | { kind: 'waiting' | 'live' | 'slow'; id: string; saved: number; name: string } | { kind: 'error'; text: string };

function Step({ n, title, intro, children }: { n: number; title: string; intro?: string; children: ReactNode }) {
  return (
    <section className="card">
      <div className="mb-4 border-b border-line pb-3">
        <h2 className="card-title"><span className="mr-2 text-brass">{n}.</span>{title}</h2>
        {intro && <p className="mt-1 text-sm/[22px] text-pewter">{intro}</p>}
      </div>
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
  const github = useGitHubKey();
  const key = github.key;
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  useEffect(() => void publishedMerchants().then(setOthers, () => {}), []);

  const id = merchantId(name);
  const missing = id ? '' : 'a name with at least two letters or numbers';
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
    if (missing || tooBig || busy || !key.trim()) return;
    setStatus({ kind: 'saving' });
    try {
      const m = build();
      const cleanKey = key.trim();
      await publish(m, cleanKey);
      github.worked();
      const wait = { id: m.id, saved: m.saved, name: m.name };
      setStatus({ kind: 'waiting', ...wait });
      const isLive = await untilLive(async () => {
        const now = await publishedMerchants();
        const found = now.some((x) => x.id === m.id && x.saved === m.saved);
        if (found) setOthers(now);
        return found;
      });
      setStatus({ kind: isLive ? 'live' : 'slow', ...wait });
    } catch (err) {
      setStatus({ kind: 'error', text: message(err) });
    }
  }

  const saveFile = (
    <button type="button" className="action action-plain mt-auto" disabled={!!missing || tooBig} onClick={() => { const m = build(); download(`${m.id}.json`, 'application/json', toFile(m)); }}><Download size={15} className="text-brass" aria-hidden /> Save merchant file</button>
  );

  // Slots without their own picture show the built-in one, as the shop will
  const shown = useMemo(
    () => ({
      front: pictures.front[0]?.url ?? asset(`assets/stall-front/stall-front-${stock}.webp`),
      portrait: pictures.portrait[0]?.url ?? asset(`assets/portrait/portrait-${stock}.webp`),
      map: pictures.map[0]?.url ?? asset(`assets/stall-map/stall-map-${stock}.webp`),
      // Without a token picture, the merchant's own picture makes one
      token: pictures.token[0]?.url ?? null,
    }),
    [pictures, stock],
  );

  const borrowed = !pictures.front.length || !pictures.portrait.length || !pictures.map.length;

  const pictureTile = (slot: Slot) => {
    const { label, width, height } = SLOTS[slot];
    const mine = pictures[slot];
    const round = slot === 'token';
    return (
      <div key={slot} role="group" aria-label={label} className="tile flex flex-col">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-[15px]/[22px] font-semibold">{label}</h3>
          <span className="shrink-0 font-mono text-xs text-pewter">{width} × {height}</span>
        </div>
        <p className="small mb-2">{HINTS[slot]}</p>
        {mine.length > 0 && (
          <div className="mb-2 grid grid-cols-2 items-start gap-2">
            {mine.map((p, i) => (
              <figure key={i}>
                <div className="relative">
                  <img src={p.url} alt={`${label} version ${i + 1}`} style={{ aspectRatio: width / height }} className={`w-full rounded ${SHAPES[slot]}`} />
                  <button type="button" className="absolute right-1 top-1 rounded-full bg-espresso/85 p-1 hover:bg-crimson" aria-label={`Remove ${label} version ${i + 1}`} onClick={() => setPictures((all) => ({ ...all, [slot]: all[slot].filter((_, j) => j !== i) }))}><X size={14} /></button>
                </div>
                <figcaption className="small mt-1">{i === 0 ? 'Shown first. ' : ''}{p.notes.join(' ')}</figcaption>
              </figure>
            ))}
          </div>
        )}
        {mine.length < MAX_VERSIONS && (
          <div className={`mt-auto flex justify-center ${round && !mine.length ? 'rounded-md bg-walnut py-2.5' : ''}`}>
            <label className={`flex cursor-pointer flex-col items-center justify-center gap-2 border border-dashed border-line-strong bg-walnut text-xs/4 font-medium text-pewter transition-colors duration-[120ms] focus-within:outline-2 focus-within:outline-brass hover:border-brass hover:bg-oak hover:text-cream ${mine.length ? 'h-16 w-full rounded-md' : round ? 'size-28 rounded-full' : 'h-[132px] w-full rounded-md'}`}>
              <ImagePlus size={20} className="text-brass" aria-hidden />{mine.length ? 'Another version' : round ? 'Choose' : 'Choose picture'}
              <input
                type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" aria-label={`Add ${label} picture`}
                onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ''; void add(slot, files); }}
              />
            </label>
          </div>
        )}
        {problem[slot] && <p role="alert" className="mt-2 text-crimson-light">{problem[slot]}</p>}
      </div>
    );
  };

  return (
    <Shell
      page="add" title="Add a merchant"
      intro={<>Bring your own artwork. Once published, the merchant appears in everyone’s Dynamic Quartermaster. Only the owner of the <a className="link" href={`https://github.com/${REPO.owner}/${REPO.name}`}>GitHub repository</a> can publish.</>}
    >
      {github.owner && (
        <p className="mt-3 flex items-start gap-2.5 rounded-lg border border-line bg-walnut px-4 py-3 text-sm/[22px] text-pewter">
          <FolderInput size={17} className="mt-0.5 shrink-0 text-brass" aria-hidden />
          <span>Just adding more pictures for the built-in merchants? Drop a zip of them in the <a className="link" href={ART_FOLDER} target="_blank" rel="noreferrer">art folder on GitHub</a>. The names to use are listed there.</span>
        </p>
      )}

      <form onSubmit={submit} className="mt-6 grid items-start gap-x-8 gap-y-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <Step n={1} title="Who are they?">
            <div className="grid gap-4 sm:grid-cols-2">
              {others.length > 0 && (
                <label className="block sm:col-span-2 sm:max-w-md">
                  <span className="label mb-1 block">Start from</span>
                  <select className="input" value={opened ?? ''} onChange={(e) => void open(e.target.value)}>
                    <option value="">A new merchant</option>
                    {others.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                  </select>
                  {openError && <span role="alert" className="mt-1 block text-crimson-light">{openError}</span>}
                </label>
              )}
              <label className="block sm:col-span-2 sm:max-w-md">
                <span className="label mb-1 block">Shop name</span>
                <input className="input" value={name} maxLength={NAME_LIMIT} placeholder="Moss & Moth" onChange={(e) => setName(e.target.value)} />
              </label>
              <label className="block">
                <span className="label mb-1 block">What they sell</span>
                <select className="input h-10" value={stock} onChange={(e) => setStock(e.target.value as Stock)}>
                  {Object.entries(STOCKS).map(([k, text]) => <option key={k} value={k}>{text}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="label mb-1 block">Line under the name</span>
                <input className="input" value={blurb} maxLength={BLURB_LIMIT} placeholder={STOCKS[stock]} onChange={(e) => setBlurb(e.target.value)} />
              </label>
            </div>
            {opened && id !== opened && <p className="mt-3 text-sm/[22px] text-pewter">A new name makes a second merchant. To change a name, or remove a merchant, use <a className="link" href={asset('manage-merchants.html')}>Manage merchants</a>.</p>}
          </Step>

          <Step n={2} title="Artwork" intro="All of it is optional. The built-in art for these goods fills in for anything you leave out, and you can add your own later. Add several versions of a picture and the GM can switch between them. Animated GIF and WebP files up to 8 MB work too.">
            <div className="grid gap-4 sm:grid-cols-2">{SLOT_IDS.map(pictureTile)}</div>
          </Step>

          {github.owner ? (
            <Step n={3} title="Publish to everyone">
              <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_232px]">
                <div>
                  <KeyField key_={github} />
                  {existing && !busy && status.kind !== 'live' && <p className="mt-3 text-brass">{existing.name} is already published. Publishing now replaces it.</p>}
                  {id && published.catalog.changes[shopKey(id)]?.removed && <p className="mt-3 text-brass">This merchant is removed from the shop for now. Put it back on <a className="link" href={asset('manage-merchants.html')}>Manage merchants</a>, or nobody will see it.</p>}
                  <button className="action action-main mt-4" disabled={!!missing || tooBig || !key.trim() || busy}>
                    <Upload size={16} aria-hidden />{status.kind === 'saving' ? 'Saving to GitHub…' : status.kind === 'waiting' ? 'Going live…' : existing ? 'Replace merchant' : 'Publish merchant'}
                  </button>
                  <p className="small mt-2">{missing ? `Still needs ${missing}.` : tooBig ? 'The pictures are too big together for GitHub. Remove a version, or use smaller animations.' : !key.trim() && status.kind === 'idle' ? 'Paste a key to publish, or save a file instead.' : ''}</p>
                  <div role="status" className="mt-2 text-sm/[22px]">
                    {status.kind === 'waiting' && <p>Saved. {status.name} goes live in about two minutes. You can close this page.</p>}
                    {status.kind === 'live' && <p className="text-sage-light">{status.name} is live. Reload your Owlbear room to see it under “Choose a merchant”.</p>}
                    {status.kind === 'slow' && <p>{status.name} is saved, but isn’t live yet. See the <a className="link" href={ACTIONS_PAGE}>Actions page</a> for its progress.</p>}
                    {status.kind === 'error' && <p className="text-crimson-light">{status.text}</p>}
                  </div>
                </div>
                <div className="tile flex flex-col self-start !p-4 sm:min-h-[228px]">
                  <h3 className="text-[15px]/[22px] font-semibold">No key?</h3>
                  <p className="mb-4 mt-1 text-sm/[22px] text-pewter">Save the merchant as a file, then drop it on <a className="link" href={UPLOAD_PAGE} target="_blank" rel="noreferrer">GitHub’s upload page</a> and commit it.</p>
                  {saveFile}
                </div>
              </div>
            </Step>
          ) : (
            <Step n={3} title="Save it">
              <p className="mb-4 max-w-[60ch] text-sm/[22px] text-pewter">Save the merchant as a file and send it to the owner of the <a className="link" href={`https://github.com/${REPO.owner}/${REPO.name}`}>GitHub repository</a>, who can publish it for everyone.</p>
              {saveFile}
              {missing && <p className="small mt-2">Still needs {missing}.</p>}
              {tooBig && <p className="small mt-2">The pictures are too big together. Remove a version, or use smaller animations.</p>}
            </Step>
          )}
        </div>

        <aside aria-label="Preview" className="order-first space-y-3 lg:sticky lg:top-6 lg:order-none">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="label text-pewter">Live shop preview</p>
              {borrowed && <p className="text-xs/4 font-medium text-brass">Built-in art fallback</p>}
            </div>
            <div className="overflow-hidden rounded-xl border border-line-strong bg-espresso shadow-lg">
              <div className="relative aspect-video">
                <img src={shown.front} alt="Stall front" className="size-full object-cover" />
                <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-espresso to-transparent" />
                <span className="absolute right-3 top-3 rounded-full bg-sage-deep px-3 py-1 text-xs/4 font-semibold text-white shadow">Open for Business</span>
              </div>
              <div className="relative -mt-20 flex items-end gap-3 px-3 pb-3">
                <Face src={shown.portrait} alt="Merchant" className="size-32 rounded-xl border-2 border-brass shadow-lg" />
                <div className="min-w-0 pb-1">
                  <p className="truncate font-display text-xl/7 font-semibold tracking-[0.02em]">{name.trim() || 'Shop name'}</p>
                  <p className="small mt-1 truncate">{blurb.trim() || STOCKS[stock]}</p>
                </div>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-[1fr_112px] gap-3">
            <div>
              <p className="small mb-1">Map stall preview</p>
              <div className="map-grid flex h-40 items-center justify-center rounded-xl border border-line p-4"><img src={shown.map} alt="Stall on the map" className="max-h-32 max-w-full" /></div>
            </div>
            <div>
              <p className="small mb-1">Token</p>
              <div className="map-grid flex h-40 flex-col items-center justify-center gap-1 rounded-xl border border-line p-2">
                {shown.token ? <img src={shown.token} alt="Token on the map" className="size-20" /> : <Face src={shown.portrait} alt="Token on the map" className="size-20 rounded-full border-2 border-brass shadow-md" />}
                <span className="w-full truncate text-center text-xs/4 font-medium">{name.trim() || 'Shop name'}</span>
              </div>
            </div>
          </div>
        </aside>
      </form>
    </Shell>
  );
}

start(<Page />);
