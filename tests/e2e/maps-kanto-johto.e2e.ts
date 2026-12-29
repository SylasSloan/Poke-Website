// Browser tests: the Kanto and Johto region maps.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, stop, open, at, texts } from './harness.ts';

before(start);
after(stop);

const shown = (page: import('puppeteer-core').Page) =>
  page.$$eval('.panel', (ps) => ps.filter((p) => getComputedStyle(p).display !== 'none').map((p) => p.id || 'intro'));

test('the maps page lists the Kanto and Johto games', async () => {
  const { page, problems, close } = await open('/maps/');
  const cards = await texts(page, '.map-card .name');
  for (const name of ['Red · Blue', 'Yellow', 'Gold · Silver', 'Crystal', 'FireRed · LeafGreen', 'HeartGold · SoulSilver'])
    assert.ok(cards.includes(name), `${name} in ${cards.join()}`);
  assert.deepEqual(problems, []);
  await close();
});

test('Kanto: a route opens its panel; Sevii Islands only in FireRed / LeafGreen', async () => {
  const { page, problems, close } = await open('/maps/red-blue/');
  await page.click('a.pl[data-place="route-1"] .tag');
  await page.waitForFunction(() => location.hash === '#route-1');
  assert.deepEqual(await shown(page), ['route-1']);
  assert.deepEqual((await texts(page, '#route-1 .mon a')).sort(), ['Pidgey', 'Rattata']);
  // Red / Blue: Kanto alone, side by side with the panel.
  assert.equal(await page.$('[data-place="one-island"]'), null);
  const [mapRight, panelLeft] = await page.evaluate(() => [
    document.querySelector('figure.map')!.getBoundingClientRect().right,
    document.getElementById('route-1')!.getBoundingClientRect().left,
  ]);
  assert.ok(panelLeft >= mapRight, `${panelLeft} < ${mapRight}`);

  await page.goto(at('/maps/firered-leafgreen/#icefall-cave'), { waitUntil: 'networkidle0' });
  assert.deepEqual(await shown(page), ['icefall-cave']);
  assert.match((await texts(page, '#icefall-cave .stage h3'))[0], /^After the Hall of Fame/);
  await page.click('[data-stage-filter] [data-stage="post"]');
  const dim = (id: string) => page.$eval(`[data-place="${id}"]`, (a) => a.classList.contains('dim'));
  assert.equal(await dim('route-1'), true);
  assert.equal(await dim('cerulean-cave'), false);
  assert.equal(await dim('four-island'), false);
  assert.deepEqual(problems, []);
  await close();
});

test('Johto and Kanto: one wide map, the panel under it; Kanto after the Hall of Fame', async () => {
  const { page, problems, close } = await open('/maps/heartgold-soulsilver/', { width: 1600, height: 900 });
  assert.equal(await page.$eval('[data-map]', (el) => el.classList.contains('wide')), true);
  await page.click('a.pl[data-place="route-1"] .tag');
  await page.waitForFunction(() => location.hash === '#route-1');
  const [mapBottom, panelTop, mapWidth] = await page.evaluate(() => [
    document.querySelector('figure.map')!.getBoundingClientRect().bottom,
    document.getElementById('route-1')!.getBoundingClientRect().top,
    document.querySelector('.map svg')!.getBoundingClientRect().width,
  ]);
  assert.ok(panelTop >= mapBottom, `${panelTop} < ${mapBottom}`);
  assert.ok(mapWidth > 1400, String(mapWidth));
  // The panel scrolls into view.
  assert.ok(await page.evaluate(() => document.getElementById('route-1')!.getBoundingClientRect().top < innerHeight));
  const stages = await texts(page, '#route-1 .stage h3');
  assert.equal(stages.length, 1);
  assert.match(stages[0], /^After the Hall of Fame/);

  // Phones: the wide map keeps its scale and scrolls sideways.
  await page.setViewport({ width: 390, height: 800 });
  await page.goto(at('/maps/gold-silver/#whirl-islands'), { waitUntil: 'networkidle0' });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0);
  const [sw, cw] = await page.$eval('.scroller', (el) => [el.scrollWidth, el.clientWidth]);
  assert.ok(sw >= 1300 && cw < sw, `${sw} / ${cw}`);
  assert.ok((await texts(page, '#whirl-islands td')).some((t) => t.startsWith('Gold only')));
  assert.deepEqual(problems, []);
  await close();
});
