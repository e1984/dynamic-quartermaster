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

refresh().then(PAGES[document.documentElement.dataset.page!]).catch((e) => {
  console.error('[Quartermaster]', e);
  const root = document.getElementById('root');
  if (!root) return; // The background page shows nothing
  // Its own styles, as the stylesheet may be what's missing
  document.body.style.cssText = 'margin:0;background:#1e1915;color:#f4efe6;font:14px/1.6 system-ui,sans-serif';
  root.style.padding = '24px';
  root.textContent = 'This page couldn’t load. Check your connection, then reload the browser tab.';
});
