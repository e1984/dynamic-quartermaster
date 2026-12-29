import type { Ruleset, SrdItem } from '../types/quartermaster';
import { makeKey, parseKey } from './keys';
import { normalize, type RawItem } from './normalize';

const HOST = 'https://www.dnd5eapi.co';
const CACHE = 'quartermaster:v1:';
const MAX_AGE = 30 * 24 * 60 * 60 * 1000;
/** The API refuses more than 50 requests per second from one address, and a table may share one. */
const GAP_MS = 40;

let nextSlot = 0;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function readCache<T>(id: string): T | undefined {
  try {
    const hit = JSON.parse(localStorage.getItem(CACHE + id) ?? 'null') as { at: number; data: T } | null;
    return hit && Date.now() - hit.at < MAX_AGE ? hit.data : undefined;
  } catch {
    return undefined; // Storage can be blocked inside an iframe
  }
}

function writeCache(id: string, data: unknown) {
  try {
    localStorage.setItem(CACHE + id, JSON.stringify({ at: Date.now(), data }));
  } catch {
    // Full or blocked: the in-memory cache still works
  }
}

async function get<T>(path: string): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const start = Math.max(Date.now(), nextSlot);
    nextSlot = start + GAP_MS;
    await sleep(start - Date.now());
    let retryable = true;
    try {
      const res = await fetch(HOST + path);
      if (res.ok) return (await res.json()) as T;
      retryable = res.status === 429 || res.status >= 500;
      throw new Error(`The item library answered ${res.status}`);
    } catch (e) {
      if (!retryable || attempt >= 3) throw e;
      await sleep(600 * 2 ** attempt);
    }
  }
}

const memory = new Map<string, Promise<unknown>>();
function cached<T>(id: string, load: () => Promise<T>): Promise<T> {
  let p = memory.get(id) as Promise<T> | undefined;
  if (!p) {
    const stored = readCache<T>(id);
    p = stored !== undefined ? Promise.resolve(stored) : load().then((d) => (writeCache(id, d), d));
    p.catch(() => memory.delete(id));
    memory.set(id, p);
  }
  return p;
}

export function fetchItem(key: string): Promise<SrdItem> {
  const { ruleset, source, index } = parseKey(key);
  return cached(key, async () => normalize(key, await get<RawItem>(`/api/${ruleset}/${source}/${index}`)));
}

interface Listed { index: string; url: string }
const toKeys = (ruleset: Ruleset, list: Listed[]) => [
  ...new Set(list.map((i) => makeKey(ruleset, i.url.includes('/magic-items/') ? 'magic-items' : 'equipment', i.index))),
];

/** Some 2014 categories mix magic items in with ordinary ones; the key says which is which. */
export const fetchCategory = (ruleset: Ruleset, category: string) =>
  cached(`${ruleset}/category/${category}`, async () =>
    toKeys(ruleset, (await get<{ equipment: Listed[] }>(`/api/${ruleset}/equipment-categories/${category}`)).equipment),
  );

/** Every item name in both rulesets, newest rules first */
export const fetchNames = () =>
  cached('names', async () => {
    const lists = await Promise.all((['2024', '2014'] as const).flatMap((r) => ['equipment', 'magic-items'].map((s) => get<{ results: { name: string }[] }>(`/api/${r}/${s}`))));
    return [...new Set(lists.flatMap((l) => l.results.map((i) => i.name)))];
  });

export const fetchMagicIndex = (ruleset: Ruleset) =>
  cached(`${ruleset}/magic-items`, async () =>
    toKeys(ruleset, (await get<{ results: Listed[] }>(`/api/${ruleset}/magic-items`)).results),
  );
