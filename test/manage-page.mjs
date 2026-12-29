/**
 * Removes and renames merchants on the "Manage merchants" page, saves to a stand-in GitHub, builds with the result, and checks the room.
 * Usage: node test/manage-page.mjs   (builds by itself; needs the network for item data)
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
const file = `${root}/merchants/catalog.json`;
const before = existsSync(file) ? readFileSync(file) : null;
const build = () => execFileSync('npx', ['vite', 'build', '--logLevel', 'error'], { cwd: root, stdio: 'inherit' });
const step = (s) => console.log('✓', s);
const shot = (page, name, fullPage = true) => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage });
const b64 = (v) => Buffer.from(JSON.stringify(v)).toString('base64');

rmSync(file, { force: true });
build();
const ext = await preview({ root, preview: { port: 4801, strictPort: true }, logLevel: 'error' });
const host = createServer((_, res) => res.setHeader('content-type', 'text/html').end(readFileSync(`${root}/test/host.html`))).listen(4802);
const browser = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost' } } : {});
const errors = [];
try {
  const context = await browser.newContext({ viewport: { width: 1200, height: 900 } });
  let store = {}, live = null, down = false, put = null;
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
  await context.route('https://api.github.com/**', (r) => {
    const q = r.request(), name = decodeURIComponent(new URL(q.url()).pathname.split('/contents/merchants')[1].slice(1));
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
    if (down) return r.fulfill({ status: 403, headers: cors, json: {} });
    if (![undefined, 'Bearer good-key'].includes(q.headers().authorization)) return r.fulfill({ status: 401, headers: cors, json: {} });
    if (q.method() === 'GET') return r.fulfill({ headers: cors, json: name ? { content: store[name].replace(/.{60}/g, '$&\n') } : ['README.md', ...Object.keys(store)].map((n) => ({ name: n, sha: `sha ${n}` })) });
    put = { name, ...q.postDataJSON() };
    store[name] = put.content;
    live = JSON.parse(Buffer.from(put.content, 'base64').toString());
    return r.fulfill({ status: 201, headers: cors, json: {} });
  });
  await context.route('http://localhost:4801/catalog.json?*', (r) => r.fulfill({ json: live }));
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errors.push(m.text()));

  // Someone's upload by hand, which their browser renamed
  store['catalog (1).json'] = b64({ format: 1, saved: 50, changes: { 'shop:apothecary': { name: 'Moss & Möth' } } });
  await page.goto('http://localhost:4801/manage-merchants.html');
  const btn = (name) => page.getByRole('button', { name, exact: true });
  const shops = page.getByRole('navigation', { name: 'Shops' });
  await shops.getByRole('button', { name: 'Moss & Möth' }).waitFor();
  assert.equal(await page.getByText(/not saved/).count(), 0);
  step('changes already on GitHub show up, even before they are published');

  await shops.getByRole('button', { name: 'General Store' }).click();
  await page.getByLabel('Name for Merchant version 9').pressSequentially('Old Marta ');
  await btn('Remove Merchant version 1').click();
  await btn('Remove Merchant version 2').click();
  await btn('Put back Merchant version 2').click();
  await page.getByLabel('Shop name').pressSequentially('Marta’s Sundries');
  await page.getByRole('tab', { name: /^Stall \(/ }).click();
  await btn('Remove Stall version 3').click();
  await page.getByRole('tab', { name: /^Merchant/ }).click();
  await page.getByText('4 changes not saved').waitFor();
  await btn('Crop Merchant version 9').click();
  const frame = page.getByRole('application', { name: /Crop frame/ });
  const zoomed = page.getByLabel('Zoom');
  await zoomed.fill('0.5');
  const b = await frame.boundingBox(), whole = await page.locator('dialog img').first().boundingBox();
  assert.ok(Math.abs(b.width / whole.width - 0.5) < 0.02);
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x - 900, b.y + b.height / 2 + whole.width * 0.1, { steps: 4 });
  await page.mouse.up();
  await frame.press('ArrowRight');
  await shot(page, 'crop', false);
  await btn('Use this crop').click();
  await btn('Crop Merchant version 2').click();
  await btn('Show whole picture').click();
  await btn('Cancel').click();
  await btn('Crop Merchant version 3').click();
  await btn('Show whole picture').click();
  await btn('Use this crop').click();
  await page.getByText('5 changes not saved').waitFor();
  await page.getByRole('tab', { name: /^Token/ }).click();
  const made = page.getByRole('group', { name: 'Token from Merchant version 9' }).locator('img');
  assert.ok((await made.getAttribute('style')).includes('width: 200%'), 'the token follows the crop');
  await shot(page, 'manage-token', false);
  await page.getByRole('tab', { name: /^Merchant/ }).click();
  await page.evaluate(() => scrollTo(0, 0));
  await shot(page, 'manage', false);
  await shops.getByRole('button', { name: 'Stables & Tack' }).click();
  await btn('Remove shop').click();
  await btn('Put shop back').waitFor();
  await page.getByRole('tab', { name: /^Stall \(/ }).click();
  await page.getByRole('tab', { name: /^Stall \(/ }).press('ArrowRight');
  const maps = page.getByRole('tabpanel', { name: /^Stall on map/ });
  const bins = maps.getByRole('button', { name: /^Remove/ });
  while (await bins.count() > 1) await bins.first().click();
  assert.ok(await bins.first().isDisabled());
  await shot(page, 'manage-removed', false);
  while (await maps.getByRole('button', { name: /^Put back/ }).count()) await maps.getByRole('button', { name: /^Put back/ }).first().click();
  await shops.getByRole('button', { name: 'Closed stalls & item cards' }).click();
  await btn('Remove Closed stall version 1').click();
  await page.getByText('7 changes not saved').waitFor();
  step('shops and pictures can be removed, put back and named, and the last picture stays');

  const [dl] = await Promise.all([page.waitForEvent('download'), btn('Save changes file').click()]);
  assert.equal(dl.suggestedFilename(), 'catalog.json');
  assert.equal(Object.keys(JSON.parse(readFileSync(await dl.path(), 'utf8')).changes).length, 8);
  await page.getByText('File saved as catalog.json. Nothing changes until the owner adds it').waitFor();
  assert.equal(await page.getByLabel('GitHub key').count() + await page.getByText(/\bkey\b/i).count(), 0, 'visitors see nothing about keys');
  await shot(page, 'manage-visitor', false);
  await page.evaluate(() => { location.hash = 'owner'; }); // Keeps the unsaved changes
  await page.getByLabel('GitHub key').fill('bad-key');
  await btn('Save changes').click();
  await page.getByText("GitHub doesn't accept that key").waitFor();
  await page.getByText('7 changes not saved').waitFor();
  store['catalog.json'] = b64({ format: 1, saved: 60, changes: { 'shop:apothecary': { name: 'Moss & Möth' }, 'shop:arcane': { name: 'Oddments' } } });
  await page.getByLabel('GitHub key').fill('good-key');
  await btn('Save changes').click();
  await page.getByText('Changes are live').waitFor({ timeout: 20000 });
  assert.equal(await page.evaluate(() => localStorage.getItem('quartermaster-github-key')), null);
  assert.deepEqual([put.name, put.sha], ['catalog.json', 'sha catalog.json']);
  const crop = live.changes['portrait/portrait-general-store-h'].crop;
  assert.ok(crop[0] === 0.01 && Math.abs(crop[1] - 0.245) < 0.02 && crop[2] === 0.5, String(crop));
  assert.deepEqual(live.changes, {
    'shop:apothecary': { name: 'Moss & Möth' }, 'shop:arcane': { name: 'Oddments' }, 'shop:general-store': { name: 'Marta’s Sundries' }, 'shop:stables': { removed: true },
    'portrait/portrait-general-store-h': { name: 'Old Marta', crop }, 'portrait/portrait-general-store-b': { crop: [0, 0, 1] }, 'portrait/portrait-general-store': { removed: true }, 'stall-front/stall-front-general-store-b': { removed: true }, 'stall-front/stall-front-closed': { removed: true },
  });
  await page.setViewportSize({ width: 390, height: 800 });
  await shops.getByRole('button', { name: 'Marta’s Sundries' }).click();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'fits a phone');
  await shot(page, 'manage-phone', false);
  step('saving works by file or by key, and keeps what someone else saved meanwhile');

  down = true;
  await page.reload();
  await page.getByText(/GitHub can’t be reached/).waitFor();
  down = false;
  step('it says so when GitHub can’t be reached');

  writeFileSync(file, JSON.stringify(live));
  build();
  const room = await context.newPage();
  room.on('pageerror', (e) => errors.push(String(e)));
  await room.setViewportSize({ width: 1300, height: 660 });
  await room.goto('http://localhost:4802/?ext=http://localhost:4801');
  const gm = room.frameLocator('iframe[name="gm-pop"]');
  await gm.getByRole('button', { name: 'Marta’s Sundries' }).click();
  await gm.getByRole('heading', { name: 'Marta’s Sundries' }).waitFor({ timeout: 40000 });
  await gm.getByRole('button', { name: 'Oddments' }).waitFor();
  assert.equal(await gm.getByRole('button', { name: 'Stables & Tack' }).count(), 0);
  await gm.getByRole('link', { name: 'Manage' }).waitFor();
  const srcs = () => gm.locator('header img').evaluateAll((l) => l.map((i) => i.src.split('/').at(-1)));
  assert.deepEqual(await srcs(), ['stall-front-general-store.webp', 'portrait-general-store-a.webp']);
  await gm.getByRole('button', { name: 'Customize look' }).click();
  assert.equal(await gm.getByRole('button', { name: 'Stall version 3', exact: true }).count(), 0);
  await gm.getByRole('tab', { name: 'Merchant' }).click();
  assert.equal(await gm.getByRole('button', { name: 'Merchant version 1', exact: true }).count(), 0);
  await gm.getByRole('button', { name: 'Old Marta' }).click();
  await gm.getByRole('button', { name: 'Old Marta', pressed: true }).waitFor();
  await shot(room, 'manage-look');
  await gm.getByRole('button', { name: 'Close', exact: true }).click();
  assert.equal((await srcs())[1], 'portrait-general-store-h.webp');
  const face = await gm.getByAltText('The Marta’s Sundries merchant').evaluate((i) => { const a = i.getBoundingClientRect(), p = i.closest('span').getBoundingClientRect(); return [(p.left - a.left) / a.width, (p.top - a.top) / a.width, p.width / a.width]; });
  face.forEach((n, i) => assert.ok(Math.abs(n - crop[i]) < 0.02, `${face} is ${crop}`));
  // The token was made with the new crop
  const mean = async (left, file) => (await sharp(await sharp(file).extract({ left, top: 150, width: 100, height: 100 }).toBuffer()).stats()).channels.slice(0, 3).map((c) => c.mean);
  const cropped = await sharp(await page.request.get('http://localhost:4801/assets/portrait/portrait-general-store-h.webp').then((r) => r.body()))
    .extract({ left: Math.round(crop[0] * 1024), top: Math.round(crop[1] * 1024), width: 512, height: 512 }).resize(400, 400).png().toBuffer();
  const [want, got] = await Promise.all([mean(150, cropped), mean(150, await page.request.get('http://localhost:4801/assets/token/portrait-general-store-h.webp').then((r) => r.body()))]);
  want.forEach((n, i) => assert.ok(Math.abs(n - got[i]) < 3, `${got} is ${want}`));
  await gm.locator('header').screenshot(process.env.SHOTS ? { path: `${process.env.SHOTS}/header.png` } : {});
  await gm.getByRole('button', { name: 'The Marta’s Sundries merchant' }).click();
  const viewer = room.frameLocator('iframe[name="gm-modal"]');
  await viewer.getByAltText('Old Marta').waitFor();
  assert.equal(await viewer.getByAltText('Old Marta').evaluate((i) => i.decode().then(() => i.naturalWidth)), 1024);
  await shot(room, 'viewer');
  await viewer.getByRole('button', { name: 'Close' }).click();
  await gm.getByRole('button', { name: 'See the whole stall' }).click();
  await viewer.getByAltText('The whole picture').waitFor();
  await viewer.getByRole('button', { name: 'Close' }).press('Escape');
  await room.waitForFunction(() => !document.querySelector('.modal'));
  step('after the build, the room shows the new names and crop, opens pictures whole, and leaves out what was removed');
  assert.deepEqual(errors, []);

} catch (e) {
  console.error(e, errors);
  process.exitCode = 1;
} finally {
  await browser.close();
  host.close();
  await ext.close();
  if (before) writeFileSync(file, before);
  else rmSync(file, { force: true });
  build(); // Leave no trace of the test
}
process.exit();
