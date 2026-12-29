import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';

/** These pages handle a GitHub key, so they don't run inside another site, where someone could be tricked into clicking them */
export const start = (page: ReactNode) =>
  createRoot(document.getElementById('root')!).render(
    window.top === window.self ? page : <p className="p-6">Open this page <a className="text-brass underline" href={location.href} target="_blank" rel="noreferrer">in its own tab</a>.</p>,
  );
