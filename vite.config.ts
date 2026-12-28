import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { importMerchants } from './scripts/import-merchants';

// Set BASE_PATH when hosting under a sub-path, e.g. BASE_PATH=/dynamic-quartermaster/ for GitHub Pages.
const base = process.env.BASE_PATH ?? '/';

/** Artwork present in public/assets, so the UI can fall back cleanly for anything missing. */
const assets = resolve(__dirname, 'public/assets');
const listArt = () => existsSync(assets)
  ? readdirSync(assets, { recursive: true }).map(String).map((f) => f.replaceAll('\\', '/')).filter((f) => f.endsWith('.webp') && !/^(thumb|title)\//.test(f))
  : [];

/** Pages run only their own scripts and talk only to these places, so injected code couldn't run or send a saved key elsewhere. */
const POLICY = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "img-src 'self' data: blob:",
  "connect-src 'self' https://www.dnd5eapi.co https://api.anthropic.com https://api.github.com https://raw.githubusercontent.com",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

let outDir = 'dist';

// Unpacks merchants/*.json into public/ before the artwork is listed
const merchants = await importMerchants(__dirname);

export default defineConfig({
  base,
  define: { __ART__: JSON.stringify(listArt()), __MERCHANTS__: JSON.stringify(merchants) },
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'content-security-policy',
      apply: 'build',
      transformIndexHtml: { order: 'post', handler: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: POLICY }, injectTo: 'head-prepend' }] },
    },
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
  build: { rollupOptions: { input: { main: resolve(__dirname, 'index.html'), background: resolve(__dirname, 'background.html'), merchant: resolve(__dirname, 'new-merchant.html') } } },
  test: { include: ['test/**/*.test.ts'] },
});
