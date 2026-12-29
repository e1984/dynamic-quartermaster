import { createRoot } from 'react-dom/client';
import OBR from '@owlbear-rodeo/sdk';
import '@fontsource/cinzel/600.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/jetbrains-mono/500.css';
import './index.css';
import { App } from './App';
import { Viewer } from './components/Viewer';

// Earlier versions could save an Anthropic key here. That feature is gone, so the key goes too.
try {
  for (const old of ['quartermaster-ai', 'quartermaster-ai-quotes']) localStorage.removeItem(old);
} catch { /* Storage is blocked, so nothing was saved */ }

const picture = new URLSearchParams(location.search).get('picture');

createRoot(document.getElementById('root')!).render(
  OBR.isAvailable ? (
    picture ? <Viewer picture={picture} /> : <App />
  ) : (
    <main className="mx-auto max-w-md p-8 text-center">
      <h1 className="font-display text-xl font-semibold text-brass">Dynamic Quartermaster</h1>
      <p className="mt-3 text-pewter">This is an Owlbear Rodeo extension. Add it to a room with this link:</p>
      <code className="mt-3 block break-all rounded-md bg-walnut p-3 font-mono text-xs">
        {new URL(`${import.meta.env.BASE_URL}manifest.json`, location.href).href}
      </code>
    </main>
  ),
);
