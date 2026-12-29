// Browser tests: the Hisui map (/maps/legends-arceus/).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, stop, open, at, texts } from './harness.ts';

before(start);
after(stop);

const shown = (page: import('puppeteer-core').Page) =>
  page.$$eval('.panel', (ps) => ps.filter((p) => getComputedStyle(p).display !== 'none').map((p) => p.id || 'intro'));

test('Hisui: fields are labelled; a landmark opens its panel; post-game says "After the credits"', async () => {
  const { page, problems, close } = await open('/maps/');
  assert.ok((await texts(page, '.map-card .name')).includes('Legends: Arceus'));
  await Promise.all([page.waitForNavigation(), page.click('.map-card[href$="/maps/legends-arceus/"]')]);
  assert.deepEqual(await texts(page, '.area-label'), ['Obsidian Fieldlands', 'Alabaster Icelands', 'Coronet Highlands', 'Crimson Mirelands', 'Cobalt Coastlands']);
  assert.deepEqual(await texts(page, '[data-stage-filter] [data-stage]'), ['All', 'Main story', 'After the credits', 'Events']);

  await page.click('a.pl[data-place="horseshoe-plains"] text');
  await page.waitForFunction(() => location.hash === '#horseshoe-plains');
  assert.deepEqual(await shown(page), ['horseshoe-plains']);
  assert.ok((await texts(page, '#horseshoe-plains .mon a')).includes('Bidoof'));

  await page.goto(at('/maps/legends-arceus/#lake-verity'), { waitUntil: 'networkidle0' });
  const heads = (await texts(page, '#lake-verity .stage h3')).map((h) => h.replace(/ \d+ Pokémon$/, ''));
  assert.deepEqual(heads, ['Main story', 'After the credits']);
  await page.click('[data-stage-filter] [data-stage="post"]');
  const dim = (id: string) => page.$eval(`[data-place="${id}"]`, (a) => a.classList.contains('dim'));
  assert.equal(await dim('horseshoe-plains'), true);
  assert.equal(await dim('turnback-cave'), false);
  assert.deepEqual(problems, []);
  await close();
});

test('Hisui fits a phone: the map scrolls sideways, the page does not', async () => {
  const { page, problems, close } = await open('/maps/legends-arceus/', { width: 390, height: 800 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
  assert.ok(await page.$eval('.map .scroller', (s) => s.scrollWidth > s.clientWidth));
  assert.deepEqual(problems, []);
  await close();
});
