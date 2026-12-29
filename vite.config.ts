import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { importCatalog } from './scripts/import-catalog';
import { importMerchants } from './scripts/import-merchants';
import { importZips } from './scripts/import-zips';
import { tokenFrom } from './scripts/tokens';

// Set BASE_PATH when hosting under a sub-path, e.g. BASE_PATH=/dynamic-quartermaster/ for GitHub Pages.
const base = process.env.BASE_PATH ?? '/';

/** Artwork present in public/assets, so the UI can fall back cleanly for anything missing. */
const assets = resolve(__dirname, 'public/assets');
const listArt = () => existsSync(assets)
  ? readdirSync(assets, { recursive: true }).map(String).map((f) => f.replaceAll('\\', '/')).filter((f) => /\.(webp|gif)$/.test(f) && !/^(thumb|title)\//.test(f))
  : [];
const isMoving = (f: string) => f.startsWith('moving/');

/** Pages run only their own scripts and talk only to these places, so injected code couldn't run or send a saved key elsewhere. */
const POLICY = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "img-src 'self' data: blob:",
  "connect-src 'self' https://www.dnd5eapi.co https://api.github.com https://raw.githubusercontent.com",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

let outDir = 'dist';

// Unpacks merchants/*.json into public/ before the artwork is listed
const merchants = await importMerchants(__dirname);
const catalog = importCatalog(__dirname);
// Pictures from art/*.zip go straight into the build, not into public/, where they would look like changes to commit
const zipped = process.env.VITEST ? new Map<string, Buffer>() : (await importZips(__dirname)).files;

// A zipped picture that replaces one also retires its old animation
const retired = (f: string) => isMoving(f) && zipped.has(f.slice('moving/'.length).replace(/\.\w+$/, '.webp'));
const art = [...new Set([...listArt().filter((f) => !retired(f)), ...[...zipped.keys()].filter((f) => !f.startsWith('thumb/'))])];

/** Saved as published.json, which every page reads when it opens (src/published.ts) */
const published = { art: art.filter((f) => !isMoving(f)), moving: art.filter(isMoving), merchants, catalog };

/** Every merchant's round map token, cropped as chosen on the "Manage merchants" page. Made only for a build. */
async function* tokens() {
  for (const file of art.filter((f) => f.startsWith('portrait/'))) {
    const crop = catalog.changes[file.replace(/\.webp$/, '')]?.crop;
    yield [`token/${file.slice('portrait/'.length)}`, await tokenFrom(zipped.get(file) ?? resolve(assets, file), crop)] as const;
  }
}

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'content-security-policy',
      apply: 'build',
      transformIndexHtml: { order: 'post', handler: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: POLICY }, injectTo: 'head-prepend' }] },
    },
    {
      name: 'published-list',
      configureServer(server) {
        server.middlewares.use(`${base}published.json`, (_, res) => void res.setHeader('content-type', 'application/json').end(JSON.stringify(published)));
      },
    },
    {
      name: 'manifest-base-path',
      apply: 'build',
      configResolved(config) {
        outDir = resolve(config.root, config.build.outDir);
      },
      async closeBundle() {
        const put = (name: string, data: Buffer) => {
          const out = resolve(outDir, 'assets', name);
          mkdirSync(dirname(out), { recursive: true });
          writeFileSync(out, data);
        };
        for (const [name, data] of zipped) put(name, data);
        for await (const [name, data] of tokens()) put(name, data);
        writeFileSync(resolve(outDir, 'published.json'), JSON.stringify(published));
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
  build: { rollupOptions: { input: { main: resolve(__dirname, 'index.html'), background: resolve(__dirname, 'background.html'), merchant: resolve(__dirname, 'new-merchant.html'), manage: resolve(__dirname, 'manage-merchants.html'), guide: resolve(__dirname, 'guide.html'), place: resolve(__dirname, 'place.html') } } },
  test: { include: ['test/**/*.test.ts'] },
});
