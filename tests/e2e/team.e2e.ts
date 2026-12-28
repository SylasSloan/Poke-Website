// Browser tests: the team builder (/team/).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import type { Page } from 'puppeteer-core';
import { start, stop, open, at, texts } from './harness.ts';

before(start);
after(stop);

const ready = (page: Page) => page.waitForSelector('html[data-team-ready]');

/** Types a query into the picker and adds the highlighted match with Enter. */
async function addByKeyboard(page: Page, query: string, downs = 0) {
  await page.focus('#team-search');
  await page.keyboard.type(query);
  await page.waitForSelector('#team-options:not([hidden]) [role="option"]');
  for (let i = 0; i < downs; i++) await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
}

/** The defence table row for an attacking type: [multipliers..., weak, resist]. */
const defenceRow = (page: Page, type: string) =>
  page.$$eval(`[data-defence-body] tr[data-type="${type}"] td`, (tds) => tds.map((td) => td.textContent!.replace(/\s+/g, ' ').trim()));

test('pick a game, add Pokémon by keyboard, read the tables; reload and links keep the team', async () => {
  const { page, problems, close } = await open('/team/');
  await ready(page);
  await page.select('#team-game', 'red-blue');

  // Gen 1 has no Alolan forms: the picker only offers Kanto's Raichu.
  await page.focus('#team-search');
  await page.keyboard.type('raichu');
  await page.waitForSelector('#team-options:not([hidden]) [role="option"]');
  assert.deepEqual(await texts(page, '#team-options .opt-name'), ['Raichu']);
  await page.keyboard.press('Escape');
  assert.equal(await page.$eval('#team-options', (b) => (b as HTMLElement).hidden), true);
  await page.$eval('#team-search', (i) => { (i as HTMLInputElement).value = ''; });

  await addByKeyboard(page, 'charizard');
  await addByKeyboard(page, '9'); // #0009 Blastoise (exact number first)
  await addByKeyboard(page, 'venu');
  assert.deepEqual(await texts(page, '[data-members] .m-name'), ['Charizard', 'Blastoise', 'Venusaur']);
  assert.equal(await page.$eval('#team-count', (n) => n.textContent), '3 of 6');

  // Charizard: 4× Rock; immune to Ground.
  const zard = await page.$eval('[data-members] .member', (li) => li.textContent!.replace(/\s+/g, ' '));
  assert.match(zard, /4× weak\s*ROC/);
  assert.match(zard, /Immune\s*GRO/);

  // Defence table: Rock 4× / 1× / 1×; Electric weak 2 (Charizard, Blastoise), resist 0.
  const head = await texts(page, '[data-defence-head] th');
  assert.deepEqual(head.slice(1, 4), ['Charizard', 'Blastoise', 'Venusaur']);
  // Red / Blue use the Gen 1 chart: no Dark, Steel or Fairy rows.
  assert.equal(await page.$$eval('[data-defence-body] tr', (r) => r.length), 15);
  assert.deepEqual(await defenceRow(page, 'rock'), ['4Charizard: 4× damage', 'Blastoise: normal damage', 'Venusaur: normal damage', '1', '0']);
  const electric = await defenceRow(page, 'electric');
  assert.deepEqual(electric.slice(3), ['2', '1']); // Venusaur resists
  assert.equal(await page.$$eval('[data-defence-body] tr.danger', (r) => r.length), 0);

  // Coverage from Fire, Flying, Water, Grass, Poison (Gen 1 chart): Grass is
  // covered, and Bug (Poison was 2× on Bug then); Dragon is a gap.
  const covered = await page.$$eval('[data-covered] li', (lis) => lis.map((l) => (l as HTMLElement).dataset.type));
  const gaps = await page.$$eval('[data-gaps] li', (lis) => lis.map((l) => (l as HTMLElement).dataset.type));
  assert.ok(covered.includes('grass') && covered.includes('bug'), covered.join());
  assert.ok(gaps.includes('dragon') && gaps.includes('normal'), gaps.join());
  assert.equal(covered.length + gaps.length, 15);

  // The address holds the team; a reload keeps it.
  assert.ok(page.url().endsWith('/team/?game=red-blue&team=charizard,blastoise,venusaur'), page.url());
  await page.goto(at('/team/'), { waitUntil: 'networkidle0' });
  await ready(page);
  assert.equal(await page.$eval('#team-game', (s) => (s as HTMLSelectElement).value), 'red-blue');
  assert.deepEqual(await texts(page, '[data-members] .m-name'), ['Charizard', 'Blastoise', 'Venusaur']);

  // Remove one with its button.
  await page.click('[data-members] [aria-label="Remove Blastoise"]');
  assert.deepEqual(await texts(page, '[data-members] .m-name'), ['Charizard', 'Venusaur']);
  assert.deepEqual(problems, []);
  await close();
});

test('a ?team= link restores a team with forms and wins over the saved one', async () => {
  const { page, problems, close } = await open('/team/');
  await ready(page);
  await addByKeyboard(page, 'pikachu');
  // A shared link, opened in the same browser: the link's team replaces it.
  await page.goto(at('/team/?game=sun-moon&team=rattata-alola,charizard-mega-x,garchomp,not-a-pokemon'), { waitUntil: 'networkidle0' });
  await ready(page);
  assert.equal(await page.$eval('#team-game', (s) => (s as HTMLSelectElement).value), 'sun-moon');
  assert.deepEqual(await texts(page, '[data-members] .m-name'), ['Alolan Rattata', 'Mega Charizard X', 'Garchomp']);
  assert.ok(page.url().endsWith('?game=sun-moon&team=rattata-alola,charizard-mega-x,garchomp'), page.url());
  const href = await page.$eval('[data-members] .m-name', (a) => a.getAttribute('href'));
  assert.ok(href!.endsWith('/pokemon/rattata/?form=rattata-alola'), href!);

  // Ice is 4× on Garchomp (Dragon / Ground).
  const ice = await defenceRow(page, 'ice');
  assert.match(ice[2], /^4Garchomp/);
  // Electric: Mega Charizard X (Fire / Dragon) resists it and Garchomp is immune.
  assert.deepEqual((await defenceRow(page, 'electric')).slice(3), ['0', '2']);
  assert.deepEqual(problems, []);
  await close();
});

test('team builder fits a phone without sideways scrolling', async () => {
  const { page, problems, close } = await open('/team/?game=x-y&team=charizard-mega-x,lucario-mega,gengar,gardevoir,tyranitar,greninja', { width: 390, height: 844 });
  await ready(page);
  assert.equal(await page.$$eval('[data-members] .m-name', (n) => n.length), 6);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(wide <= 0, `page scrolls sideways by ${wide}px`);
  // Full team: the picker says so instead of offering more.
  await page.focus('#team-search');
  await page.keyboard.type('mew');
  await page.waitForSelector('#team-options:not([hidden]) .opt-empty');
  assert.match(await page.$eval('#team-options', (b) => b.textContent!), /team is full/);
  assert.deepEqual(problems, []);
  await close();
});

test('an older game uses its own type chart and the types Pokémon had then', async () => {
  const { page, problems, close } = await open('/team/?game=red-blue&team=clefairy,gengar');
  await ready(page);
  assert.match(await page.$eval('[data-era]', (p) => p.textContent!), /Generation I type chart/);
  assert.deepEqual(await texts(page, '[data-members] .m-types > *'), ['Normal', 'Ghost', 'Poison']);
  const rows = await page.$$eval('[data-defence-body] tr', (trs) => trs.map((t) => (t as HTMLElement).dataset.type));
  assert.equal(rows.length, 15);
  assert.ok(!rows.includes('fairy') && !rows.includes('steel') && !rows.includes('dark'));
  // Gen 1: Bug is 2× on Gengar (Bug → Poison 2×, Bug → Ghost 1×).
  assert.equal((await defenceRow(page, 'bug'))[1], 'Gengar: 2× damage'.replace(/^/, '2'));

  // Today's chart in Scarlet / Violet: Clefairy is Fairy again.
  await page.select('#team-game', 'scarlet-violet');
  assert.equal(await page.$eval('[data-era]', (p) => (p as HTMLElement).hidden), true);
  assert.equal((await texts(page, '[data-members] .m-types > *'))[0], 'Fairy');
  assert.equal((await page.$$('[data-defence-body] tr')).length, 18);

  // Cosmetic forms (Pikachu's caps, costumes) aren't offered; Partner
  // Pikachu (Let's Go, its own stats) is.
  await page.select('#team-game', 'all');
  await page.focus('#team-search');
  await page.keyboard.type('pikachu');
  await page.waitForSelector('#team-options:not([hidden]) [role="option"]');
  assert.deepEqual(await texts(page, '#team-options .opt-name'), ['Pikachu', 'Partner Pikachu']);
  assert.deepEqual(problems, []);
  await close();
});
