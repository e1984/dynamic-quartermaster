import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Set BASE_PATH when hosting under a sub-path, e.g. BASE_PATH=/dynamic-quartermaster/ for GitHub Pages.
const base = process.env.BASE_PATH ?? '/';

/** Artwork present in public/assets, so the UI can fall back cleanly for anything missing. */
const assets = resolve(__dirname, 'public/assets');
const art = existsSync(assets)
  ? readdirSync(assets, { recursive: true }).map(String).map((f) => f.replaceAll('\\', '/')).filter((f) => f.endsWith('.webp') && !f.startsWith('thumb/'))
  : [];

let outDir = 'dist';

export default defineConfig({
  base,
  define: { __ART__: JSON.stringify(art) },
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'manifest-base-path',
      apply: 'build',
      configResolved(config) {
        outDir = resolve(config.root, config.build.outDir);
      },
      closeBundle() {
        const file = resolve(outDir, 'manifest.json');
        if (!existsSync(file)) return;
        const m = JSON.parse(readFileSync(file, 'utf8'));
        const at = (p: string) => base + p.replace(/^\//, '');
        m.icon = at(m.icon);
        m.background_url = at(m.background_url);
        m.action.icon = at(m.action.icon);
        m.action.popover = at(m.action.popover);
        writeFileSync(file, JSON.stringify(m, null, 2));
      },
    },
  ],
  // Owlbear Rodeo loads the extension from another origin.
  server: { cors: true },
  preview: { cors: true },
  build: { rollupOptions: { input: { main: resolve(__dirname, 'index.html'), background: resolve(__dirname, 'background.html') } } },
  test: { include: ['test/**/*.test.ts'] },
});
