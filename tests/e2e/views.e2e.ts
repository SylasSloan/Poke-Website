// Browser tests: dex views (the Missing view with where to find each one).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import type { Page } from 'puppeteer-core';
import { start, stop, open, at } from './harness.ts';

before(start);
after(stop);

const visibleText = (page: Page, sel: string) => page.$eval(sel, (el) => ((el as HTMLElement).offsetParent ? el.textContent!.trim() : null));

test('Missing lists what is not caught, with where to find it in that game', async () => {
  const { page, problems, close } = await open('/games/red-blue/');
  await page.click('.poke-card[data-id="1"] [data-act="caught"]');
  assert.equal(await visibleText(page, '.poke-card[data-id="23"] .where'), null, 'hidden outside the Missing view');
  await page.click('.seg-btn[data-status="missing"]');
  assert.equal(await page.$eval('.seg-btn[data-status="missing"]', (b) => b.textContent), 'Missing');
  assert.equal(await page.$eval('.poke-card[data-id="1"]', (c) => (c as HTMLElement).hidden), true);
  assert.equal(await page.$$eval('.poke-card:not([hidden])', (c) => c.length), 150);
  assert.equal(await visibleText(page, '.poke-card[data-id="25"] .where'), 'Where to find: Viridian Forest, Kanto Power Plant');
  assert.match((await visibleText(page, '.poke-card[data-id="23"] .where'))!, /…\s\(Red only\)$/);
  assert.equal(await visibleText(page, '.poke-card[data-id="2"] .where'), 'Where to find: Evolve Bulbasaur');
  assert.equal(await page.$('.where-note'), null);

  // The national dex has the view but no locations.
  await page.goto(at('/national/'), { waitUntil: 'networkidle0' });
  assert.equal(await page.$eval('.seg-btn[aria-checked="true"]', (b) => (b as HTMLElement).dataset.status), 'missing', 'the choice is saved');
  assert.equal(await page.$('.where'), null);

  // Scarlet / Violet's locations come from PokemonDB / Serebii (7.7).
  await page.goto(at('/games/scarlet-violet/'), { waitUntil: 'networkidle0' });
  assert.match((await visibleText(page, '.poke-card[data-id="906"] .where'))!, /Cabo Poco/);
  assert.equal(await page.$('.where-note'), null);
  assert.deepEqual(problems, []);
  await close();
});

test('a saved "Not caught" choice from before opens as Missing', async () => {
  const { page, problems, close } = await open('/404');
  await page.evaluate(() => localStorage.setItem('pokedex.v3', JSON.stringify({ version: 3, national: { caught: [1] }, games: {}, favorites: [], prefs: { status: 'not-caught' } })));
  await page.goto(at('/national/'), { waitUntil: 'networkidle0' });
  assert.equal(await page.$eval('.seg-btn[aria-checked="true"]', (b) => (b as HTMLElement).dataset.status), 'missing');
  assert.equal(await page.$eval('.poke-card[data-id="1"]', (c) => (c as HTMLElement).hidden), true);
  assert.deepEqual(problems.filter((p) => !p.includes('/404')), []);
  await close();
});

const shownNames = (page: Page) => page.$$eval('.poke-card:not([hidden]) .name', (n) => n.map((x) => x.textContent));
const search = (page: Page) => new URL(page.url()).search;

test('filters are read from the URL and kept in it', async () => {
  const { page, problems, close } = await open('/national/?q=char&types=fire&dex=1');
  assert.deepEqual(await shownNames(page), ['Charmander', 'Charmeleon', 'Charizard']);
  assert.equal(await page.$eval('#q', (i) => (i as HTMLInputElement).value), 'char');
  assert.equal(await page.$eval('.gen-chip[data-group="1"]', (c) => c.getAttribute('aria-pressed')), 'true');
  assert.equal(await page.$eval('#types-summary', (s) => s.textContent), 'Fire');
  // Opening a link doesn't change saved prefs.
  assert.equal(await page.evaluate(() => localStorage.getItem('pokedex.v3')), null);

  await page.click('.seg-btn[data-status="missing"]');
  assert.equal(search(page), '?q=char&status=missing&types=fire&dex=1');
  await page.click('.gen-chip[data-group="1"]');
  await page.$eval('#q', (i) => { (i as HTMLInputElement).value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); });
  assert.equal(search(page), '?status=missing&types=fire');
  assert.equal((await shownNames(page)).length > 3, true);

  // Without filters in the URL, the saved prefs apply.
  await page.goto(at('/national/'), { waitUntil: 'networkidle0' });
  assert.equal(await page.$eval('.seg-btn[aria-checked="true"]', (b) => (b as HTMLElement).dataset.status), 'missing');
  assert.equal(await page.$eval('#types-summary', (s) => s.textContent), 'Fire');
  assert.equal(search(page), '', 'saved prefs are not written into a clean URL');

  // A game's dex: ?dex= picks its own sections (in page order).
  await page.goto(at('/games/sword-shield/?dex=crown-tundra&status=all'), { waitUntil: 'networkidle0' });
  const sections = await page.$$eval('[data-group-section]:not([hidden])', (s) => s.map((x) => (x as HTMLElement).dataset.groupSection));
  assert.deepEqual(sections, ['crown-tundra']);
  await page.click('.gen-chip[data-group="galar"]');
  assert.equal(search(page), '?dex=galar,crown-tundra');
  assert.deepEqual(problems, []);
  await close();
});
