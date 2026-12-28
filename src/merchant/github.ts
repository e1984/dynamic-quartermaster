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
export const KEY_PAGE = `https://github.com/settings/personal-access-tokens/new?${new URLSearchParams({
  name: 'Quartermaster merchants', description: 'Publishes merchants from the Add a merchant page', target_name: REPO.owner, contents: 'write',
})}`;

const KEY = 'quartermaster-github-key';
export const savedKey = () => localStorage.getItem(KEY) ?? '';
export const rememberKey = (key: string | null) => (key ? localStorage.setItem(KEY, key) : localStorage.removeItem(KEY));

export const toFile = (m: MerchantPackage) => JSON.stringify(m);

async function api(path: string, key: string, init?: RequestInit) {
  const res = await fetch(`https://api.github.com/repos/${REPO.owner}/${REPO.name}/contents/${path}`, {
    ...init,
    cache: 'no-store',
    headers: { accept: 'application/vnd.github+json', authorization: `Bearer ${key}`, 'x-github-api-version': '2022-11-28' },
  });
  if (res.ok) return res.json();
  if (res.status === 401) throw new Error("GitHub doesn't accept that key. It may have expired or been copied only in part.");
  if (res.status === 403 || res.status === 404) throw new Error(`That key can't save to ${REPO.name}. It needs access to that repository, with Contents set to "Read and write".`);
  if (res.status === 409) throw new Error('Someone else saved at the same moment. Try again.');
  throw new Error(`GitHub couldn't save it (error ${res.status}). Try again in a minute.`);
}

/** Save the merchant to the repository, which then publishes itself. */
export async function publish(m: MerchantPackage, key: string) {
  const files: { name: string; sha: string }[] = await api('merchants?ref=main', key);
  const name = `${m.id}.json`;
  const sha = files.find((f) => f.name === name)?.sha;
  await api(`merchants/${name}`, key, {
    method: 'PUT',
    // Escaped to plain ASCII, which btoa needs
    body: JSON.stringify({ message: `${sha ? 'Update' : 'Add'} merchant: ${m.name}`, branch: 'main', sha, content: btoa(toFile(m).replace(/[^\x20-\x7e]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`)) }),
  });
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
