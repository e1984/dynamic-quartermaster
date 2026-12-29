import { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { KEY_PAGE, rememberKey, REPO, savedKey } from './github';

export function useGitHubKey() {
  const [key, setKey] = useState(savedKey);
  const [remember, setRemember] = useState(() => savedKey() !== '');
  return {
    key, setKey, remember,
    setRemember: (on: boolean) => { setRemember(on); if (!on) rememberKey(null); },
    /** Once GitHub has accepted it */
    worked: () => rememberKey(remember ? key.trim() : null),
  };
}
type GitHubKey = ReturnType<typeof useGitHubKey>;

export function KeyInput({ key_: { key, setKey }, label }: { key_: GitHubKey; label?: string }) {
  return (
    <span className="relative block">
      <KeyRound size={15} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-pewter" />
      <input className="input !pl-9 font-mono !text-xs/4 !leading-[18px]" type="password" autoComplete="off" aria-label={label} value={key} placeholder="github_pat_…" onChange={(e) => setKey(e.target.value)} />
    </span>
  );
}

export function KeySteps() {
  return (
    <div className="text-[13px]/5 text-pewter">
      <ol className="list-decimal space-y-1 pl-5">
        <li>Open <a className="link" href={KEY_PAGE} target="_blank" rel="noreferrer">GitHub’s new key page</a> and pick an expiry date.</li>
        <li>Under “Repository access”, choose “Only select repositories”, then <b className="font-medium text-cream">{REPO.name}</b>.</li>
        <li>Under “Permissions”, make sure “Contents” is there and set to “Read and write”.</li>
        <li>Generate the key and paste it here.</li>
      </ol>
      <p className="mt-2">The key goes only to GitHub. Treat it like a password: anyone who has it can change this repository.</p>
    </div>
  );
}

export function KeyField({ key_ }: { key_: GitHubKey }) {
  return (
    <>
      <label className="block">
        <span className="label mb-1 block">GitHub key</span>
        <KeyInput key_={key_} />
      </label>
      <label className="mt-3 flex items-center gap-2 text-sm">
        <input type="checkbox" className="tick" checked={key_.remember} onChange={(e) => key_.setRemember(e.target.checked)} />
        Remember it in this browser
      </label>
      <details className="mt-3 rounded-md border border-line bg-espresso px-3 py-2">
        <summary className="label cursor-pointer text-brass">How to get a key</summary>
        <div className="mt-2"><KeySteps /></div>
      </details>
    </>
  );
}
