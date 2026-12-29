import { useState } from 'react';
import { KEY_PAGE, rememberKey, REPO, savedKey } from './github';

export const link = 'text-brass underline underline-offset-2';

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

export function KeyField({ key_: { key, setKey, remember, setRemember } }: { key_: ReturnType<typeof useGitHubKey> }) {
  return (
    <>
      <label className="block">
        <span className="mb-1 block font-medium">GitHub key</span>
        <input className="field w-full max-w-sm font-mono" type="password" autoComplete="off" value={key} placeholder="github_pat_…" onChange={(e) => setKey(e.target.value)} />
      </label>
      <label className="mt-2 flex items-center gap-2">
        <input type="checkbox" className="size-4 accent-brass" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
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
    </>
  );
}
