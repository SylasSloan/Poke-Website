// Browser tests: the games page, game dexes, the national dex and saved
// progress (marking, reload, other pages, migration, import / export).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { ElementHandle } from 'puppeteer-core';
import { start, stop, open, at, texts, tempDir } from './harness.ts';

before(start);
after(stop);

const caughtCount = (sel: string) => async (page: import('puppeteer-core').Page) =>
  page.$eval(sel, (el) => el.textContent!.trim());

test('the games page lists the national dex and 24 single-player games', async () => {
  const { page, problems, close } = await open('/');
  const names = await texts(page, '.game h3');
  assert.equal(names.length, 24);
  assert.equal(names[0], 'Red · Blue');
  assert.ok(names.includes('Colosseum') && names.includes('XD: Gale of Darkness'));
  assert.ok(!names.includes('Champions'));
  assert.ok(await page.$('a.national[href$="/national/"]'));
  assert.deepEqual(problems, []);
  await close();
});

test('a game dex keeps its own marks; the national dex adds up every game', async () => {
  const { page, problems, close } = await open('/');
  await Promise.all([page.waitForNavigation(), page.click('a[data-game="sword-shield"]')]);
  assert.equal(await page.$eval('h1', (h) => h.textContent), 'Sword · Shield');
  assert.deepEqual(await texts(page, '[data-group-section] h2'), [
    'Galar · 400 Pokémon', 'The Isle of Armor · 211 Pokémon', 'The Crown Tundra · 210 Pokémon',
  ]);
  const first = await page.$eval('.poke-card', (c) => [c.querySelector('.num')!.textContent, c.querySelector('.name')!.textContent]);
  assert.deepEqual(first, ['#001', 'Grookey']);

  await page.click('.poke-card [data-act="caught"]');
  assert.equal(await caughtCount('[data-count="caught"]')(page), '1');
  assert.equal(await page.$eval('.poke-card [data-act="caught"]', (b) => b.getAttribute('aria-pressed')), 'true');
  await page.reload({ waitUntil: 'networkidle0' });
  assert.equal(await caughtCount('[data-count="caught"]')(page), '1', 'kept after reload');

  // Pikachu caught in Red / Blue does not count for Yellow.
  await page.goto(at('/games/red-blue/'), { waitUntil: 'networkidle0' });
  await page.click('.poke-card[data-id="25"] [data-act="caught"]');

  await page.goto(at('/'), { waitUntil: 'networkidle0' });
  assert.equal(await caughtCount('a[data-game="sword-shield"] [data-caught]')(page), '1');
  assert.equal(await caughtCount('a[data-game="red-blue"] [data-caught]')(page), '1');
  assert.equal(await caughtCount('a[data-game="yellow"] [data-caught]')(page), '0');
  assert.equal(await caughtCount('a[data-game="national"] [data-caught]')(page), '2');

  // The national dex shows both, says where, and leaves unmarking to the game.
  await page.goto(at('/national/'), { waitUntil: 'networkidle0' });
  assert.equal(await caughtCount('[data-count="caught"]')(page), '2');
  await page.type('#q', '810'); // Grookey's card is not rendered until scrolled to or searched for
  const grookey = await page.$eval('.poke-card[data-id="810"]', (c) => ({
    pressed: c.querySelector('[data-act="caught"]')!.getAttribute('aria-pressed'),
    disabled: (c.querySelector('[data-act="caught"]') as HTMLButtonElement).disabled,
    via: c.querySelector('.via')!.textContent,
  }));
  assert.deepEqual(grookey, { pressed: 'true', disabled: true, via: 'Caught in Sword · Shield' });
  // A national mark of its own can be toggled there.
  await page.$eval('#q', (i) => { (i as HTMLInputElement).value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.click('.poke-card[data-id="1"] [data-act="caught"]');
  assert.equal(await caughtCount('[data-count="caught"]')(page), '3');
  assert.deepEqual(problems, []);
  await close();
});

test('section chips and filters narrow a dex', async () => {
  const { page, problems, close } = await open('/games/sword-shield/');
  await page.click('.gen-chip[data-group="crown-tundra"]');
  const shown = await page.$$eval('[data-group-section]:not([hidden])', (s) => s.map((x) => (x as HTMLElement).dataset.groupSection));
  assert.deepEqual(shown, ['crown-tundra']);

  await page.goto(at('/national/'), { waitUntil: 'networkidle0' });
  await page.type('#q', 'pikachu');
  const visible = await page.$$eval('.poke-card:not([hidden]) .name', (n) => n.map((x) => x.textContent));
  assert.deepEqual(visible, ['Pikachu']);
  assert.deepEqual(problems, []);
  await close();
});

test('Colosseum and XD list 48 and 83 Shadow Pokémon', async () => {
  const { page, problems, close } = await open('/games/colosseum/');
  assert.deepEqual(await texts(page, '[data-group-section] h2'), ['Shadow Pokémon · 48 Pokémon', 'Gifts · 4 Pokémon']);
  await page.goto(at('/games/xd/'), { waitUntil: 'networkidle0' });
  assert.equal((await texts(page, '[data-group-section] h2'))[0], 'Shadow Pokémon · 83 Pokémon');
  assert.deepEqual(problems, []);
  await close();
});

test('an old-site (v1) save migrates on the first page opened', async () => {
  const { page, problems, close } = await open('/404');
  await page.evaluate(() => {
    localStorage.setItem('pokemonProgress', JSON.stringify({ 'generation-i': { seen: [1, 4, 6, 25], caught: [4, 6] } }));
    localStorage.setItem('pokemonFavoritesV1', JSON.stringify([25]));
  });
  await page.goto(at('/'), { waitUntil: 'networkidle0' });
  assert.match(await page.$eval('#notice', (n) => n.textContent!), /4 seen, 2 caught, 1 favorites/);
  // An old save isn't tied to a game: it lands in the national dex.
  assert.equal(await caughtCount('a[data-game="national"] [data-caught]')(page), '2');
  assert.equal(await caughtCount('a[data-game="red-blue"] [data-caught]')(page), '0');
  // The old keys stay as a backup.
  assert.ok(await page.evaluate(() => localStorage.getItem('pokemonProgress')));
  assert.deepEqual(problems.filter((p) => !p.includes('/404')), []);
  await close();
});

test('a v2 save (Dec 2026) moves into the national dex with a notice', async () => {
  const { page, problems, close } = await open('/404');
  await page.evaluate(() => {
    localStorage.setItem('pokedex.v2', JSON.stringify({ version: 2, seen: [1, 25], caught: [25], favorites: [], prefs: {} }));
  });
  await page.goto(at('/national/'), { waitUntil: 'networkidle0' });
  assert.match(await page.$eval('#notice', (n) => n.textContent!), /kept per game/);
  assert.equal(await caughtCount('[data-count="caught"]')(page), '1');
  assert.equal(await page.$eval('.poke-card[data-id="25"] [data-act="caught"]', (b) => (b as HTMLButtonElement).disabled), false);
  assert.ok(await page.evaluate(() => localStorage.getItem('pokedex.v2')), 'v2 kept as a backup');
  assert.deepEqual(problems.filter((p) => !p.includes('/404')), []);
  await close();
});

test('export downloads the save; import replaces or merges, and a broken file changes nothing', async () => {
  const dir = tempDir();
  const { page, problems, close } = await open('/national/');
  const cdp = await page.createCDPSession();
  // Downloads in a private context need its id.
  const browserContextId = (page.browserContext() as unknown as { id?: string }).id;
  await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dir, ...(browserContextId ? { browserContextId } : {}) });

  // Mark two, export.
  await page.click('.poke-card[data-id="1"] [data-act="caught"]');
  await page.click('.poke-card[data-id="25"] [data-act="seen"]');
  await page.click('#export');
  let file = '';
  for (let i = 0; i < 40 && !file; i++) {
    file = fs.readdirSync(dir).find((f) => f.endsWith('.json')) ?? '';
    if (!file) await new Promise((r) => setTimeout(r, 100));
  }
  assert.ok(file, 'an export file was downloaded');
  const saved = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf-8'));
  assert.equal(saved.version, 3);
  assert.deepEqual(saved.national.caught, [1]);
  assert.deepEqual(saved.national.seen, [1, 25]);

  const input = (await page.$('input#import-file')) as ElementHandle<HTMLInputElement>;
  const write = (name: string, body: string) => { const p = path.join(dir, name); fs.writeFileSync(p, body); return p; };

  // A v1 file, "OK" = replace.
  page.once('dialog', (d) => d.accept());
  await input.uploadFile(write('v1.json', JSON.stringify({ 'generation-i': { seen: [7], caught: [7] } })));
  await page.waitForFunction(() => document.getElementById('notice')!.textContent!.includes('replaced'));
  assert.equal(await caughtCount('[data-count="caught"]')(page), '1');
  assert.equal(await page.$eval('.poke-card[data-id="7"] [data-act="caught"]', (b) => b.getAttribute('aria-pressed')), 'true');

  // A v2 file, "Cancel" = merge.
  page.once('dialog', (d) => d.dismiss());
  await input.uploadFile(write('v2.json', JSON.stringify({ version: 2, seen: [4], caught: [4], favorites: [], prefs: {} })));
  await page.waitForFunction(() => document.getElementById('notice')!.textContent!.includes('added'));
  assert.equal(await caughtCount('[data-count="caught"]')(page), '2');

  // A broken file: an error, nothing changed.
  await input.uploadFile(write('broken.json', '{ not json'));
  await page.waitForFunction(() => document.getElementById('notice')!.textContent!.startsWith('Import failed'));
  assert.equal(await caughtCount('[data-count="caught"]')(page), '2');
  assert.deepEqual(problems, []);
  await close();
});

test('importing on a game page fills only that game', async () => {
  const dir = tempDir();
  const { page, problems, close } = await open('/games/emerald/');
  const input = (await page.$('input#import-file')) as ElementHandle<HTMLInputElement>;
  const file = path.join(dir, 'save.json');
  fs.writeFileSync(file, JSON.stringify({ version: 3, national: { caught: [1] }, games: { emerald: { caught: [252, 255] } }, favorites: [], prefs: {} }));
  page.once('dialog', (d) => d.accept());
  await input.uploadFile(file);
  await page.waitForFunction(() => document.getElementById('notice')!.textContent!.includes('Emerald progress replaced'));
  assert.equal(await caughtCount('[data-count="caught"]')(page), '2');
  await page.goto(at('/'), { waitUntil: 'networkidle0' });
  assert.equal(await caughtCount('a[data-game="national"] [data-caught]')(page), '2', 'the file\'s national mark was not imported');
  assert.deepEqual(problems, []);
  await close();
});

test("a game's dex shows its own sprites and its regional forms", async () => {
  const { page, problems, close } = await open('/games/red-blue/');
  assert.match(await page.$eval('.poke-card img', (i) => (i as HTMLImageElement).src), /generation-i\/red-blue\//);
  await page.goto(at('/games/x-y/'), { waitUntil: 'networkidle0' });
  assert.equal(await page.$eval('.poke-card img', (i) => i.classList.contains('smooth')), true, 'X / Y renders are not pixel art');
  await page.goto(at('/games/sun-moon/'), { waitUntil: 'networkidle0' });
  const rattata = await page.$eval('.poke-card[data-id="19"]', (c) => ({
    href: c.querySelector('.name')!.getAttribute('href'),
    types: [...c.querySelectorAll('.types > *')].map((t) => t.textContent!.trim()),
  }));
  // Links from a game's dex carry the form and the game (the Pokémon page opens on it).
  assert.ok(rattata.href!.endsWith('/pokemon/rattata/?form=rattata-alola&game=sun-moon'), rattata.href!);
  assert.deepEqual(rattata.types, ['Dark', 'Normal']);
  const pikachu = await page.$eval('.poke-card[data-id="25"] .name', (a) => a.getAttribute('href'));
  assert.ok(!pikachu!.includes('?form='), 'a cap Pikachu is not a regional form');
  assert.ok(pikachu!.endsWith('/pokemon/pikachu/?game=sun-moon'), pikachu!);
  await page.goto(at('/national/'), { waitUntil: 'networkidle0' });
  assert.ok((await page.$eval('.poke-card[data-id="25"] .name', (a) => a.getAttribute('href')))!.endsWith('/pokemon/pikachu/'), 'national links name no game');
  assert.deepEqual(problems, []);
  await close();
});

test('shiny is a third mark: it catches, has its own counts and filter, and shows on the national dex', async () => {
  const { page, problems, close } = await open('/games/red-blue/');
  await page.click('.poke-card[data-id="1"] [data-act="shiny"]');
  const pressed = (id: number, act: string) => page.$eval(`.poke-card[data-id="${id}"] [data-act="${act}"]`, (b) => b.getAttribute('aria-pressed'));
  assert.deepEqual([await pressed(1, 'seen'), await pressed(1, 'caught'), await pressed(1, 'shiny')], ['true', 'true', 'true']);
  for (const kind of ['seen', 'caught', 'shiny']) assert.equal(await caughtCount(`[data-count="${kind}"]`)(page), '1', kind);
  assert.equal(await caughtCount('[data-group-shiny="kanto"]')(page), '1');
  assert.equal(await page.$eval('.poke-card[data-id="1"] [data-act="shiny"]', (b) => b.getAttribute('aria-label')), 'Shiny Bulbasaur');
  await page.click('.poke-card[data-id="4"] [data-act="caught"]');
  await page.click('.seg-btn[data-status="shiny"]');
  assert.deepEqual(await page.$$eval('.poke-card:not([hidden]) .name', (n) => n.map((x) => x.textContent)), ['Bulbasaur']);
  // Un-catching clears shiny too.
  await page.click('.poke-card[data-id="1"] [data-act="caught"]');
  assert.equal(await caughtCount('[data-count="shiny"]')(page), '0');
  await page.click('.seg-btn[data-status="all"]');
  await page.click('.poke-card[data-id="1"] [data-act="shiny"]');

  // The Pokémon page marks the national dex, shiny included.
  await page.goto(at('/pokemon/pikachu/'), { waitUntil: 'networkidle0' });
  await page.click('[data-track="shiny"]');
  const track = await page.$$eval('[data-track]', (bs) => bs.slice(0, 4).map((b) => `${(b as HTMLElement).dataset.track}:${b.getAttribute('aria-pressed')}`));
  assert.deepEqual(track, ['seen:true', 'caught:true', 'shiny:true', 'favorite:false']);
  await page.goto(at('/pokemon/bulbasaur/'), { waitUntil: 'networkidle0' });
  assert.equal(await page.$eval('[data-track="shiny"]', (b) => (b as HTMLButtonElement).disabled), true, 'shiny in Red / Blue is changed there');

  await page.goto(at('/national/'), { waitUntil: 'networkidle0' });
  assert.equal(await caughtCount('[data-count="shiny"]')(page), '2');
  assert.equal(await page.$eval('.poke-card[data-id="1"] [data-act="shiny"]', (b) => (b as HTMLButtonElement).disabled), true);
  assert.equal(await page.$eval('.poke-card[data-id="25"] [data-act="shiny"]', (b) => (b as HTMLButtonElement).disabled), false);
  assert.deepEqual(problems, []);
  await close();
});
