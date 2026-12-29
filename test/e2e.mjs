/**
 * Drives the built extension as a GM and two players inside a stand-in Owlbear room.
 * Usage: SRD_DATA=/path/to/5e-database/src SHOTS=/some/dir node test/e2e.mjs   (run `npm run build` first)
 * Or set LIVE=1 to use the real dnd5eapi.co instead of a local copy of its data.
 * Add EXT_URL=https://... (no trailing slash) to test a published copy.
 * SRD_DATA is a checkout of https://github.com/5e-bits/5e-database, the data behind dnd5eapi.co.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import sharp from 'sharp';
import { preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');

const data = {};
const live = !!process.env.LIVE;
for (const y of live ? [] : ['2014', '2024']) {
  const read = (n) => JSON.parse(readFileSync(`${process.env.SRD_DATA}/${y}/en/5e-SRD-${n}.json`, 'utf8'));
  data[y] = { equipment: read('Equipment'), 'magic-items': read('Magic-Items'), 'equipment-categories': read('Equipment-Categories') };
}
let times = [], limited = 0, peak = 0, offline = false;
function answer(url) {
  const now = Date.now();
  times = times.filter((t) => now - t < 1000);
  times.push(now);
  peak = Math.max(peak, times.length);
  if (offline) return { status: 503, body: '{}' };
  if (times.length > 50) return limited++, { status: 429, body: '{}' };
  const [, , y, kind, index] = new URL(url).pathname.split('/');
  const list = data[y]?.[kind];
  const body = index ? list?.find((i) => i.index === index) : list && { count: list.length, results: list.map(({ index, name, url }) => ({ index, name, url })) };
  return { status: body ? 200 : 404, body: JSON.stringify(body ?? {}) };
}

const ext = await preview({ preview: { port: 4801, strictPort: true }, logLevel: 'error' });
const host = createServer((_, res) => res.setHeader('content-type', 'text/html').end(readFileSync(new URL('./host.html', import.meta.url)))).listen(4802);
const browser = await chromium.launch(live && process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost' } } : {});
const errors = [];
const step = (s) => console.log('✓', s);
const until = async (what, fn, ms = 15000) => {
  const end = Date.now() + ms;
  for (;;) {
    if (await fn()) return;
    if (Date.now() > end) throw new Error(`Timed out: ${what}`);
    await new Promise((r) => setTimeout(r, 50));
  }
};
let page;
const shot = async (name, frame) => process.env.SHOTS && (await page.locator(`iframe[name="${frame}"]`).screenshot({ path: `${process.env.SHOTS}/${name}.png` }));
try {
  const context = await browser.newContext({ viewport: { width: 1300, height: 660 }, deviceScaleFactor: 2 });
  if (live) context.on('response', (r) => r.status() === 429 && limited++);
  else await context.route('https://www.dnd5eapi.co/**', (r) => r.fulfill({ ...answer(r.request().url()), headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json' }));
  page = await context.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errors.push(m.text()));
  await page.goto(`http://localhost:4802/?ext=${process.env.EXT_URL ?? 'http://localhost:4801'}`);
  const [gm, p1, p2] = ['gm-pop', 'p1-pop', 'p2-pop'].map((n) => page.frameLocator(`iframe[name="${n}"]`));
  const room = (fn, arg) => page.evaluate(fn, arg);
  const shop = () => room(() => window.room.metadata['io.github.e1984.quartermaster/state']);
  const btn = (f, name, exact = true) => f.getByRole('button', { name, exact });
  const toast = (who, text) => until(`toast "${text}" for ${who}`, () => room(([w, t]) => window.room.toasts.some((x) => x[0] === w && x[2].includes(t)), [who, text]));
  const loaded = (f) => until('items loaded', async () => (await f.getByRole('listitem').count()) > 0 && (await f.getByText('Stocking the shelves').count()) === 0, 30000);

  await gm.getByText('Choose a merchant').waitFor();
  await p1.getByText('The shutters are down').waitFor();
  assert.equal(await btn(p1, 'Blacksmith').count(), 0);
  step('players see a closed market and no GM controls');

  await btn(gm, 'Blacksmith').click();
  await loaded(gm);
  assert.equal((await shop()).inventory.length, 51);
  assert.equal(await p1.getByText('Longsword').count(), 0);
  await shot('gm-blacksmith', 'gm-pop');
  step('Blacksmith (2024) stocks 51 items, hidden from players until open');

  await btn(gm, 'Place stall on map').click();
  await until('stall', () => room(() => window.room.items.length === 1 && window.room.items[0].visible === false));
  await btn(gm, 'Open shop').click();
  await p1.getByText('Open for Business').waitFor();
  await until('stall visible', () => room(() => window.room.items[0].visible === true));
  await loaded(p1);
  await shot('player-blacksmith', 'p1-pop');
  step('opening the shop shows it, and its map stall, to players');

  await gm.getByLabel('Haggle').fill('-10');
  await p1.locator('li', { hasText: 'Longsword' }).getByText('135 sp').waitFor();
  step('haggle slider reprices for players');

  await btn(gm, 'Details for Longsword').click();
  await btn(gm, 'More stock').click();
  await p1.getByText('1 left').waitFor();
  await btn(gm, 'Close').click();
  await Promise.all([btn(p1, 'Purchase Longsword').click(), btn(p2, 'Purchase Longsword').click()]);
  await until('one refusal', () => room(() => window.room.toasts.some((t) => t[2].includes('last one'))));
  await until('one sale', () => room(() => window.room.toasts.some((t) => t[2] === "Added Longsword to the party's pack!")));
  await toast('Greta', 'bought Longsword');
  assert.equal((await room(() => window.room.metadata['io.github.e1984.quartermaster/loot'])).length, 1);
  await p1.getByText('Out of stock').waitFor();
  step('two players race for the last longsword: exactly one gets it');

  await p2.getByLabel('Search the stall').fill('zzz');
  await p2.getByText('Nothing in the back room matches that search.').waitFor();
  await p2.getByLabel('Search the stall').fill('');
  await p2.getByLabel('Category').selectOption('Armor');
  assert.equal(await p2.getByRole('listitem').count(), 13);
  await p2.getByLabel('Search the stall').fill('chain mail');
  await btn(p2, 'Details for Chain Mail').click();
  await p2.getByText('Disadvantage').waitFor();
  await shot('detail', 'p2-pop');
  await btn(p2, 'Close').click();
  step('search, category filter and item details');

  await p1.getByRole('tab', { name: /pack/ }).click();
  // Hidden from everyone at first, including the player who placed it
  const parts = () => room(() => window.room.items.filter((i) => i.metadata['io.github.e1984.quartermaster/card']).map((i) => ({ id: i.id, visible: i.visible, root: !i.attachedTo, by: i.metadata['io.github.e1984.quartermaster/card'].owner })));
  const cardIs = (what, visible, n = 4) => until(what, async () => { const l = await parts(); return l.length === n && l.every((i) => i.visible === visible); });
  await btn(p1, 'Drop item card for Longsword').click();
  await cardIs('hidden card', false);
  assert.ok((await parts()).every((i) => i.by === 'u-p1'));
  await p1.getByText('Card is hidden from players.').waitFor();
  await shot('hidden-card', 'p1-pop');
  const first = (await parts())[0].id;
  await btn(p1, 'Drop item card for Longsword').click();
  await until('replaced', async () => (await parts())[0]?.id !== first);
  await cardIs('still one hidden card', false);

  // Another player needs permission; the GM doesn't
  await p2.getByRole('tab', { name: /pack/ }).click();
  await btn(p2, 'Drop item card for Longsword').waitFor();
  assert.equal(await btn(p2, 'Show the card for Longsword').count(), 0);
  const entry = (await room(() => window.room.metadata['io.github.e1984.quartermaster/loot']))[0][0];
  const forge = (command) => room((command) => {
    const f = [...document.querySelectorAll('iframe')].find((i) => i.name === 'gm-bg').contentWindow;
    const ch = 'io.github.e1984.quartermaster/command';
    f.postMessage({ id: `OBR_BROADCAST_MESSAGE_${ch}`, data: { connectionId: 'c-p2', data: { id: crypto.randomUUID(), command } } }, '*');
  }, command);
  await forge({ type: 'card-show', id: entry });
  await page.waitForTimeout(400);
  await cardIs('forged reveal refused', false);
  await room(() => window.setPermissions(['NOTE_CREATE', 'NOTE_UPDATE']));
  await btn(p2, 'Show the card for Longsword').click();
  await cardIs('shown by a permitted player', true);
  assert.equal(await btn(p2, 'Remove the card for Longsword').count(), 0);
  await p2.getByRole('tab', { name: 'Stall' }).click();
  await btn(p1, 'Hide the card for Longsword').click();
  await cardIs('hidden again by its owner', false);
  await room(() => window.setPermissions([]));
  await btn(p1, 'Drop item card for Longsword').click();
  await toast('Pip', 'permission to add notes');
  await btn(p1, 'Remove the card for Longsword').click();
  await cardIs('removed', false, 0);
  await room(() => window.setPermissions(['NOTE_CREATE']));
  await btn(p1, 'Drop item card for Longsword').click();
  await cardIs('hidden once more', false);
  await room((id) => window.nativeShow(id, true), (await parts()).find((i) => i.root).id);
  await cardIs("words follow Owlbear's own Show button", true);
  await btn(p1, 'Hide the card for Longsword').click();
  await cardIs('hidden', false);
  await btn(p1, 'Show the card for Longsword').click();
  await cardIs('shown by its owner', true);
  await until('card', () => room(() => window.room.items.some((i) => i.type === 'TEXT' ? /1d8/.test(i.text.plainText) && window.room.items.some((c) => c.id === i.attachedTo) : i.type === 'LABEL' && i.text.plainText.includes('Longsword'))));
  await shot('pack', 'p1-pop');
  const [dl] = await Promise.all([page.waitForEvent('download'), btn(p1, 'Export CSV').click()]);
  assert.match(readFileSync(await dl.path(), 'utf8'), /Longsword,1,13\.5,3,/);
  assert.equal(await btn(p1, 'Clear pack').count(), 0);
  step('item cards start hidden, and only their owner, the GM or a permitted player can show them; CSV exports; players cannot clear the pack');

  // Dragging the merchant's picture onto the map
  const tokens = () => room(() => window.room.items.filter((i) => i.layer === 'CHARACTER'));
  const face = (f) => f.getByRole('button', { name: 'The Blacksmith merchant' });
  const sheet = () => page.locator('iframe.full').count();
  const drag = async (f, x, y, wait = true) => {
    await face(f).scrollIntoViewIfNeeded();
    const b = await face(f).boundingBox();
    await page.mouse.move(b.x + 40, b.y + 40);
    await page.mouse.down();
    await page.mouse.move(b.x + 60, b.y + 60, { steps: 3 });
    if (wait) {
      await page.locator('iframe.full').waitFor();
      await page.frameLocator('iframe.full').locator('#hint').waitFor({ state: 'attached' });
      await page.waitForTimeout(500);
    }
    await page.mouse.move(x, y, { steps: 4 });
    await page.mouse.up();
  };
  assert.equal(await face(p1).getAttribute('draggable'), 'false');
  await drag(gm, 1000, 400);
  await until('token', async () => (await tokens()).length === 1 && (await sheet()) === 0);
  const [token] = await tokens();
  assert.deepEqual([token.position, token.name, token.text.plainText, token.textItemType, token.visible], [{ x: 975, y: 375 }, 'Blacksmith', 'Blacksmith', 'LABEL', true]);
  assert.deepEqual([token.image.width, token.image.height, token.grid], [400, 400, { dpi: 400, offset: { x: 200, y: 200 } }]);
  assert.match(token.image.url, /assets\/token\/portrait-blacksmith\.webp$/);
  const { data: px, info } = await sharp(await page.request.get(token.image.url).then((r) => r.body())).raw().toBuffer({ resolveWithObject: true });
  const alpha = (x, y) => px[(y * info.width + x) * info.channels + 3];
  assert.deepEqual([info.width, info.channels, alpha(5, 5), alpha(394, 394), alpha(200, 200), alpha(200, 6)], [400, 4, 0, 0, 255, 255]);
  step('dragging the merchant onto the map places a round one-square token with the shop name');

  await drag(gm, 200, 500);
  await page.mouse.move(210, 505);
  await until('sheet gone', async () => (await sheet()) === 0);
  assert.equal((await tokens()).length, 1);
  await face(gm).click();
  await page.locator('iframe.modal:not(.full)').waitFor();
  await page.frameLocator('iframe.modal').getByRole('button', { name: 'Close' }).click();
  await until('viewer gone', async () => (await page.locator('iframe.modal').count()) === 0);
  step('dropping it back on the panel cancels, and a click still opens the picture');

  await room(() => window.setPermissions(['NOTE_CREATE', 'CHARACTER_CREATE']));
  await until('player may drag', async () => (await face(p1).getAttribute('draggable')) === 'true');
  // Let go before the sheet is up: a click finishes it
  await drag(p1, 1000, 100, false);
  await page.frameLocator('iframe.full').locator('#hint').waitFor({ state: 'attached' });
  await page.waitForTimeout(500);
  await page.mouse.move(1100, 200, { steps: 2 });
  await page.frameLocator('iframe.full').getByText('Click where Blacksmith should stand').waitFor();
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/placing.png` });
  await page.mouse.click(1100, 200);
  await until('second token', async () => (await tokens()).length === 2 && (await sheet()) === 0);
  await btn(gm, 'click to place one').click();
  await btn(page.frameLocator('iframe.full'), 'Cancel').click();
  await until('cancelled', async () => (await sheet()) === 0);
  await room(() => { window.room.sceneReady = false; });
  await btn(gm, 'click to place one').click();
  await toast('Greta', 'Open a scene first');
  await until('closed', async () => (await sheet()) === 0);
  await room(() => { window.room.sceneReady = true; window.setPermissions(['NOTE_CREATE']); });
  assert.equal((await tokens()).length, 2);
  step('players with permission can place it too, by dragging or clicking; without a scene it says why not');

  await room(() => window.clickMenu('Pip'));
  await until('popover opens', () => room(() => window.room.opened.includes('Pip')));
  step('"Browse shop" on the map stall opens the shop');

  const forged = await room(() => new Promise((done) => {
    // A player sending a GM command by hand
    const f = [...document.querySelectorAll('iframe')].find((i) => i.name === 'gm-bg').contentWindow;
    const ch = 'io.github.e1984.quartermaster/command';
    f.postMessage({ id: `OBR_BROADCAST_MESSAGE_${ch}`, data: { connectionId: 'c-p1', data: { id: crypto.randomUUID(), command: { type: 'loot-clear' } } } }, '*');
    setTimeout(() => done(window.room.metadata['io.github.e1984.quartermaster/loot'].length), 500);
  }));
  assert.equal(forged, 1);
  await room(() => { window.fake = (channel, data) => [...document.querySelectorAll('iframe')].forEach((i) => i.contentWindow.postMessage({ id: `OBR_BROADCAST_MESSAGE_io.github.e1984.quartermaster/${channel}`, data: { connectionId: 'c-p1', data } }, '*')); });
  await room(() => window.fake('purchase', { connectionId: 'c-p2', buyer: 'Rook', item: 'a fake' }));
  await page.waitForTimeout(300);
  assert.ok(!(await room(() => window.room.toasts.some((t) => t[2].includes('a fake')))));
  step('a GM command or a purchase notice forged by a player is refused');

  // Damaged room data must not take the shop down
  const kept = await room(() => window.room.metadata);
  await room(() => window.setRoom({ 'io.github.e1984.quartermaster/state': { ...window.room.metadata['io.github.e1984.quartermaster/state'], inventory: [null, '../x', 7], look: 5 }, 'io.github.e1984.quartermaster/loot': [null, ['x']] }));
  await until('the shop survives bad data', async () => (await gm.getByRole('listitem').count()) === 0 && (await btn(gm, 'Blacksmith').count()) === 1);
  await room((kept) => window.setRoom(kept), kept);
  await loaded(gm);
  step('damaged room data is ignored');

  if (process.env.ART !== '0') {
    assert.ok(await room(() => window.room.items[0].image.url.endsWith('stall-map-blacksmith.webp')));
    assert.ok(await room(() => window.room.items.some((i) => i.layer === 'NOTE' && i.image.url.endsWith('card/item-card.webp'))));
    assert.ok(await room(() => window.room.items.some((i) => /title\/longsword-\d+x1\.webp$/.test(i.image?.url) && i.attachedTo)));
    assert.ok(await room(() => window.room.items.some((i) => i.type === 'TEXT' && /^“[^]+”\n— .+, aged \d+$/.test(i.text.plainText) && i.attachedTo)));
    await btn(gm, 'Customize look').click();
    await btn(gm, 'Stall version 2').click();
    await gm.getByRole('tab', { name: 'Merchant' }).click();
    await btn(gm, 'Merchant from Arcane Oddities, version 3').click();
    await until('player sees the new look', async () => {
      const src = (await p1.locator('header img').evaluateAll((l) => l.map((i) => i.src))).join();
      return src.includes('stall-front-blacksmith-a.') && src.includes('portrait-arcane-b.');
    });
    await gm.locator('dialog img').first().evaluate((i) => i.decode());
    await shot('look-merchant', 'gm-pop');
    await gm.getByRole('tab', { name: 'On the map' }).click();
    await btn(gm, 'On the map from Stables & Tack, version 1').click();
    await until('placed stall redrawn', () => room(() => { const i = window.room.items[0].image; return i.url.endsWith('stall-map-stables.webp') && i.width === 1200; }));
    await gm.getByRole('tab', { name: 'Item card' }).click();
    await btn(gm, 'Item card version 3').click();
    await btn(gm, 'Close').click();
    await until('card choice', async () => (await shop()).look.card === '-b');
    // A player's next card uses the GM's choice, and cards already on the map stay as they were
    await btn(p1, 'Drop item card for Longsword').click();
    await btn(p1, 'Show the card for Longsword').click();
    await until('new card uses the choice', () => room(() => window.room.items.some((i) => i.image?.url.endsWith('card/item-card-b.webp'))));
    assert.ok(await room(() => window.room.items.some((i) => i.image?.url.endsWith('card/item-card.webp'))));
    step('looks mix and match across merchants, live for players and on the map');
  }

  const csv = (text) => ({ name: 'prices.csv', mimeType: 'text/csv', buffer: Buffer.from(text) });
  const [tpl] = await Promise.all([page.waitForEvent('download'), btn(gm, 'Download template').click()]);
  const template = readFileSync(await tpl.path(), 'utf8');
  assert.match(template, /^Name,Price \(gp\),Stock,Type,Rarity,Weight \(lb\),Description\r\n/);
  assert.match(template, /\r\nLongsword,15,0,,,,\r\n/);
  await gm.getByLabel('Price list file').setInputFiles(csv('Name,Price,Stock,Type,Rarity,Weight,Description\nLongsword,"1,000 gp",4\nrope,7 sp,2\nMoonpetal Tea,5,3,Potion,Uncommon,0.5,"Smells of rain.\nDrink it, and you regain 1d4 hit points."\nMoon Cheese,1,\nWarhamer,30,\nMystery,,2\nClub,lots,\n'));
  await gm.getByText('Saved prices for 2 items. 1 updated in this stall.').waitFor();
  await p1.getByRole('tab', { name: 'Stall' }).click();
  await p1.locator('li', { hasText: 'Longsword' }).getByText('900 gp').waitFor();
  await gm.getByText('2 notes').click();
  await gm.getByText(/can't read the price "lots" for Club/).waitFor();
  await gm.getByText('Not in this stall: rope').waitFor();
  await gm.getByText('Your own prices and items').scrollIntoViewIfNeeded();
  await shot('prices', 'gm-pop');
  step('a CSV from the GM sets prices and stock, and reports what it could not use');

  const what = (name) => gm.getByLabel(`What is ${name}?`);
  assert.deepEqual(await Promise.all(['Moonpetal Tea', 'Moon Cheese', 'Warhamer', 'Mystery'].map((n) => what(n).inputValue())), ['add', 'add', 'meant', 'skip']);
  await what('Warhamer').getByText("It's Warhammer").waitFor({ state: 'attached' });
  await what('Moonpetal Tea').scrollIntoViewIfNeeded();
  await shot('homebrew-review', 'gm-pop');
  assert.equal((await shop()).inventory.length, 51); // Nothing goes on sale before the GM says so
  await what('Moon Cheese').selectOption('skip');
  await btn(gm, 'Done').click();
  await gm.getByText('Added 1 new item to this stall. Saved prices for 1 item, 1 in this stall.').waitFor();
  assert.equal((await shop()).inventory.length, 52);
  await p1.locator('li', { hasText: 'Warhammer' }).getByText('27 gp').waitFor();
  const teaRow = p1.locator('li', { hasText: 'Moonpetal Tea' });
  await teaRow.getByText('45 sp').waitFor();
  await teaRow.getByText('3 left').waitFor();
  await btn(p1, 'Details for Moonpetal Tea').click();
  await p1.getByText('Drink it, and you regain 1d4 hit points.').waitFor();
  await shot('homebrew-detail', 'p1-pop');
  await btn(p1, 'Close').click();
  await btn(p1, 'Purchase Moonpetal Tea').click();
  await toast('Greta', 'bought Moonpetal Tea');
  await teaRow.getByText('2 left').waitFor();
  await p1.getByRole('tab', { name: /pack/ }).click();
  await btn(p1, 'Drop item card for Moonpetal Tea').click();
  await until('homebrew card', () => room(() => {
    const all = window.room.items.filter((i) => i.name?.startsWith('Moonpetal Tea'));
    const texts = all.filter((i) => i.type === 'TEXT').map((i) => i.text.plainText);
    return all.length === 4 && texts.includes('Moonpetal Tea') && texts.some((x) => /Rarity: Uncommon\nWeight: 0.5 lb\n\nSmells of rain\.\nDrink it/.test(x));
  }));
  await btn(p1, 'Remove the card for Moonpetal Tea').click();
  await p1.getByRole('tab', { name: 'Stall' }).click();
  // Importing the same item again updates it without asking
  await gm.getByLabel('Price list file').setInputFiles(csv('Name,Price,Stock\nmoonpetal tea,8,\n'));
  await teaRow.getByText('72 sp').waitFor();
  await teaRow.getByText('2 left').waitFor();
  assert.equal(await gm.getByLabel('New items').count(), 0);
  const [again] = await Promise.all([page.waitForEvent('download'), btn(gm, 'Download template').click()]);
  assert.match(readFileSync(await again.path(), 'utf8'), /\r\nMoonpetal Tea,8,2,Potion,Uncommon,0\.5,"Smells of rain\.\nDrink it, and you regain 1d4 hit points\."$/);
  // Too much for the room is caught before it is sent
  await gm.getByLabel('Price list file').setInputFiles(csv('Name,Price,Description\n' + Array.from({ length: 20 }, (_, i) => `Zorblax ${i},1,${'word '.repeat(95)}`).join('\n')));
  await gm.getByRole('alert').getByText('of the space for homebrew').waitFor();
  assert.ok(await btn(gm, 'Done').isDisabled());
  await shot('homebrew-full', 'gm-pop');
  await btn(gm, 'Cancel').click();
  step('homebrew from the CSV is checked with the GM, then sold, bought and dropped as a card');

  await btn(gm, 'Pin Dagger').click();
  await until('pinned', async () => (await shop()).inventory.some((e) => e[3] === 1));
  for (const [label, min, max] of [['Apothecary', 25, 70], ['General Store', 100, 130], ['Stables & Tack', 25, 40], ['Arcane Oddities', 28, 32]]) {
    await btn(gm, label).click();
    await until(label, async () => (await shop()).name === label, 40000);
    await loaded(gm);
    const s = await shop();
    const size = JSON.stringify(s).length;
    assert.ok(s.inventory.length >= min && s.inventory.length <= max, `${label}: ${s.inventory.length}`);
    assert.equal(s.isOpen, false);
    assert.ok(s.inventory.some((e) => e[0] === '24e:dagger'));
    if (label === 'General Store') assert.deepEqual(s.inventory.find((e) => e[0] === '24e:rope'), ['24e:rope', 2, 70, 0]);
    if (label === 'Apothecary') await btn(gm, 'Details for Potion of Greater Healing').waitFor();
    console.log(`  ${label} 2024: ${s.inventory.length} items, ${size} bytes`);
    await shot(`gm-${label.split(' ')[0].toLowerCase()}`, 'gm-pop');
  }
  const brew = () => room(() => window.room.metadata['io.github.e1984.quartermaster/homebrew'].length);
  assert.ok(!(await shop()).inventory.some((e) => String(e[0]).startsWith('hb:')));
  assert.equal(await brew(), 1); // Still in the pack
  await btn(gm, 'Blacksmith').click();
  await until('homebrew is back', async () => (await shop()).inventory.some((e) => e[0] === 'hb:moonpetal-tea' && e[1] === 2));
  await btn(gm, 'Details for Moonpetal Tea').waitFor();
  await btn(gm, 'Arcane Oddities').click();
  await until('Arcane Oddities again', async () => (await shop()).name === 'Arcane Oddities', 40000);
  await loaded(gm);
  step('homebrew waits with its merchant and comes back with it');
  assert.equal(await room(() => window.room.items[0].visible), false);
  assert.equal((await shop()).inventory.filter((e) => e[1] === 1).length, 20);
  await btn(gm, 'Forget my prices').click();
  await btn(gm, 'Forget my prices').waitFor({ state: 'detached' });
  step('every merchant stocks; the pinned dagger follows; the old map stall is hidden');

  for (const [label, magic] of [['Arcane Oddities', 20], ['Apothecary', 0], ['General Store', 0], ['Blacksmith', 0]]) {
    await btn(gm, label === 'Arcane Oddities' ? '2014' : label).click();
    await until(`${label} 2014`, async () => ((s) => s.ruleset === '2014' && s.name === label)(await shop()), 40000);
    await loaded(gm);
    const s = await shop();
    console.log(`  ${label} 2014: ${s.inventory.length} items, ${JSON.stringify(s).length} bytes`);
    assert.equal(s.inventory.filter((e) => e[1] === 1).length, magic);
  }
  await gm.getByLabel(/Stock magic arms/).check();
  await until('magic arms', async () => (await shop()).inventory.filter((e) => e[1] === 1).length === 8, 30000);
  step('2014 rules stock too, and the forge can carry 8 magic arms');

  await btn(gm, 'Open shop').click();
  await btn(p2, 'Purchase Mace').waitFor();
  await room(() => { window.room.clients.gm.gone = true; });
  await p2.getByLabel('Search the stall').fill('mace');
  await btn(p2, 'Purchase Mace').click();
  await toast('Rook', 'No answer from the GM');
  await room(() => { window.room.clients.gm.gone = false; });
  step('buying with no GM in the room explains why it failed');

  await room(() => { window.room.metadata.other = 'x'.repeat(15400); });
  await btn(p2, 'Purchase Mace').click();
  await toast('Rook', 'storage is full');
  await room(() => { delete window.room.metadata.other; });
  step('a full room is reported, not silently lost');

  // A browser can hold an old copy of the page: whatever it was built with, it has to show what is published now
  const merchantsIn = async (answer) => {
    const tab = await context.newPage();
    tab.on('pageerror', (e) => errors.push(String(e)));
    await tab.route('**/published.json?*', answer);
    await tab.goto(page.url());
    const pop = tab.frameLocator('iframe[name="gm-pop"]');
    await pop.getByText('Choose a merchant').waitFor();
    const names = await pop.getByLabel('Stall setup').getByRole('button').allInnerTexts();
    await tab.close();
    return names;
  };
  const late = await merchantsIn(async (r) => {
    const now = await (await r.fetch()).json();
    now.merchants.push({ id: 'm-late', name: 'Late Arrival', blurb: 'Lamps', stock: 'arcane', saved: 1 });
    now.catalog.changes['shop:stables'] = { removed: true };
    return r.fulfill({ json: now, headers: { 'access-control-allow-origin': '*' } });
  });
  assert.ok(late.includes('Late Arrival') && !late.includes('Stables & Tack'), String(late));
  assert.ok((await merchantsIn((r) => r.abort())).includes('Blacksmith'));
  const cutOff = await context.newPage();
  await cutOff.route('**/published.json*', (r) => r.abort());
  await cutOff.goto(page.url());
  await cutOff.frameLocator('iframe[name="gm-pop"]').getByText('This page couldn’t load').waitFor();
  await cutOff.close();
  step('an old copy of the page still shows the latest merchants, and a page that can’t load says so');

  assert.equal(limited, 0, `rate limited ${limited} times`);
  step(live ? 'live API never rate limited us' : `API stayed under its limit (peak ${peak}/s of 50)`);
  assert.deepEqual(errors, []);
  step('no page errors');
} catch (e) {
  await page?.screenshot({ path: `${process.env.SHOTS ?? '.'}/failure.png` });
  console.error(e, errors);
  process.exitCode = 1;
} finally {
  await browser.close();
  host.close();
  await ext.close();
}
process.exit();
