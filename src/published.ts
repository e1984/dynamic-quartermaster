import type { Catalog } from './catalog';
import type { PublishedMerchant } from './merchantPackage';

/** What the build publishes besides code: the pictures, the added merchants and the changes from "Manage merchants" */
export interface Published {
  art: string[];
  /** Pictures that also have a moving version, such as "moving/portrait/portrait-arcane-h.webp" */
  moving: string[];
  merchants: PublishedMerchant[];
  catalog: Catalog;
}
/** Empty until `refresh` has run, which src/boot.ts does before it loads a page */
export let published: Published = { art: [], moving: [], merchants: [], catalog: { format: 1, saved: 0, changes: {} } };

/**
 * Reads the list when a page opens. It isn't built into the code: publishing a merchant then leaves the code as it was,
 * and a page that a browser kept from before still shows what is published now.
 */
export async function refresh() {
  const file = `${import.meta.env.BASE_URL}published.json`;
  const read = async (url: string, options: RequestInit) => {
    const res = await fetch(url, options);
    if (!res.ok) throw new Error(`The list of merchants answered ${res.status}`);
    published = await res.json();
  };
  // If the newest one doesn't come, the browser's own copy will do
  await read(`${file}?${Date.now()}`, { cache: 'no-store', signal: AbortSignal.timeout(5000) }).catch(() => read(file, { cache: 'force-cache' }));
}
