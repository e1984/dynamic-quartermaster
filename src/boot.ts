// Owlbear greets a page once, as soon as it has loaded, so the SDK has to be listening before the wait below
import '@owlbear-rodeo/sdk';
import { refresh } from './published';

/** Every page starts here, so that it opens with the latest merchants. `data-page` in its HTML says which one it is. */
const PAGES: Record<string, () => Promise<unknown>> = {
  shop: () => import('./main'),
  background: () => import('./background'),
  add: () => import('./merchant/main'),
  manage: () => import('./merchant/manage'),
};
void refresh().then(PAGES[document.documentElement.dataset.page!]);
