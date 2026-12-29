import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, expect, it } from 'vitest';
// @ts-expect-error A plain script
import { keepOld } from '../scripts/keep-old.mjs';

let live = '';
const server = createServer((q, res) => {
  try { res.end(readFileSync(join(live, q.url!.split('?')[0]))); } catch { res.writeHead(404).end(); }
}).listen(0);
const site = () => `http://localhost:${(server.address() as AddressInfo).port}/`;
afterAll(() => void server.close());

function build(files: Record<string, string>) {
  const dir = mkdtempSync(join(tmpdir(), 'dist-'));
  mkdirSync(join(dir, 'assets'));
  for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text);
  return dir;
}
const DAY = 24 * 60 * 60_000;

it('keeps the code of earlier versions online for a week', async () => {
  // Published before the script existed: found by following its pages
  live = build({ 'index.html': '<script src="/x/assets/boot-aaaaaaa1.js">', 'assets/boot-aaaaaaa1.js': 'import("./main-aaaaaaa1.js")', 'assets/main-aaaaaaa1.js': 'one' });
  const second = build({ 'assets/boot-aaaaaaa2.js': '', 'assets/main-aaaaaaa2.js': 'two' });
  expect(await keepOld(site(), second, 0)).toEqual(['boot-aaaaaaa1.js', 'main-aaaaaaa1.js']);
  expect(readFileSync(join(second, 'assets/main-aaaaaaa1.js'), 'utf8')).toBe('one');

  live = second;
  const third = build({ 'assets/boot-aaaaaaa2.js': '', 'assets/main-aaaaaaa3.js': 'three' });
  await keepOld(site(), third, 5 * DAY);
  expect(readdirSync(join(third, 'assets')).sort()).toEqual(['boot-aaaaaaa1.js', 'boot-aaaaaaa2.js', 'main-aaaaaaa1.js', 'main-aaaaaaa2.js', 'main-aaaaaaa3.js']);

  // The first version has now been replaced for more than a week
  live = third;
  const fourth = build({ 'assets/boot-aaaaaaa2.js': '', 'assets/main-aaaaaaa3.js': 'three' });
  await keepOld(site(), fourth, 8 * DAY);
  expect(readdirSync(join(fourth, 'assets')).sort()).toEqual(['boot-aaaaaaa2.js', 'main-aaaaaaa2.js', 'main-aaaaaaa3.js']);
});
