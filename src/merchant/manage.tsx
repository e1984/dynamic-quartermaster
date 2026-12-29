import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Crop as CropIcon, Download, Plus, Trash2, Undo2 } from 'lucide-react';
import '@fontsource/cinzel/600.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/jetbrains-mono/500.css';
import '../index.css';
import { ORIGINALS } from '../api/presets';
import { moves, ownPictures, pictureKey, pictureUrl, thumbUrl, versionOf, type Family } from '../art';
import { changedKeys, merge, shopKey, withChange, type Catalog } from '../catalog';
import { Face } from '../components/ShopHeader';
import { USUAL, type Crop } from '../crop';
import { download } from '../download';
import { NAME_LIMIT } from '../merchantPackage';
import { ACTIONS_PAGE, message, publishCatalog, publishedCatalog, REPO, savedCatalog, untilLive, UPLOAD_PAGE } from './github';
import { CropModal } from './CropModal';
import { KeyField, link, useGitHubKey } from './KeyField';

type Status = { kind: 'idle' | 'saving' | 'file' | 'waiting' | 'live' | 'slow' } | { kind: 'error'; text: string };
const SHARED = 'shared';
const FAMILIES: Record<Family, { title: string; one: string; shape: string }> = {
  portrait: { title: 'Merchant', one: 'Merchant', shape: 'aspect-square object-cover' },
  front: { title: 'Stall', one: 'Stall', shape: 'aspect-video object-cover' },
  map: { title: 'Stall on the map', one: 'Map stall', shape: 'aspect-[3/2] checker object-contain' },
  closed: { title: 'Closed stall', one: 'Closed stall', shape: 'aspect-video object-cover' },
  card: { title: 'Item card', one: 'Item card', shape: 'aspect-[5/7] checker object-contain' },
};

function Page() {
  // The published changes show at once; the latest ones from GitHub follow
  const [base, setBase] = useState<Catalog>(__CATALOG__);
  const [draft, setDraft] = useState<Catalog>(__CATALOG__);
  const [loaded, setLoaded] = useState<'loading' | 'yes' | 'no'>('loading');
  const [shop, setShop] = useState<string>(ORIGINALS[0].id);
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const [cropping, setCropping] = useState<{ key: string; name: string; label: string } | null>(null);
  const github = useGitHubKey();
  useEffect(() => {
    savedCatalog().then(({ catalog }) => {
      const latest = catalog.saved > __CATALOG__.saved ? catalog : __CATALOG__;
      setBase(latest);
      setDraft(latest);
      setLoaded('yes');
    }, () => setLoaded('no'));
  }, []);

  const count = changedKeys(base, draft).length;
  const unsaved = count > 0 && status.kind !== 'file';
  useEffect(() => {
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener('beforeunload', warn);
    return () => removeEventListener('beforeunload', warn);
  }, [unsaved]);

  const busy = loaded === 'loading' || status.kind === 'saving';
  const removed = (key: string) => draft.changes[key]?.removed === true;
  const edit = (key: string, change: { removed?: boolean; name?: string; crop?: Crop }) => {
    setDraft((d) => withChange(d, key, change));
    if (status.kind !== 'waiting') setStatus({ kind: 'idle' });
  };
  const nameOf = (id: string) => draft.changes[shopKey(id)]?.name || ORIGINALS.find((o) => o.id === id)!.label;
  const chosen = ORIGINALS.find((o) => o.id === shop);
  const isBuiltIn = !shop.startsWith('m-');
  const faceOf = (id: string, stock: string) => {
    const own = ownPictures('portrait', id);
    const name = own.find((n) => !removed(pictureKey('portrait', n))) ?? ownPictures('portrait', stock)[0];
    return name === undefined ? null : { src: thumbUrl('portrait', name), crop: draft.changes[pictureKey('portrait', name)]?.crop };
  };

  async function save() {
    setStatus({ kind: 'saving' });
    try {
      const next = await publishCatalog(base, draft, github.key.trim());
      github.worked();
      setBase(next);
      setDraft(next);
      setStatus({ kind: 'waiting' });
      const isLive = await untilLive(async () => ((await publishedCatalog())?.saved ?? 0) >= next.saved);
      setStatus((s) => (s.kind === 'waiting' ? { kind: isLive ? 'live' : 'slow' } : s));
    } catch (e) {
      setStatus({ kind: 'error', text: message(e) });
    }
  }

  const pictures = (family: Family) => {
    const { title, one, shape } = FAMILIES[family];
    const all = ownPictures(family, chosen?.id ?? '');
    const left = all.filter((n) => !removed(pictureKey(family, n))).length;
    return (
      <section key={family} aria-label={title} className="mt-7">
        <h3 className="font-medium">{title} <span className="ml-1 text-pewter">{left === all.length ? all.length : `${left} of ${all.length}`}</span></h3>
        {all.length === 0 && <p className="mt-1 text-pewter">None of its own, so it borrows one.</p>}
        <div className={`mt-2 grid gap-3 ${family === 'portrait' || family === 'card' ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2 sm:grid-cols-3'}`}>
          {all.map((name) => {
            const key = pictureKey(family, name);
            const gone = removed(key);
            const label = `${one} version ${versionOf(name)}`;
            const last = !gone && left === 1 && isBuiltIn;
            return (
              <figure key={key} role="group" aria-label={label}>
                <div className="relative overflow-hidden rounded-md bg-walnut">
                  <img src={thumbUrl(family, name)} alt="" loading="lazy" className={`w-full ${shape} ${gone ? 'opacity-25 grayscale' : ''}`} />
                  {gone && <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center font-medium">Removed</span>}
                  {!gone && moves(family, name) && <span className="absolute right-1 top-1 rounded bg-espresso/85 px-1.5 py-0.5 text-[10px] font-medium">Animated</span>}
                </div>
                <div className="mt-1.5 flex items-center gap-1">
                  <input
                    className="field min-w-0 flex-1 !px-2 !py-1" aria-label={`Name for ${label}`} placeholder={`Version ${versionOf(name)}`} maxLength={NAME_LIMIT}
                    disabled={busy} value={draft.changes[key]?.name ?? ''} onChange={(e) => edit(key, { name: e.target.value.trimStart() })}
                  />
                  {family === 'portrait' && !gone && (
                    <button className={`btn-icon shrink-0 ${draft.changes[key]?.crop ? '!text-brass' : ''}`} disabled={busy} title="Crop" aria-label={`Crop ${label}`} onClick={() => setCropping({ key, name, label })}><CropIcon size={16} /></button>
                  )}
                  <button
                    className="btn-icon shrink-0" disabled={busy || last} title={last ? 'The last one stays' : gone ? 'Put back' : 'Remove'}
                    aria-label={`${gone ? 'Put back' : 'Remove'} ${label}`} onClick={() => edit(key, { removed: !gone })}
                  >
                    {gone ? <Undo2 size={16} /> : <Trash2 size={16} />}
                  </button>
                </div>
              </figure>
            );
          })}
        </div>
      </section>
    );
  };

  const item = (id: string) => `flex w-full items-center gap-2.5 rounded-md border px-2 py-1.5 text-left ${shop === id ? 'border-brass bg-walnut' : 'border-transparent hover:bg-walnut'}`;
  const gone = chosen && removed(shopKey(chosen.id));
  const lastShop = !gone && ORIGINALS.filter((o) => !removed(shopKey(o.id))).length === 1;
  return (
    <main className="mx-auto max-w-5xl px-5 pb-20 pt-10">
      <h1 className="font-display text-3xl font-semibold text-brass">Manage merchants</h1>
      <p className="mt-2 max-w-[60ch] text-[15px] leading-relaxed text-pewter">
        Remove or rename shops and their pictures for everyone, and choose how merchants are cropped. Nothing is deleted, so you can put anything back. Only the owner of the{' '}
        <a className={link} href={`https://github.com/${REPO.owner}/${REPO.name}`}>GitHub repository</a> can save changes.
      </p>
      <a className="btn btn-plain mt-4" href={`${import.meta.env.BASE_URL}new-merchant.html`}><Plus size={15} /> Add a merchant</a>
      {loaded === 'no' && <p role="alert" className="mt-4 max-w-[60ch] text-crimson-light">GitHub can’t be reached to check for newer changes. Reload the page in a minute before you change anything.</p>}

      <div className="mt-8 grid gap-x-10 gap-y-6 border-t border-cream/10 pt-7 md:grid-cols-[220px_1fr]">
        <nav aria-label="Shops">
          <ul className="grid grid-cols-2 gap-1 md:sticky md:top-6 md:grid-cols-1">
            {ORIGINALS.map((o) => {
              const face = faceOf(o.id, o.stock);
              const out = removed(shopKey(o.id));
              return (
                <li key={o.id}>
                  <button className={item(o.id)} aria-current={shop === o.id} onClick={() => setShop(o.id)}>
                    {face && <Face {...face} alt="" className={`size-9 rounded-md ${out ? 'opacity-30 grayscale' : ''}`} />}
                    <span className="min-w-0"><span className={`block truncate ${out ? 'text-pewter line-through' : ''}`}>{nameOf(o.id)}</span>{out && <span className="block text-xs text-pewter">Removed</span>}</span>
                  </button>
                </li>
              );
            })}
            <li><button className={item(SHARED)} aria-current={shop === SHARED} onClick={() => setShop(SHARED)}>Closed stalls and item cards</button></li>
          </ul>
        </nav>

        <div className="min-w-0">
          {chosen ? (
            <>
              <h2 className="font-display text-xl font-semibold">{nameOf(chosen.id)}</h2>
              <div className="mt-3 flex flex-wrap items-end gap-2">
                <label className="block w-full max-w-xs">
                  <span className="mb-1 block font-medium">Shop name</span>
                  <input
                    className="field w-full" maxLength={NAME_LIMIT} placeholder={chosen.label} disabled={busy} value={draft.changes[shopKey(chosen.id)]?.name ?? ''}
                    onChange={(e) => edit(shopKey(chosen.id), { name: e.target.value.trimStart() })}
                  />
                </label>
                <button className="btn btn-plain" disabled={busy || lastShop} onClick={() => edit(shopKey(chosen.id), { removed: !gone })}>
                  {gone ? <><Undo2 size={15} /> Put shop back</> : <><Trash2 size={15} /> Remove shop</>}
                </button>
              </div>
              <p className="mt-2 max-w-[60ch] text-pewter">
                {gone ? 'GMs can’t choose this shop. Where it’s already set up, it keeps running until the GM picks another. Other shops can still borrow its pictures.'
                  : lastShop ? 'This is the only shop left, so it stays.' : 'Leave a name empty to use the original. Picture names show under Customize look.'}
              </p>
              {(['portrait', 'front', 'map'] as const).map(pictures)}
            </>
          ) : (
            <>
              <h2 className="font-display text-xl font-semibold">Closed stalls and item cards</h2>
              <p className="mt-2 text-pewter">Every shop uses these.</p>
              {(['closed', 'card'] as const).map(pictures)}
            </>
          )}
        </div>
      </div>

      <section aria-label="Save" className="mt-10 border-t border-cream/10 pt-7">
        <h2 className="mb-4 font-display text-lg font-semibold">Save for everyone</h2>
        <div className="grid gap-x-10 gap-y-8 md:grid-cols-2">
          <div className="leading-relaxed">
            <h3 className="mb-2 font-medium">Without a key</h3>
            <ol className="mb-3 list-decimal space-y-1 pl-5 text-pewter">
              <li>Save the changes file.</li>
              <li>Drop it on <a className={link} href={UPLOAD_PAGE} target="_blank" rel="noreferrer">GitHub’s upload page</a>, then click “Commit changes” there.</li>
            </ol>
            <button className="btn btn-plain" disabled={!count || busy} onClick={() => { download('catalog.json', 'application/json', JSON.stringify(merge(base, draft, base))); setStatus({ kind: 'file' }); }}><Download size={15} /> Save changes file</button>
          </div>
          <form onSubmit={(e) => { e.preventDefault(); if (count && github.key.trim() && !busy) void save(); }}>
            <h3 className="mb-2 font-medium">With a key</h3>
            <KeyField key_={github} />
            <button className="btn btn-brass mt-5 !px-5 !py-2.5 !text-sm" disabled={!count || !github.key.trim() || busy}>{status.kind === 'saving' ? 'Saving to GitHub…' : 'Save changes'}</button>
          </form>
        </div>
        <div role="status" className="mt-4 max-w-[60ch] leading-relaxed">
          {status.kind === 'file' && <p>File saved as catalog.json. Changes go live about two minutes after you commit it on GitHub.</p>}
          {status.kind === 'waiting' && <p>Saved. Changes go live in about two minutes. You can close this page.</p>}
          {status.kind === 'live' && <p className="text-sage-light">Changes are live. Reload your Owlbear room to see them.</p>}
          {status.kind === 'slow' && <p>Saved, but not live yet. See the <a className={link} href={ACTIONS_PAGE}>Actions page</a> for its progress.</p>}
          {status.kind === 'error' && <p className="text-crimson-light">{status.text}</p>}
        </div>
      </section>

      {cropping && (
        <CropModal key={cropping.key} src={pictureUrl('portrait', cropping.name)} title={cropping.label.toLowerCase()} crop={draft.changes[cropping.key]?.crop ?? USUAL} onDone={(crop) => edit(cropping.key, { crop })} onClose={() => setCropping(null)} />
      )}
      {unsaved && (
        <div className="fixed inset-x-0 bottom-0 border-t border-brass/40 bg-walnut">
          <div className="mx-auto flex max-w-5xl items-center gap-3 px-5 py-2.5">
            <p className="flex-1">{count} {count === 1 ? 'change' : 'changes'} not saved</p>
            <button className="btn btn-plain" disabled={busy} onClick={() => setDraft(base)}>Undo all</button>
            <button className="btn btn-brass" onClick={() => document.querySelector('[aria-label="Save"]')?.scrollIntoView({ behavior: 'smooth' })}>Save…</button>
          </div>
        </div>
      )}
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<Page />);
