// Browser tests: the lighter dex pages (7.5). Only the first cards are in the
// HTML; the rest render from the page's JSON as you scroll or filter, and
// counts, filters and bulk marks work before they are rendered.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import type { Page } from 'puppeteer-core';
import { start, stop, open, at, texts } from './harness.ts';

before(start);
after(stop);

const cardCount = (page: Page, sel = '.poke-card') => page.$$eval(sel, (c) => c.length);
async function scrollToEnd(page: Page, want: number, sel = '.poke-card') {
  for (let i = 0; i < 80 && (await cardCount(page, sel)) < want; i++) {
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await new Promise((r) => setTimeout(r, 60));
  }
}

test('the national dex and Sword / Shield ship under 300 KB of HTML', async () => {
  for (const p of ['/national/', '/games/sword-shield/']) {
    const html = await (await fetch(at(p))).text();
    const bytes = Buffer.byteLength(html);
    assert.ok(bytes < 300_000, `${p}: ${bytes} bytes`);
  }
});

test('cards not rendered yet still count, filter and bulk-mark; scrolling renders them in order', async () => {
  const { page, problems, close } = await open('/national/');
  assert.equal(await cardCount(page), 151, 'only Generation I is in the HTML');
  assert.equal(await page.$$eval('[data-group-section="9"] .poke-card', (c) => c.length), 0);

  // Mark all of Generation IX before any of it is rendered.
  await page.click('[data-bulk="caught"][data-section="9"]');
  const gen9 = await page.$eval('[data-group-section="9"] .gen-count', (e) => e.textContent!);
  const size = Number(gen9.match(/of (\d+) caught/)![1]);
  assert.equal(await page.$eval('[data-group-caught="9"]', (e) => e.textContent), String(size));
  assert.equal(await page.$eval('[data-count="caught"]', (e) => e.textContent), String(size));

  // Search reaches it, painted with its marks.
  await page.type('#q', 'gholdengo');
  assert.deepEqual(await texts(page, '.poke-card:not([hidden]) .name'), ['Gholdengo']);
  assert.equal(await page.$eval('.poke-card[data-id="1000"] [data-act="caught"]', (b) => b.getAttribute('aria-pressed')), 'true');
  await page.$eval('#q', (i) => { (i as HTMLInputElement).value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); });

  // A status filter: the matches render (Generation I's cards are hidden), as far as you scroll.
  await page.click('.seg-btn[data-status="caught"]');
  assert.equal(await page.$eval('[data-group-section="1"]', (s) => (s as HTMLElement).hidden), true);
  await scrollToEnd(page, size, '.poke-card:not([hidden])');
  assert.equal(await cardCount(page, '.poke-card:not([hidden])'), size);
  await page.click('.seg-btn[data-status="all"]');

  await scrollToEnd(page, 1025);
  assert.equal(await cardCount(page), 1025);
  assert.deepEqual((await texts(page, '[data-group-section="2"] .poke-card .name')).slice(0, 3), ['Chikorita', 'Bayleef', 'Meganium']);
  assert.deepEqual(problems, []);
  await close();
});

test('a big game dex renders the rest of its first section in place', async () => {
  const { page, problems, close } = await open('/games/sword-shield/');
  assert.equal(await cardCount(page), 151);
  await scrollToEnd(page, 821);
  const order = await page.$$eval('[data-group-section="galar"] .poke-card', (c) => c.map((x) => Number((x as HTMLElement).dataset.i)));
  assert.deepEqual(order, Array.from({ length: 400 }, (_, i) => i));
  // A rendered card links with the game, like the ones in the HTML.
  assert.ok((await page.$eval('[data-group-section="crown-tundra"] .poke-card .name', (a) => a.getAttribute('href')))!.includes('game=sword-shield'));
  // Shift-click across cards rendered by the script.
  await page.click('.poke-card[data-i="300"] [data-act="seen"]');
  await page.keyboard.down('Shift');
  await page.click('.poke-card[data-i="309"] [data-act="seen"]');
  await page.keyboard.up('Shift');
  assert.equal(await page.$eval('[data-count="seen"]', (e) => e.textContent), '10');
  assert.deepEqual(problems, []);
  await close();
});

test('without JavaScript the first section still shows', async () => {
  const { page, close } = await open('');
  await page.setJavaScriptEnabled(false);
  await page.goto(at('/national/'), { waitUntil: 'networkidle0' });
  assert.equal(await cardCount(page), 151);
  assert.equal((await texts(page, '.poke-card .name'))[150], 'Mew');
  assert.match(await page.$eval('noscript', (n) => n.textContent!), /other 874 cards/);
  await close();
});
