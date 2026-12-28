// Browser tests: the progress link (copy, open, replace / add / ignore, damaged links).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import type { Page } from 'puppeteer-core';
import { start, stop, open, at } from './harness.ts';

before(start);
after(stop);

const count = (page: Page, kind: string) => page.$eval(`[data-count="${kind}"]`, (el) => el.textContent!.trim());
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('pokedex.v3') ?? 'null'));

/** Marks a few in Red / Blue and the national dex, and returns the copied link. */
async function makeLink(): Promise<string> {
  const { page, problems, close } = await open('/games/red-blue/');
  await page.click('.poke-card[data-id="1"] [data-act="caught"]');
  await page.click('.poke-card[data-id="4"] [data-act="shiny"]');
  await page.click('.poke-card[data-id="25"] .fav');
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t: string) => { (window as unknown as { copied: string }).copied = t; } } });
  });
  await page.click('#share');
  await page.waitForFunction(() => (window as unknown as { copied?: string }).copied);
  const link = await page.evaluate(() => (window as unknown as { copied: string }).copied);
  assert.match(await page.$eval('#notice', (n) => n.textContent!), /Progress link copied/);
  assert.deepEqual(problems, []);
  await close();
  return link;
}

test('a copied progress link opens with Replace / Add / Ignore and then leaves the address', async () => {
  const link = await makeLink();
  assert.ok(link.startsWith(at('/national/#p=')), link);

  // Add to what this browser has.
  const { page, problems, close } = await open('/national/');
  await page.click('.poke-card[data-id="7"] [data-act="caught"]');
  await page.goto(link, { waitUntil: 'networkidle0' });
  await page.waitForSelector('#link-offer:not([hidden])');
  assert.match(await page.$eval('#offer-text', (p) => p.textContent!), /2 seen, 2 caught, 1 shiny and 1 favorites \(1 game\)/);
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-offer')), 'merge');
  await page.click('[data-offer="merge"]');
  assert.equal(await count(page, 'caught'), '3');
  assert.equal(new URL(page.url()).hash, '', 'the fragment is removed');
  const s = await saved(page);
  assert.deepEqual(s.national.caught, [7]);
  assert.deepEqual(s.games['red-blue'], { seen: [1, 4], caught: [1, 4], shiny: [4] });
  assert.deepEqual(s.favorites, [25]);

  // Replace (opened on a game's dex: it still takes the whole save), keeping this browser's prefs.
  await page.click('.seg-btn[data-status="caught"]');
  await page.goto(link.replace('/national/', '/games/emerald/'), { waitUntil: 'networkidle0' });
  await page.waitForSelector('#link-offer:not([hidden])');
  await page.click('[data-offer="replace"]');
  const r = await saved(page);
  assert.deepEqual(r.national.caught, []);
  assert.deepEqual(r.games['red-blue'].caught, [1, 4]);
  assert.equal(r.prefs.status, 'caught');
  assert.match(await page.$eval('#notice', (n) => n.textContent!), /replaced from the link/);

  // Ignore changes nothing.
  await page.goto(link, { waitUntil: 'networkidle0' });
  await page.waitForSelector('#link-offer:not([hidden])');
  await page.click('.seg-btn[data-status="all"]');
  await page.click('.poke-card[data-id="150"] [data-act="seen"]');
  await page.click('[data-offer="ignore"]');
  assert.deepEqual((await saved(page)).national.seen, [150]);
  assert.equal(new URL(page.url()).hash, '');
  assert.deepEqual(problems, []);
  await close();
});

test('a damaged progress link says so and changes nothing', async () => {
  const { page, problems, close } = await open('/national/#p=abc');
  await page.waitForFunction(() => document.getElementById('notice')!.textContent!.includes('damaged'));
  assert.equal(await page.$eval('#link-offer', (b) => (b as HTMLElement).hidden), true);
  assert.equal(new URL(page.url()).hash, '');
  assert.equal(await page.evaluate(() => localStorage.getItem('pokedex.v3')), null);
  assert.deepEqual(problems, []);
  await close();
});

test('the link offer reads well in dark mode', async () => {
  const link = await makeLink();
  const { page, problems, close } = await open('/404');
  await page.evaluate(() => localStorage.setItem('pokedex.theme', 'dark'));
  await page.goto(link, { waitUntil: 'networkidle0' });
  await page.waitForSelector('#link-offer:not([hidden])');
  const c = await page.$eval('#link-offer', (el) => [getComputedStyle(el).backgroundColor, getComputedStyle(el).color]);
  assert.deepEqual(c, ['rgb(61, 34, 33)', 'rgb(236, 235, 231)']); // --accent-soft, --ink (dark)
  assert.deepEqual(problems.filter((p) => !p.includes('/404')), []);
  await close();
});
