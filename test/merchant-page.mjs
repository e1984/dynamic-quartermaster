/**
 * Publishes a merchant from the "Add a merchant" page to a stand-in GitHub, builds the extension with it, and stocks its stall.
 * Usage: node test/merchant-page.mjs   (builds by itself; needs the network for item data)
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');

const root = resolve(import.meta.dirname, '..');
const file = `${root}/merchants/m-zztestmoth.json`;
const bare = `${root}/merchants/m-zztestbare.json`;
assert.ok(!existsSync(file) && !existsSync(bare));
const build = () => execFileSync('npx', ['vite', 'build', '--logLevel', 'error'], { cwd: root, stdio: 'inherit' });
const step = (s) => console.log('✓', s);
const shot = (page, name) => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: true });
const art = async (name, w, h) => ({ name, mimeType: 'image/png', buffer: await sharp(`${root}/public/assets/${name}`).resize(w, h).modulate({ hue: 140 }).png().toBuffer() });
const png = (name, w, h) => sharp({ create: { width: w, height: h, channels: 3, background: '#357' } }).png().toBuffer().then((buffer) => ({ name, mimeType: 'image/png', buffer }));
const gif = async (name, w, h) => {
  const frames = await Promise.all([0, 60, 120, 180].map((hue) => sharp(`${root}/public/assets/${name}`).resize(w, h).modulate({ hue }).png().toBuffer()));
  return { name: name.replace('.webp', '.gif'), mimeType: 'image/gif', buffer: await sharp(frames, { join: { animated: true } }).gif({ delay: [150, 150, 150, 150] }).toBuffer() };
};

build();
const ext = await preview({ root, preview: { port: 4801, strictPort: true }, logLevel: 'error' });
const host = createServer((_, res) => res.setHeader('content-type', 'text/html').end(readFileSync(`${root}/test/host.html`))).listen(4802);
const browser = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost' } } : {});
const errors = [];
try {
  const context = await browser.newContext({ viewport: { width: 1200, height: 900 } });
  let saved = null, live = [], calls = [];
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
  await context.route('https://api.github.com/**', (r) => {
    const q = r.request();
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
    calls.push(`${q.method()} ${new URL(q.url()).pathname}`);
    if (q.headers().authorization !== 'Bearer good-key') return r.fulfill({ status: 401, headers: cors, json: {} });
    if (q.method() === 'GET') return r.fulfill({ headers: cors, json: saved ? [{ name: 'm-zztestmoth.json', sha: 'abc' }] : [{ name: 'README.md', sha: 'x' }] });
    saved = q.postDataJSON();
    live = [JSON.parse(Buffer.from(saved.content, 'base64').toString())].map(({ images, format, ...m }) => m);
    return r.fulfill({ status: 201, headers: cors, json: {} });
  });
  await context.route('**/merchants.json?*', (r) => r.fulfill({ json: live }));
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errors.push(m.text()));
  await page.goto('http://localhost:4801/new-merchant.html');
  const publish = page.getByRole('button', { name: /^(Publish|Replace) merchant$/ });
  assert.ok(await publish.isDisabled());
  await page.getByLabel('Shop name').fill('ZZ Test & Möth');
  await page.getByLabel('What they sell').selectOption('arcane');
  assert.ok(await page.getByRole('button', { name: 'Save merchant file' }).isEnabled(), 'artwork is optional');
  await page.getByLabel('Line under the name').fill('Lamps, lichen and “lost” things');
  await page.getByLabel('Add Stall picture').setInputFiles([await gif('stall-front/stall-front-arcane-c.webp', 800, 450), await png('square.png', 500, 500)]);
  await page.getByText('Shown first. Animated.', { exact: true }).waitFor();
  await page.getByText(/Edges were cropped.*may look soft/).waitFor();
  await page.getByLabel('Add Merchant picture').setInputFiles([await art('portrait/portrait-apothecary-b.webp', 1024, 1024)]);
  await page.getByLabel('Add Map stall picture').setInputFiles([await png('box.png', 900, 600)]);
  await page.getByText(/will show as a box/).waitFor();
  await page.getByRole('button', { name: 'Remove Map stall version 1' }).click();
  await page.getByLabel('Add Map stall picture').setInputFiles([await gif('stall-map/stall-map-arcane.webp', 450, 300)]);
  await page.getByAltText('Map stall version 1').waitFor();
  assert.equal(await page.getByText(/will show as a box/).count(), 0);
  await page.getByLabel('Add Merchant picture').setInputFiles([{ name: 'notes.png', mimeType: 'image/png', buffer: Buffer.from('nope') }]);
  await page.getByText(/notes\.png: That file isn't a picture/).waitFor();
  await page.getByLabel('Add Token picture').setInputFiles([await png('token.png', 300, 300)]);
  await page.getByText('Shown first. Smaller than 400 × 400, so it may look soft. Cut to a circle.').waitFor();
  assert.ok((await page.getByAltText('Token on the map').getAttribute('src')).startsWith('data:image/'));
  await shot(page, 'merchant-page');
  step('the page fits, crops and warns about artwork');

  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save merchant file' }).click()]);
  assert.equal(dl.suggestedFilename(), 'm-zztestmoth.json');
  await page.getByLabel('GitHub key').fill('bad-key');
  await publish.click();
  await page.getByText("GitHub doesn't accept that key").waitFor();
  assert.equal(await page.evaluate(() => localStorage.length), 0);
  await page.getByLabel('GitHub key').fill('good-key');
  await publish.click();
  await page.getByText(/is live\. Reload/).waitFor({ timeout: 20000 });
  assert.equal(await page.evaluate(() => localStorage.length), 0);
  assert.equal(saved.message, 'Add merchant: ZZ Test & Möth');
  assert.equal(saved.sha, undefined);
  assert.equal(calls.at(-1), 'PUT /repos/e1984/dynamic-quartermaster/contents/merchants/m-zztestmoth.json');
  await page.setViewportSize({ width: 390, height: 800 });
  await shot(page, 'merchant-page-phone');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'fits a phone');
  step('publishing saves to GitHub, waits until it is live, and keeps the key only when asked');

  const json = Buffer.from(saved.content, 'base64').toString();
  await context.route('https://raw.githubusercontent.com/**', (r) => r.fulfill({ headers: cors, contentType: 'text/plain', body: json }));
  await page.reload();
  await page.getByLabel('Start from').selectOption('m-zztestmoth');
  await page.getByAltText('Stall version 2').waitFor();
  assert.equal(await page.getByLabel('Shop name').inputValue(), 'ZZ Test & Möth');
  await page.getByLabel('GitHub key').fill('good-key');
  await page.getByLabel('Remember it').check();
  await publish.click();
  await page.getByText(/is live\. Reload/).waitFor({ timeout: 20000 });
  assert.equal(saved.sha, 'abc');
  assert.equal(await page.evaluate(() => localStorage.length), 1);
  await page.getByLabel('Remember it').uncheck();
  assert.equal(await page.evaluate(() => localStorage.length), 0);
  step('a published merchant can be opened and replaced');

  writeFileSync(file, json);
  const { images: _, ...plain } = JSON.parse(json);
  writeFileSync(bare, JSON.stringify({ ...plain, id: 'm-zztestbare', name: 'ZZ Test Bare', images: { front: [], portrait: [], map: [], token: [] } }));
  build();
  const room = await context.newPage();
  room.on('pageerror', (e) => errors.push(String(e)));
  await room.setViewportSize({ width: 1300, height: 660 });
  await room.goto('http://localhost:4802/?ext=http://localhost:4801');
  const gm = room.frameLocator('iframe[name="gm-pop"]');
  // One without any artwork borrows all of it
  await gm.getByRole('button', { name: 'ZZ Test Bare' }).click();
  await gm.getByRole('heading', { name: 'ZZ Test Bare' }).waitFor({ timeout: 40000 });
  assert.deepEqual(await gm.locator('header img').evaluateAll((l) => l.map((i) => i.src.split('/').at(-1))), ['stall-front-arcane.webp', 'portrait-arcane.webp']);
  await gm.getByRole('button', { name: 'click to place one' }).click();
  await room.frameLocator('iframe.full').getByText('Click where ZZ Test Bare').waitFor();
  await room.mouse.click(700, 300);
  await room.waitForFunction(() => window.room.items.some((i) => i.image?.url.endsWith('token/portrait-arcane.webp') && i.text.plainText === 'ZZ Test Bare'));
  await room.evaluate(() => { window.room.items = []; });
  step('a merchant without artwork uses the built-in pictures');
  await gm.getByRole('button', { name: 'ZZ Test & Möth' }).click();
  await gm.getByRole('heading', { name: 'ZZ Test & Möth' }).waitFor({ timeout: 40000 });
  await gm.getByRole('button', { name: 'Reroll magic items' }).waitFor();
  await gm.getByRole('button', { name: 'Place stall on map' }).click();
  await room.waitForFunction(() => window.room.items[0]?.image?.url.endsWith('moving/stall-map/stall-map-m-zztestmoth.gif'));
  const { image, grid } = await room.evaluate(() => window.room.items[0]);
  assert.deepEqual([image.mime, image.width, image.height, grid.dpi, grid.offset], ['image/gif', 450, 300, 150, { x: 225, y: 150 }]);
  const look = () => gm.locator('header img').evaluateAll((l) => l.map((i) => [i.currentSrc.split('/assets/')[1], i.naturalWidth]));
  assert.deepEqual(await look(), [['moving/stall-front/stall-front-m-zztestmoth.webp', 800], ['portrait/portrait-m-zztestmoth.webp', 1024]]);
  const banner = gm.locator('header img').first();
  const seen = new Set();
  for (let i = 0; i < 8 && seen.size < 2; i++) { seen.add((await banner.screenshot()).toString('base64')); await room.waitForTimeout(130); }
  assert.ok(seen.size > 1, 'the banner moves');
  await room.emulateMedia({ reducedMotion: 'reduce' });
  await room.waitForTimeout(500);
  assert.deepEqual((await look())[0], ['stall-front/stall-front-m-zztestmoth.webp', 1600]);
  await room.emulateMedia({ reducedMotion: 'no-preference' });
  await gm.getByRole('button', { name: 'Customize look' }).click();
  await gm.getByRole('button', { name: 'Stall version 1, animated' }).waitFor();
  await shot(room, 'animated-look');
  await gm.getByRole('button', { name: 'Stall version 2' }).click();
  await gm.getByRole('button', { name: 'Close', exact: true }).click();
  await shot(room, 'merchant-room');
  await gm.getByRole('button', { name: 'click to place one' }).click();
  await room.frameLocator('iframe.full').getByText('Click where ZZ Test & Möth').waitFor();
  await room.mouse.click(1000, 300);
  await room.waitForFunction(() => window.room.items.some((i) => i.layer === 'CHARACTER' && i.image.url.endsWith('token/token-m-zztestmoth.webp') && i.text.plainText === 'ZZ Test & Möth'));
  await gm.getByRole('button', { name: 'Customize look' }).click();
  await gm.getByRole('tab', { name: 'Token' }).click();
  await gm.getByRole('button', { name: 'Token version 1', pressed: true }).waitFor();
  await gm.getByRole('button', { name: 'Made from the merchant’s picture' }).click();
  await gm.getByAltText('Current choice: Token').and(gm.locator('[src$="token/portrait-m-zztestmoth.webp"]')).waitFor();
  await shot(room, 'token-look');
  await gm.getByRole('button', { name: 'Close', exact: true }).click();
  step('after the build, the merchant stocks, shows its art, moves (unless motion is turned off) and can be customized');
  assert.deepEqual(errors, []);
} catch (e) {
  console.error(e, errors);
  process.exitCode = 1;
} finally {
  await browser.close();
  host.close();
  await ext.close();
  rmSync(file, { force: true });
  rmSync(bare, { force: true });
  build(); // Leave no trace of the test merchant
}
process.exit();
