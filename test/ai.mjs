/** AI quotes in a stand-in room, against a stand-in Anthropic. Usage: node test/ai.mjs   (after `npm run build`; needs the network for item data) */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');

const ext = await preview({ preview: { port: 4811, strictPort: true }, logLevel: 'error' });
const host = createServer((_, res) => res.setHeader('content-type', 'text/html').end(readFileSync(new URL('./host.html', import.meta.url)))).listen(4812);
const browser = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost' } } : {});
const errors = [];
const step = (s) => console.log('✓', s);
try {
  const context = await browser.newContext({ viewport: { width: 1300, height: 660 }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errors.push(m.text()));
  await page.goto(`http://localhost:4812/?ext=${process.env.EXT_URL ?? 'http://localhost:4811'}`);
  const [gm, p1] = ['gm-pop', 'p1-pop'].map((n) => page.frameLocator(`iframe[name="${n}"]`));
  const btn = (f, name) => f.getByRole('button', { name, exact: true });
  await btn(gm, 'Blacksmith').click();
  await btn(gm, 'Open shop').click({ timeout: 40000 });
  await btn(p1, 'Purchase Longsword').click({ timeout: 40000 });

  // The real service refuses a made-up key, which shows that the browser is allowed to reach it
  await gm.getByLabel('Anthropic API key').fill('sk-ant-made-up');
  await btn(gm, 'Turn on').click();
  await gm.getByText("Anthropic doesn't accept that key").waitFor({ timeout: 30000 });
  assert.equal(await gm.locator('body').evaluate(() => localStorage.getItem('quartermaster-ai')), null);
  step('a bad key is refused by the real Anthropic and not saved');

  const sent = [];
  let respond = () => ({ json: message({ quotes: [{ speaker: 1, quote: 'It sang once, at Harrow Bridge, and I have been', name: 'Bree Ashdown', trade: 'retired drummer' }, { speaker: 2, quote: 'blah '.repeat(40), name: 'Windbag', trade: 'orator' }, { speaker: 3, quote: 'Still sharp.', name: 'Odd Tam', trade: 'cook' }] }) });
  const message = (answer, stop_reason = 'end_turn') => ({ id: 'msg', type: 'message', role: 'assistant', model: 'big-opus', content: [{ type: 'text', text: JSON.stringify(answer) }], stop_reason, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } });
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
  const yes = { supported: true };
  const model = (id, ok = true) => ({ type: 'model', id, display_name: id.toUpperCase(), created_at: '2026-01-01T00:00:00Z', capabilities: { structured_outputs: { supported: ok }, thinking: { supported: ok, types: { adaptive: yes } }, effort: yes }, allowed_fallback_models: id === 'big-opus' ? ['x'] : [] });
  await context.route('https://api.anthropic.com/**', (r) => {
    const q = r.request();
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
    if (q.url().includes('/models')) return r.fulfill({ headers: cors, json: { data: [model('small'), model('big-opus'), model('ancient', false)], has_more: false, first_id: 'a', last_id: 'b' } });
    sent.push({ body: q.postDataJSON(), headers: q.headers() });
    return r.fulfill({ headers: cors, ...respond() });
  });
  await gm.getByLabel('Anthropic API key').fill('sk-ant-good');
  await btn(gm, 'Turn on').click();
  const choice = gm.getByLabel('Claude model');
  assert.equal(await choice.inputValue(), 'big-opus');
  assert.deepEqual(await choice.locator('option').allInnerTexts(), ['SMALL', 'BIG-OPUS']);
  if (process.env.SHOTS) { await choice.scrollIntoViewIfNeeded(); await page.locator('iframe[name="gm-pop"]').screenshot({ path: `${process.env.SHOTS}/ai-on.png` }); }
  step('a good key turns AI quotes on, and lists the models that can write them');

  for (const f of [gm, p1]) await f.getByRole('tab', { name: /pack/ }).click();
  const ai = btn(gm, 'Drop item card for Longsword with an AI quote');
  const quotes = () => page.evaluate(() => window.room.items.filter((i) => i.type === 'TEXT' && i.text.plainText.includes('aged')).map((i) => i.text.plainText));
  // Each drop replaces the hidden card before it
  const seen = new Set();
  const dropped = async () => { for (const i of await page.evaluate(() => window.room.items.filter((x) => x.metadata['io.github.e1984.quartermaster/card'] && !x.attachedTo).map((x) => x.id))) seen.add(i); return (await quotes()).length ? seen.size : 0; };
  const drops = async (n) => { for (let i = 0; (await dropped()) < n; i++) { if (i > 100) throw new Error('no card'); await page.waitForTimeout(100); } return (await quotes())[0]; };
  await ai.click();
  assert.match(await drops(1), /^“It sang once, at Harrow Bridge, and I have been”\n— Bree Ashdown, [a-z-]+ retired drummer, aged \d+$/);
  const { body, headers } = sent[0];
  assert.equal(body.model, 'big-opus');
  assert.equal(body.fallbacks, 'default');
  assert.match(body.messages[0].content, /Longsword[^]*Examples from the collection:\n“[^]*Speakers:\n1\. [^]*Shape: [^]*At most \d+ words/);
  assert.equal(headers.authorization, 'Bearer sk-ant-good');
  assert.ok(!(await page.evaluate(() => JSON.stringify([window.room.metadata, window.room.items, window.room.toasts]))).includes('sk-ant'), 'the key never reaches the room');
  assert.equal(await btn(p1, 'Drop item card for Longsword with an AI quote').count(), 0);
  if (process.env.SHOTS) await page.locator('iframe[name="gm-pop"]').screenshot({ path: `${process.env.SHOTS}/ai-pack.png` });
  step('the GM drops a card with a fresh quote; the key stays out of the room and players have no button');

  await ai.click();
  assert.match(await drops(2), /^“Still sharp\.”\n— Odd Tam, /);
  assert.equal(sent.length, 1);
  step('the next card uses a spare from the same request, skipping one that ran too long');

  for (const [n, bad, why] of [[3, () => ({ json: message({}, 'refusal') }), 'No quote came back'], [4, () => ({ status: 400, json: { type: 'error', error: { type: 'invalid_request_error', message: 'Your credit balance is too low' } } }), 'out of credit']]) {
    respond = bad;
    await ai.click();
    assert.match(await drops(n), /^“[^]+”\n— /);
    assert.ok(await page.evaluate((w) => window.room.toasts.some((t) => t[2].includes(w) && t[2].includes('ready-made')), why));
  }
  step('when the AI fails, the card still drops with a written quote and says why');

  await gm.getByRole('tab', { name: 'Stall' }).click();
  await btn(gm, 'Forget key').click();
  assert.equal(await gm.locator('body').evaluate(() => localStorage.getItem('quartermaster-ai')), null);
  step('forgetting the key removes it');
  assert.deepEqual(errors, []);
} catch (e) {
  console.error(e, errors);
  process.exitCode = 1;
} finally {
  await browser.close();
  host.close();
  await ext.close();
}
process.exit();
