import { useEffect, useState, type KeyboardEvent } from 'react';
import { start } from './start';
import { Crop as CropIcon, Download, Layers, Save, Trash2, Undo2 } from 'lucide-react';
import './studio.css';
import { ORIGINALS } from '../api/presets';
import { moves, ownPictures, pictureKey, pictureUrl, thumbUrl, versionOf, type Family } from '../art';
import { changedKeys, merge, shopKey, withChange, type Catalog } from '../catalog';
import { Face } from '../components/ShopHeader';
import { USUAL, type Crop } from '../crop';
import { download } from '../download';
import { NAME_LIMIT } from '../merchantPackage';
import { published } from '../published';
import { ACTIONS_PAGE, message, publishCatalog, publishedCatalog, REPO, savedCatalog, untilLive, UPLOAD_PAGE } from './github';
import { CropModal } from './CropModal';
import { KeyInput, KeySteps, useGitHubKey } from './KeyField';
import { Shell } from './Shell';

type Status = { kind: 'idle' | 'saving' | 'file' | 'waiting' | 'live' | 'slow' } | { kind: 'error'; text: string };
const SHARED = 'shared';
const FAMILIES: Record<Family, { title: string; one: string; shape: string }> = {
  portrait: { title: 'Merchant', one: 'Merchant', shape: 'aspect-square object-cover' },
  front: { title: 'Stall', one: 'Stall', shape: 'aspect-video object-cover' },
  map: { title: 'Stall on map', one: 'Map stall', shape: 'aspect-[3/2] checker object-contain' },
  token: { title: 'Token', one: 'Token', shape: 'aspect-square checker object-contain p-2' },
  closed: { title: 'Closed stall', one: 'Closed stall', shape: 'aspect-video object-cover' },
  card: { title: 'Item card', one: 'Item card', shape: 'aspect-[5/7] checker object-contain' },
};

function Page() {
  // The published changes show at once; the latest ones from GitHub follow
  const [base, setBase] = useState<Catalog>(published.catalog);
  const [draft, setDraft] = useState<Catalog>(published.catalog);
  const [loaded, setLoaded] = useState<'loading' | 'yes' | 'no'>('loading');
  const [shop, setShop] = useState<string>(ORIGINALS[0].id);
  const [tab, setTab] = useState<Family>('portrait');
  const [showSteps, setShowSteps] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const [cropping, setCropping] = useState<{ key: string; name: string; label: string } | null>(null);
  const github = useGitHubKey();
  useEffect(() => {
    savedCatalog().then(({ catalog }) => {
      const latest = catalog.saved > published.catalog.saved ? catalog : published.catalog;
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

  const families: Family[] = chosen ? ['portrait', 'front', 'map', 'token'] : ['closed', 'card'];
  const shown = families.includes(tab) ? tab : families[0];
  const own = (family: Family) => ownPictures(family, chosen?.id ?? '');
  const left = (family: Family) => own(family).filter((n) => !removed(pictureKey(family, n))).length;
  /** Merchants without a token picture get one made from each merchant picture */
  const madeTokens = shown === 'token' ? own('portrait').filter((n) => !removed(pictureKey('portrait', n))) : [];
  const countOf = (family: Family) => {
    if (family === 'token') return left('token') + left('portrait');
    return left(family) === own(family).length ? left(family) : `${left(family)} of ${own(family).length}`;
  };
  const cropButton = (key: string, name: string, label: string) => (
    <button className={`action-icon ${draft.changes[key]?.crop ? '!text-brass' : ''}`} disabled={busy} title="Crop" aria-label={`Crop ${label}`} onClick={() => setCropping({ key, name, label })}><CropIcon size={15} /></button>
  );
  const moveTab = (e: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = families[(families.indexOf(shown) + step + families.length) % families.length];
    setTab(next);
    document.getElementById(`tab-${next}`)?.focus();
  };

  const pictures = (family: Family) => {
    const { one, shape } = FAMILIES[family];
    return own(family).map((name) => {
      const key = pictureKey(family, name);
      const gone = removed(key);
      const label = `${one} version ${versionOf(name)}`;
      const last = !gone && left(family) === 1 && isBuiltIn && family !== 'token';
      return (
        <article key={key} role="group" aria-label={label} className="rounded-lg border border-line bg-walnut p-2">
          <div className="relative overflow-hidden rounded bg-oak">
            <img src={thumbUrl(family, name)} alt="" loading="lazy" className={`w-full ${shape} ${gone ? 'opacity-25 grayscale' : ''}`} />
            {gone && <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center font-medium">Removed</span>}
            {!gone && moves(family, name) && <span className="absolute right-1 top-1 rounded bg-espresso/85 px-1.5 py-0.5 text-[10px] font-medium">Animated</span>}
          </div>
          <div className="mt-2 flex items-center gap-1">
            <input
              className="input-small" aria-label={`Name for ${label}`} placeholder={`Version ${versionOf(name)}`} maxLength={NAME_LIMIT}
              disabled={busy} value={draft.changes[key]?.name ?? ''} onChange={(e) => edit(key, { name: e.target.value.trimStart() })}
            />
            {family === 'portrait' && !gone && cropButton(key, name, label)}
            <button
              className="action-icon" disabled={busy || last} title={last ? 'The last one stays' : gone ? 'Put back' : 'Remove'}
              aria-label={`${gone ? 'Put back' : 'Remove'} ${label}`} onClick={() => edit(key, { removed: !gone })}
            >
              {gone ? <Undo2 size={15} /> : <Trash2 size={15} />}
            </button>
          </div>
        </article>
      );
    });
  };

  const item = (id: string) => `flex w-full items-center gap-2 rounded-lg border p-2 text-left transition-colors duration-[120ms] ${shop === id ? 'border-brass bg-walnut text-cream' : 'border-transparent text-pewter hover:bg-walnut hover:text-cream'}`;
  const gone = chosen && removed(shopKey(chosen.id));
  const lastShop = !gone && ORIGINALS.filter((o) => !removed(shopKey(o.id))).length === 1;
  const saveNote = {
    idle: null, saving: null,
    file: <p>File saved as catalog.json. {github.owner ? 'Changes go live about two minutes after you commit it on GitHub.' : 'Nothing changes until the owner adds it on GitHub.'}</p>,
    waiting: <p>Saved. Changes go live in about two minutes. You can close this page.</p>,
    live: <p className="text-sage-light">Changes are live. Reload your Owlbear room to see them.</p>,
    slow: <p>Saved, but not live yet. See the <a className="link" href={ACTIONS_PAGE}>Actions page</a> for its progress.</p>,
    error: <p className="text-crimson-light">{status.kind === 'error' && status.text}</p>,
  }[status.kind];

  const saveBar = (
    <section aria-label="Save for everyone" className="z-20 border-t border-line-strong bg-oak shadow-[0_-4px_16px_#0004] md:sticky md:bottom-0">
      <div className="mx-auto max-w-[1024px] space-y-3 px-6 py-3 max-sm:px-4">
        {github.owner && showSteps && <div id="key-steps" className="tile"><KeySteps key_={github} /></div>}
        <div role="status" className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-sm/[22px] ${unsaved || saveNote ? '' : 'hidden'}`}>
          {unsaved && <p>{count} {count === 1 ? 'change' : 'changes'} not saved</p>}
          {unsaved && <button className="link" disabled={busy} onClick={() => { setDraft(base); setStatus({ kind: 'idle' }); }}>Undo all</button>}
          {saveNote}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <button className="action action-plain !bg-walnut" disabled={!count || busy} onClick={() => { download('catalog.json', 'application/json', JSON.stringify(merge(base, draft, base))); setStatus({ kind: 'file' }); }}><Download size={15} className="text-brass" aria-hidden /> Save changes file</button>
            {github.owner
              ? <p className="small max-w-[210px]">No key? Drop the file on <a className="link" href={UPLOAD_PAGE} target="_blank" rel="noreferrer">GitHub’s upload page</a>, then commit it.</p>
              : <p className="small">Send the file to the owner, who can make the changes live.</p>}
          </div>
          {github.owner && (
            <form className="flex flex-wrap items-center gap-3" onSubmit={(e) => { e.preventDefault(); if (count && github.key.trim() && !busy) void save(); }}>
              <button type="button" className="link text-xs/4 font-medium" aria-expanded={showSteps} aria-controls="key-steps" onClick={() => setShowSteps(!showSteps)}>About the key</button>
              <span className="w-52"><KeyInput key_={github} label="GitHub key" /></span>
              <label className="flex items-center gap-1.5 text-xs/4 font-medium" title="Remember the key in this browser">
                <input type="checkbox" className="tick" checked={github.remember} onChange={(e) => github.setRemember(e.target.checked)} />Remember
              </label>
              <button className="action action-main" disabled={!count || !github.key.trim() || busy}><Save size={16} aria-hidden />{status.kind === 'saving' ? 'Saving to GitHub…' : 'Save changes'}</button>
            </form>
          )}
        </div>
      </div>
    </section>
  );

  return (
    <Shell
      page="manage" title="Manage merchants" footer={saveBar}
      intro={<>Remove or rename shops and their pictures for everyone, and choose how merchants are cropped. Nothing is deleted, so you can put anything back. Only the owner of the <a className="link" href={`https://github.com/${REPO.owner}/${REPO.name}`}>GitHub repository</a> can save changes.</>}
    >
      {loaded === 'no' && <p role="alert" className="mt-4 max-w-[65ch] text-crimson-light">GitHub can’t be reached to check for newer changes. Reload the page in a minute before you change anything.</p>}

      <div className="mt-6 grid items-start gap-6 border-t border-line pt-6 md:grid-cols-[230px_minmax(0,1fr)]">
        <nav aria-label="Shops" className="md:sticky md:top-6">
          <p className="small mb-2 uppercase tracking-wider">Shops</p>
          <ul className="grid grid-cols-2 gap-1 md:grid-cols-1">
            {ORIGINALS.map((o) => {
              const face = faceOf(o.id, o.stock);
              const out = removed(shopKey(o.id));
              return (
                <li key={o.id}>
                  <button className={item(o.id)} aria-current={shop === o.id} onClick={() => setShop(o.id)}>
                    {face && <Face {...face} alt="" className={`size-9 rounded ${out ? 'opacity-30 grayscale' : ''}`} />}
                    <span className="label min-w-0"><span className={`block truncate ${out ? 'line-through' : ''}`}>{nameOf(o.id)}</span>{out && <span className="small block">Removed</span>}</span>
                  </button>
                </li>
              );
            })}
            <li className="col-span-2 mt-1 border-t border-line pt-2 md:col-span-1">
              <button className={item(SHARED)} aria-current={shop === SHARED} onClick={() => setShop(SHARED)}>
                <span className="flex size-9 shrink-0 items-center justify-center rounded bg-oak"><Layers size={17} aria-hidden /></span>
                <span className="text-xs/4 font-medium">Closed stalls &amp; item cards</span>
              </button>
            </li>
          </ul>
        </nav>

        <div className="min-w-0 space-y-6">
          <section className="card">
            {chosen ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="max-w-[60ch] flex-1 basis-64">
                    <h2 className="font-display text-xl/7 font-semibold tracking-[0.02em]">{nameOf(chosen.id)}</h2>
                    <p className="small mt-1">
                      {gone ? 'GMs can’t choose this shop. Where it’s already set up, it keeps running until the GM picks another. Other shops can still borrow its pictures.'
                        : lastShop ? 'This is the only shop left, so it stays.' : 'Leave a name empty to use the original. Picture names show under Customize look.'}
                    </p>
                  </div>
                  <button className={`action ${gone ? 'action-plain' : 'action-danger'}`} disabled={busy || lastShop} onClick={() => edit(shopKey(chosen.id), { removed: !gone })}>
                    {gone ? <><Undo2 size={15} aria-hidden /> Put shop back</> : <><Trash2 size={15} aria-hidden /> Remove shop</>}
                  </button>
                </div>
                <label className="mt-4 block max-w-sm">
                  <span className="label mb-1 block">Shop name</span>
                  <input
                    className="input" maxLength={NAME_LIMIT} placeholder={chosen.label} disabled={busy} value={draft.changes[shopKey(chosen.id)]?.name ?? ''}
                    onChange={(e) => edit(shopKey(chosen.id), { name: e.target.value.trimStart() })}
                  />
                </label>
              </>
            ) : (
              <>
                <h2 className="font-display text-xl/7 font-semibold tracking-[0.02em]">Closed stalls &amp; item cards</h2>
                <p className="small mt-1">Every shop uses these.</p>
              </>
            )}
          </section>

          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div role="tablist" aria-label="Artwork" className="flex flex-wrap gap-1 rounded-lg border border-line bg-walnut p-1" onKeyDown={moveTab}>
                {families.map((f) => (
                  <button
                    key={f} id={`tab-${f}`} role="tab" aria-selected={f === shown} aria-controls="pictures" tabIndex={f === shown ? 0 : -1} onClick={() => setTab(f)}
                    className={`label rounded border px-3 py-1 transition-colors duration-[120ms] ${f === shown ? 'border-brass bg-oak text-brass' : 'border-transparent text-pewter hover:text-cream'}`}
                  >
                    {FAMILIES[f].title} ({countOf(f)})
                  </button>
                ))}
              </div>
              <p className="small">Save with the bar at the bottom</p>
            </div>
            <div role="tabpanel" id="pictures" aria-labelledby={`tab-${shown}`}>
              {shown === 'token' && (
                <p className="mb-3 max-w-[65ch] text-sm/[22px] text-pewter">
                  Drag a merchant from the shop onto the map to place its token. These are made from the merchant pictures, so cropping one here also changes how the shop shows it.
                  {own('token').length > 0 && ' A token picture of its own is used first.'}
                </p>
              )}
              {own(shown).length === 0 && shown !== 'token' && <p className="text-pewter">None of its own, so it borrows one.</p>}
              <div className={`grid grid-cols-2 gap-3 ${shown === 'portrait' || shown === 'token' || shown === 'card' ? 'sm:grid-cols-4' : 'sm:grid-cols-3'}`}>
                {pictures(shown)}
                {madeTokens.map((name) => {
                  const key = pictureKey('portrait', name);
                  const label = `Merchant version ${versionOf(name)}`;
                  return (
                    <article key={key} role="group" aria-label={`Token from ${label}`} className="rounded-lg border border-line bg-walnut p-2">
                      <div className="checker rounded p-2"><Face src={thumbUrl('portrait', name)} crop={draft.changes[key]?.crop} alt="" className="aspect-square w-full rounded-full border-2 border-brass" /></div>
                      <div className="mt-2 flex items-center justify-between gap-1">
                        <span className="small min-w-0 truncate">{draft.changes[key]?.name || `From version ${versionOf(name)}`}</span>
                        {cropButton(key, name, label)}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {cropping && (
        <CropModal key={cropping.key} src={pictureUrl('portrait', cropping.name)} title={cropping.label.toLowerCase()} crop={draft.changes[cropping.key]?.crop ?? USUAL} onDone={(crop) => edit(cropping.key, { crop })} onClose={() => setCropping(null)} />
      )}
    </Shell>
  );
}

start(<Page />);
