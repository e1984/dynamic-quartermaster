/**
 * Keeps the code of earlier versions online for a week. Run it after a build, just before publishing.
 *
 * A browser may reuse an old copy of a page for ten minutes. That page asks for the code it was built with, and if
 * publishing had deleted it, the page would stay blank. Usage: node scripts/keep-old.mjs https://owner.github.io/repo/
 */
import { readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const WEEK = 7 * 24 * 60 * 60_000;
const CODE = /^[\w.-]+\.(js|css|woff2?)$/;

async function get(url) {
  for (let tries = 3; ; tries--) {
    try {
      const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(20_000) });
      if (res.ok) return Buffer.from(await res.arrayBuffer());
      if (res.status === 404) return null;
      throw new Error(`${url} answered ${res.status}`);
    } catch (e) {
      if (tries === 1) throw e;
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
}

/** What a site published before this script existed uses, found by following its pages */
async function follow(site) {
  const found = new Set();
  const read = async (text) => {
    for (const [, name] of text.matchAll(/["'(/]([\w-]+-[\w-]{8}\.(?:js|css|woff2?))\b/g)) {
      if (found.has(name)) continue;
      found.add(name);
      if (/\.(js|css)$/.test(name)) await read(String((await get(`${site}assets/${name}`)) ?? ''));
    }
  };
  for (const page of ['index.html', 'background.html', 'place.html', 'new-merchant.html', 'manage-merchants.html', 'guide.html']) {
    await read(String((await get(`${site}${page}?${Date.now()}`)) ?? ''));
  }
  return [...found];
}

/** Adds the live site's code to the new build in `dist`. Returns the names it added. */
export async function keepOld(site, dist, now = Date.now()) {
  const assets = resolve(dist, 'assets');
  const current = readdirSync(assets).filter((f) => CODE.test(f));
  const list = await get(`${site}code.json?${now}`);
  const live = list ? JSON.parse(String(list)) : { current: await follow(site), old: {} };

  // When each file was last part of the newest version
  const wanted = { ...live.old, ...Object.fromEntries(live.current.map((f) => [f, now])) };
  const old = {};
  for (const [name, last] of Object.entries(wanted)) {
    if (!CODE.test(name) || current.includes(name) || !(now - last < WEEK)) continue;
    const data = await get(`${site}assets/${name}`);
    if (!data) continue;
    writeFileSync(resolve(assets, name), data);
    old[name] = last;
  }
  writeFileSync(resolve(dist, 'code.json'), JSON.stringify({ current, old }));
  return Object.keys(old);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const site = process.argv[2].replace(/\/*$/, '/');
  const kept = await keepOld(site, 'dist');
  console.log(`Kept ${kept.length} files from earlier versions${kept.length ? `: ${kept.join(', ')}` : ''}`);
}
