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
/** Starts as what this copy was built with, until `refresh` has run */
export let published: Published = __PUBLISHED__;

/**
 * Browsers may reuse an old copy of these pages for ten minutes, so each page asks for the latest list when it opens.
 * Without an answer it makes do with the list it was built with.
 */
export async function refresh() {
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}published.json?${Date.now()}`, { cache: 'no-store', signal: AbortSignal.timeout(4000) });
    if (res.ok) published = await res.json();
  } catch { /* No connection, or a development server without the file */ }
}
