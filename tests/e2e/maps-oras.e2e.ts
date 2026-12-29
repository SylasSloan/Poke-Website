// Browser tests: the Hoenn map in Omega Ruby / Alpha Sapphire (/maps/omega-ruby-alpha-sapphire/).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, stop, open, at, texts } from './harness.ts';

before(start);
after(stop);

const PATH = '/maps/omega-ruby-alpha-sapphire/';
const shown = (page: import('puppeteer-core').Page) =>
  page.$$eval('.panel', (ps) => ps.filter((p) => getComputedStyle(p).display !== 'none').map((p) => p.id || 'intro'));

test('a sea route shows its Pokémon, credited to PokemonDB', async () => {
  const { page, problems, close } = await open(PATH);
  await page.click('a.pl[data-place="route-105"] .tag');
  await page.waitForFunction(() => location.hash === '#route-105');
  assert.deepEqual(await shown(page), ['route-105']);
  const names = await texts(page, '#route-105 .mon a');
  assert.ok(names.includes('Tentacool') && names.includes('Wailmer'), names.join());
  assert.match((await texts(page, '#route-105 .credit'))[0], /PokemonDB/);
  assert.match((await texts(page, '.source'))[0], /PokeAPI and PokemonDB/);
  const href = await page.$eval('#route-105 .mon a', (a) => (a as HTMLAnchorElement).href);
  assert.match(href, /\?game=omega-ruby-alpha-sapphire/);
  assert.deepEqual(problems, []);
  await close();
});

test('ORAS places replace Emerald ones; Mirage spots are listed under the map', async () => {
  const { page, problems, close } = await open(PATH);
  const ids = await page.$$eval('a.pl[data-place]', (as) => as.map((a) => a.getAttribute('data-place')));
  for (const id of ['sea-mauville', 'battle-resort', 'scorched-slab', 'sealed-chamber']) assert.ok(ids.includes(id), id);
  for (const id of ['abandoned-ship', 'battle-frontier', 'mirage-tower']) assert.ok(!ids.includes(id), id);
  const pills = await texts(page, '.elsewhere .pill');
  assert.ok(pills.includes('Mirage caves') && pills.includes('Soaring in the sky'), pills.join());
  assert.ok(!pills.includes('Terra Cave'), pills.join());
  await page.click('.elsewhere .pill[data-place="mirage-caves"]');
  await page.waitForFunction(() => location.hash === '#mirage-caves');
  assert.ok((await texts(page, '#mirage-caves td')).includes('West of Rustboro'));
  assert.deepEqual(problems, []);
  await close();
});

test('post-game: Sky Pillar is the Delta Episode, and the stage filter finds the Battle Resort', async () => {
  const { page, problems, close } = await open(`${PATH}#sky-pillar`);
  const heads = await texts(page, '#sky-pillar .stage h3');
  assert.equal(heads.length, 1);
  assert.match(heads[0], /^After the Hall of Fame/);
  await page.click('[data-stage-filter] [data-stage="post"]');
  const dim = (id: string) => page.$eval(`[data-place="${id}"]`, (a) => a.classList.contains('dim'));
  assert.equal(await dim('battle-resort'), false);
  assert.equal(await dim('route-105'), true);
  await page.goto(at('/maps/emerald/'), { waitUntil: 'networkidle0' });
  assert.equal(await page.$('[data-place="sea-mauville"]'), null);
  assert.deepEqual(problems, []);
  await close();
});
