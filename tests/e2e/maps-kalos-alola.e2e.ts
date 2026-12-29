// Browser tests: the Kalos and Alola region maps (/maps/x-y/, /maps/sun-moon/, /maps/ultra-sun-ultra-moon/).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, stop, open, at, texts } from './harness.ts';

before(start);
after(stop);

const shown = (page: import('puppeteer-core').Page) =>
  page.$$eval('.panel', (ps) => ps.filter((p) => getComputedStyle(p).display !== 'none').map((p) => p.id || 'intro'));

test('Kalos: the maps page links X / Y; a route shows version-only Pokémon; post-game places', async () => {
  const { page, problems, close } = await open('/maps/');
  const names = await texts(page, '.map-card .name');
  assert.ok(names.includes('X · Y') && names.includes('Sun · Moon') && names.includes('Ultra Sun · Ultra Moon'), names.join());
  await Promise.all([page.waitForNavigation(), page.click('.map-card[href$="/maps/x-y/"]')]);
  await page.click('a.pl[data-place="route-7"] .tag');
  await page.waitForFunction(() => location.hash === '#route-7');
  assert.deepEqual(await shown(page), ['route-7']);
  const swirlix = await page.$$eval('#route-7 tr', (trs) => trs.filter((t) => t.querySelector('.mon a')?.textContent === 'Swirlix').map((t) => t.textContent ?? ''));
  assert.ok(swirlix.length && swirlix.every((t) => t.includes('X only')), swirlix.join('|'));

  await page.goto(at('/maps/x-y/#unknown-dungeon'), { waitUntil: 'networkidle0' });
  assert.match((await texts(page, '#unknown-dungeon .stage h3'))[0], /^After the Hall of Fame/);
  await page.click('[data-stage-filter] [data-stage="post"]');
  const dim = (id: string) => page.$eval(`[data-place="${id}"]`, (a) => a.classList.contains('dim'));
  assert.equal(await dim('route-7'), true);
  assert.equal(await dim('friend-safari'), false);
  assert.equal(await dim('terminus-cave'), false); // Zygarde's chamber
  assert.deepEqual(problems, []);
  await close();
});

test('Alola: Ultra Sun / Ultra Moon places only on their map; Poni post-game; fits a phone', async () => {
  const { page, problems, close } = await open('/maps/ultra-sun-ultra-moon/');
  const pills = await texts(page, '.elsewhere .pill');
  assert.ok(pills.includes('Ultra Space Wilds') && pills.includes('Ultra Megalopolis'), pills.join());
  await page.click('.elsewhere .pill[data-place="ultra-space-wilds"]');
  await page.waitForFunction(() => location.hash === '#ultra-space-wilds');
  assert.match((await texts(page, '#ultra-space-wilds .stage h3'))[0], /^After the Hall of Fame/);

  await page.goto(at('/maps/sun-moon/#poni-plains'), { waitUntil: 'networkidle0' });
  assert.deepEqual(await shown(page), ['poni-plains']);
  assert.deepEqual((await texts(page, '#poni-plains .stage h3')).map((h) => h.replace(/ \d+ Pokémon$/, '')), ['After the Hall of Fame']);
  assert.ok(!(await texts(page, '.elsewhere .pill')).includes('Ultra Space Wilds'));
  assert.equal(await page.$('[data-place="heahea-beach"]'), null);
  assert.deepEqual(problems, []);
  await close();

  const phone = await open('/maps/sun-moon/#iki', { width: 390, height: 800 });
  const scroll = await phone.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.equal(scroll, 0);
  assert.deepEqual(await shown(phone.page), ['iki']);
  assert.deepEqual(phone.problems, []);
  await phone.close();
});
