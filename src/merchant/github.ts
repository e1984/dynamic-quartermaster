import { checkCatalog, isCatalogFile, merge, newest, type Catalog } from '../catalog';
import type { MerchantPackage, PublishedMerchant } from '../merchantPackage';

/** The repository behind this copy: a fork on GitHub Pages saves to itself. */
function repository() {
  const [owner, host] = [location.hostname.split('.')[0], location.hostname];
  const name = location.pathname.split('/')[1];
  return host.endsWith('.github.io') && name ? { owner, name } : { owner: 'e1984', name: 'dynamic-quartermaster' };
}
export const REPO = repository();
export const UPLOAD_PAGE = `https://github.com/${REPO.owner}/${REPO.name}/upload/main/merchants`;
export const ART_FOLDER = `https://github.com/${REPO.owner}/${REPO.name}/tree/main/art`;
export const ACTIONS_PAGE = `https://github.com/${REPO.owner}/${REPO.name}/actions`;
export const KEY_PAGE = `https://github.com/settings/personal-access-tokens/new?${new URLSearchParams({
  name: 'Quartermaster merchants', description: 'Publishes merchants from the Add a merchant page', target_name: REPO.owner, contents: 'write',
})}`;

const KEY = 'quartermaster-github-key';
export const savedKey = () => localStorage.getItem(KEY) ?? '';
export const rememberKey = (key: string | null) => (key ? localStorage.setItem(KEY, key) : localStorage.removeItem(KEY));

/**
 * Publishing shows only in a browser that has opened a page with #owner at the end, so visitors aren't asked for a key.
 * It keeps the pages tidy and is no lock: what stops anyone else is that GitHub refuses their key.
 */
const OWNER = 'quartermaster-owner';
export function isOwner() {
  if (location.hash === '#owner') localStorage.setItem(OWNER, 'yes');
  return localStorage.getItem(OWNER) !== null || savedKey() !== '';
}
export function forgetOwner() {
  rememberKey(null);
  localStorage.removeItem(OWNER);
  history.replaceState(null, '', location.pathname);
}

export const message = (e: unknown) => (e instanceof TypeError ? 'No connection. Check your internet and try again.' : (e as Error).message);

export const toFile = (m: MerchantPackage) => JSON.stringify(m);

async function api(path: string, key?: string, init?: RequestInit) {
  const res = await fetch(`https://api.github.com/repos/${REPO.owner}/${REPO.name}/contents/${path}`, {
    ...init,
    cache: 'no-store',
    headers: { accept: 'application/vnd.github+json', ...(key && { authorization: `Bearer ${key}` }), 'x-github-api-version': '2022-11-28' },
  });
  if (res.ok) return res.json();
  if (!key) throw new Error("GitHub can't be reached right now.");
  if (res.status === 401) throw new Error("GitHub doesn't accept that key. It may have expired or been copied only in part.");
  if (res.status === 403 || res.status === 404) throw new Error(`That key can't save to ${REPO.name}. It needs access to that repository, with Contents set to "Read and write".`);
  if (res.status === 409) throw new Error('Someone else saved at the same moment. Try again.');
  throw new Error(`GitHub couldn't save it (error ${res.status}). Try again in a minute.`);
}

/** Escaped to plain ASCII, which btoa needs */
const encode = (json: string) => btoa(json.replace(/[^\x20-\x7e]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`));

type Listing = { name: string; sha: string }[];
const put = (name: string, key: string, text: string, sha: string | undefined, json: string) =>
  api(`merchants/${name}`, key, { method: 'PUT', body: JSON.stringify({ message: text, branch: 'main', sha, content: encode(json) }) });

/** Save the merchant to the repository, which then publishes itself. */
export async function publish(m: MerchantPackage, key: string) {
  const files: Listing = await api('merchants?ref=main', key);
  const name = `${m.id}.json`;
  const sha = files.find((f) => f.name === name)?.sha;
  await put(name, key, `${sha ? 'Update' : 'Add'} merchant: ${m.name}`, sha, toFile(m));
}

/** Checks every 5 seconds, for up to 6 minutes, whether GitHub has published what was saved */
export async function untilLive(isLive: () => Promise<boolean>) {
  const end = Date.now() + 6 * 60_000;
  while (Date.now() < end) {
    await new Promise((r) => setTimeout(r, 5000));
    if (await isLive().catch(() => false)) return true;
  }
  return false;
}

/** The latest saved changes, straight from GitHub, as the published ones can be minutes behind. Works without a key. */
export async function savedCatalog(key?: string): Promise<{ catalog: Catalog; sha?: string }> {
  const files = ((await api('merchants?ref=main', key)) as Listing).filter((f) => isCatalogFile(f.name));
  const copies = await Promise.all(files.map(async (f) => {
    const { content } = await api(`merchants/${encodeURIComponent(f.name)}?ref=main`, key);
    try {
      return [checkCatalog(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(content), (c) => c.charCodeAt(0)))))];
    } catch {
      return []; // The build skips a broken copy too
    }
  }));
  return { catalog: newest(copies.flat()), sha: files.find((f) => f.name === 'catalog.json')?.sha };
}
export async function publishCatalog(from: Catalog, edited: Catalog, key: string): Promise<Catalog> {
  const { catalog, sha } = await savedCatalog(key);
  const next = merge(from, edited, catalog);
  await put('catalog.json', key, 'Update merchants', sha, JSON.stringify(next));
  return next;
}
export async function publishedCatalog(): Promise<Catalog | null> {
  const res = await fetch(`${import.meta.env.BASE_URL}catalog.json?${Date.now()}`, { cache: 'no-store' });
  return res.ok ? res.json() : null;
}

export async function publishedMerchants(): Promise<PublishedMerchant[]> {
  const res = await fetch(`${import.meta.env.BASE_URL}merchants.json?${Date.now()}`, { cache: 'no-store' });
  return res.ok ? res.json() : [];
}
export async function openMerchant(id: string): Promise<unknown> {
  const res = await fetch(`https://raw.githubusercontent.com/${REPO.owner}/${REPO.name}/main/merchants/${id}.json?${Date.now()}`, { cache: 'no-store' });
  if (!res.ok) throw new Error("That merchant's file can't be found on GitHub.");
  return res.json();
}
