// Browser tests: search, Pokémon pages, the database pages, 404 and phones.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, stop, open, at, texts } from './harness.ts';

before(start);
after(stop);

test('global search finds a Pokémon and Enter opens it', async () => {
  const { page, problems, close } = await open('/');
  await page.keyboard.press('/');
  await page.keyboard.type('pikach');
  await page.waitForSelector('#search-results:not([hidden]) a');
  assert.equal(await page.$eval('#search-results a .r-name', (n) => n.textContent), 'Pikachu');
  await Promise.all([page.waitForNavigation(), page.keyboard.press('Enter')]);
  assert.ok(page.url().endsWith('/pokemon/pikachu/'), page.url());
  assert.deepEqual(problems, []);
  await close();
});

test('form tabs switch the page and keep ?form= in the URL', async () => {
  const { page, problems, close } = await open('/pokemon/charizard/');
  await page.click('[data-form-tabs] [data-form="charizard-mega-x"]');
  assert.ok(page.url().includes('form=charizard-mega-x'));
  const visible = await page.$$eval('[data-form-panel]:not([hidden])', (els) => [...new Set(els.map((e) => (e as HTMLElement).dataset.formPanel))]);
  assert.deepEqual(visible, ['charizard-mega-x']);
  // Opening the URL directly lands on the same form.
  await page.goto(at('/pokemon/charizard/?form=charizard-mega-x'), { waitUntil: 'networkidle0' });
  assert.equal(await page.$eval('[data-form-tabs] [aria-selected="true"]', (b) => (b as HTMLElement).dataset.form), 'charizard-mega-x');
  assert.deepEqual(problems, []);
  await close();
});

test('the move table switches games', async () => {
  const { page, problems, close } = await open('/pokemon/pikachu/');
  const root = '[data-moves]'; // the first form's move tables
  await page.click(`${root} [data-gen-tabs] [data-gen="1"]`);
  // A generation opens on its newest game: Yellow for Gen 1.
  await page.waitForFunction((sel) => document.querySelector(`${sel} [data-game-tabs] [aria-selected="true"]`)?.textContent === 'Yellow', {}, root);
  const body = await page.$eval(`${root} [data-moves-body]`, (b) => b.textContent!);
  assert.match(body, /Thunder Shock/);
  assert.deepEqual(problems, []);
  await close();
});

test('regional forms have their own locations; story stages stay apart', async () => {
  const { page, problems, close } = await open('/pokemon/rattata/?form=rattata-alola');
  const panel = '[data-form-panel="rattata-alola"]';
  const labels = await texts(page, `#locations ~ * ${panel} summary span:first-child, ${panel} details summary span:first-child`);
  assert.ok(labels.some((l) => l.includes('Sun · Moon')), labels.join(' | '));

  await page.goto(at('/pokemon/scizor/'), { waitUntil: 'networkidle0' });
  // Any table: Scarlet / Violet and Z-A (opened first) now come before Sword / Shield.
  const rows = await page.$$eval('[data-form-panel="scizor"] details tbody tr', (trs) => trs.map((t) => t.textContent!));
  assert.ok(rows.some((r) => r.includes('before the Hall of Fame')) && rows.some((r) => r.includes('after the Hall of Fame')));
  assert.deepEqual(problems, []);
  await close();
});

test('Scarlet / Violet locations come from PokemonDB and say so', async () => {
  const { page, problems, close } = await open('/pokemon/sprigatito/');
  const block = await page.$$eval('[data-form-panel="sprigatito"] details', (ds) => ds.map((d) => ({
    label: d.querySelector('summary span')!.textContent!,
    rows: [...d.querySelectorAll('tbody tr')].map((t) => t.textContent!),
    credit: d.querySelector('.credit a')?.getAttribute('href') ?? '',
  })).find((b) => b.label === 'Scarlet · Violet'));
  assert.ok(block, 'no Scarlet · Violet table');
  assert.ok(block.rows.some((r) => r.includes('Cabo Poco') && r.includes('Gift')), block.rows.join(' | '));
  assert.equal(block.credit, 'https://pokemondb.net/');
  // The "no location data" note no longer names Scarlet / Violet.
  const notes = await texts(page, '[data-form-panel="sprigatito"] .gap');
  assert.ok(!notes.some((n) => n.includes('Scarlet')), notes.join(' | '));
  assert.deepEqual(problems, []);
  await close();
});

test('open-world level ranges are explained; unnamed floors read as their place', async () => {
  const { page, problems, close } = await open('/pokemon/lechonk/');
  const note = await page.$eval('[data-form-panel="lechonk"] details[data-versions~="scarlet"] [data-level-note]', (p) => p.textContent!);
  assert.match(note, /every level the game allows/);
  await close();
  const tyrunt = await open('/pokemon/tyrunt/');
  const rows = await texts(tyrunt.page, '[data-form-panel="tyrunt"] details[data-versions~="x"] tbody td.area');
  assert.ok(rows.includes('Glittering Cave') && !rows.some((r) => r.includes('Unknown Area')), rows.join(' | '));
  assert.deepEqual([...problems, ...tyrunt.problems], []);
  await tyrunt.close();
});

test('no game sprite from before a Pokémon existed', async () => {
  const { page, problems, close } = await open('/pokemon/sprigatito/');
  assert.equal(await page.$$eval('img[alt$="Black · White"]', (i) => i.length), 0);
  assert.deepEqual(problems, []);
  await close();
});

test('the stats table sorts and filters', async () => {
  const { page, problems, close } = await open('/stats/');
  await page.click('th[data-key="total"]');
  const top = await page.$eval('tbody tr:not([hidden]) td:nth-child(2)', (td) => td.textContent!.trim());
  assert.match(top, /Arceus|Eternatus/);
  await page.type('#st-name', 'bulba');
  await page.waitForFunction(() => document.getElementById('st-count')!.textContent!.includes('1 '));
  assert.deepEqual(problems, []);
  await close();
});

test('the type checker shows Fire / Flying taking 4× from Rock', async () => {
  const { page, problems, close } = await open('/types/');
  const fourTimes = await page.$eval('[data-groups] .group:first-child', (g) => g.textContent!);
  assert.match(fourTimes, /4×.*Rock/s);
  await page.select('#dt-b', '');
  const groups = await page.$eval('[data-groups]', (g) => g.textContent!);
  assert.doesNotMatch(groups, /4×/);
  assert.deepEqual(problems, []);
  await close();
});

test('the moves and items lists filter', async () => {
  const { page, problems, close } = await open('/moves/');
  await page.type('#mv-q', 'thunderbolt');
  await page.waitForFunction(() => !document.getElementById('mv-count')!.textContent!.startsWith('9'));
  assert.ok(await page.$$eval('tbody tr:not([hidden])', (r) => r.some((x) => x.textContent!.includes('Thunderbolt'))));

  await page.goto(at('/items/'), { waitUntil: 'networkidle0' });
  const all = await page.$eval('#it-count', (c) => c.textContent!);
  await page.type('#it-q', 'master ball');
  await page.waitForFunction((before) => document.getElementById('it-count')!.textContent !== before, {}, all);
  assert.ok(await page.$$eval('tbody tr:not([hidden])', (r) => r.some((x) => x.textContent!.includes('Master Ball'))));
  assert.deepEqual(problems, []);
  await close();
});

test('a missing page gets the 404 page with the nav', async () => {
  const { page, close } = await open('');
  const res = await page.goto(at('/no-such-page/'), { waitUntil: 'networkidle0' });
  assert.equal(res?.status(), 404);
  assert.equal(await page.$eval('h1', (h) => h.textContent), 'Page not found');
  assert.ok(await page.$('nav[aria-label="Main"]'));
  await close();
});

test('phones get two cards a row on the games page and in a dex', async () => {
  const { page, problems, close } = await open('/', { width: 390, height: 844 });
  const columns = (sel: string) => page.$eval(sel, (el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
  assert.equal(await columns('.games'), 2);
  await page.goto(at('/games/red-blue/'), { waitUntil: 'networkidle0' });
  assert.equal(await columns('.grid'), 2);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'no sideways scrolling');
  assert.deepEqual(problems, []);
  await close();
});
