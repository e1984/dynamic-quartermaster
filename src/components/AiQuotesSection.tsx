import { useState, type FormEvent } from 'react';
import { aiSettings, checkKey, KEY_PAGE, saveAiSettings } from '../ai/quoteWriter';

/** Turn on quotes written by Claude with the GM's own key. */
export function AiQuotesSection() {
  const [settings, setSettings] = useState(aiSettings);
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const save = (s: typeof settings) => { saveAiSettings(s); setSettings(s); };

  async function turnOn(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      save(await checkKey(key.trim()));
      setKey('');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="border-t border-cream/10 pt-3">
      <h3 className="text-[13px] font-medium">AI quotes</h3>
      {settings ? (
        <>
          <p className="mt-1 text-xs leading-relaxed text-pewter">On. In the party's pack, choose “AI quote” to drop a card with a freshly written quote. Each request is billed to your Anthropic account and brings about six quotes. The spares go on that item's next cards for free.</p>
          <div className="mt-2 flex gap-2">
            <select
              aria-label="Claude model" className="field min-w-0 flex-1 !bg-espresso" value={settings.writer.id}
              onChange={(e) => save({ ...settings, writer: settings.writers.find((w) => w.id === e.target.value)! })}
            >
              {settings.writers.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
            <button className="btn btn-plain" onClick={() => save(null)}>Forget key</button>
          </div>
        </>
      ) : (
        <form onSubmit={turnOn}>
          <p className="mt-1 text-xs leading-relaxed text-pewter">
            Have Claude write new quotes for item cards. It needs your own <a className="text-brass underline underline-offset-2" href={KEY_PAGE} target="_blank" rel="noreferrer">Anthropic API key</a> with credit on it.
          </p>
          <div className="mt-2 flex gap-2">
            <input aria-label="Anthropic API key" type="password" autoComplete="off" className="field min-w-0 flex-1 !bg-espresso font-mono" placeholder="sk-ant-…" value={key} onChange={(e) => setKey(e.target.value)} />
            <button className="btn btn-plain" disabled={busy || !key.trim()}>{busy ? 'Checking…' : 'Turn on'}</button>
          </div>
          {error && <p role="alert" className="mt-2 text-xs text-crimson-light">{error}</p>}
          <p className="mt-2 text-xs leading-relaxed text-pewter">The key is saved in this browser only. Players never see it.</p>
        </form>
      )}
    </div>
  );
}
