// Browser tests: region maps (/maps/).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, stop, open, at, texts } from './harness.ts';

before(start);
after(stop);

const shown = (page: import('puppeteer-core').Page) =>
  page.$$eval('.panel', (ps) => ps.filter((p) => getComputedStyle(p).display !== 'none').map((p) => p.id || 'intro'));

test('the maps page lists the Hoenn games and opens a map', async () => {
  const { page, problems, close } = await open('/maps/');
  // Other regions' cards come and go as they are drawn; Hoenn's stay in order.
  const hoenn = ['Ruby · Sapphire', 'Emerald', 'Omega Ruby · Alpha Sapphire'];
  assert.deepEqual((await texts(page, '.map-card .name')).filter((n) => hoenn.includes(n)), hoenn);
  await Promise.all([page.waitForNavigation(), page.click('.map-card[href$="/maps/emerald/"]')]);
  assert.deepEqual(await shown(page), ['intro']);
  assert.deepEqual(problems, []);
  await close();
});

test('clicking a place shows its Pokémon; the address keeps it', async () => {
  const { page, problems, close } = await open('/maps/emerald/');
  await page.click('a.pl[data-place="route-101"] .tag');
  await page.waitForFunction(() => location.hash === '#route-101');
  assert.deepEqual(await shown(page), ['route-101']);
  const names = await texts(page, '#route-101 .mon a');
  assert.ok(names.includes('Poochyena') && names.includes('Wurmple'), names.join());
  assert.equal(await page.$eval('a.pl[data-place="route-101"]', (a) => a.getAttribute('aria-current')), 'true');
  // A name links to its page, in this game.
  const href = await page.$eval('#route-101 .mon a', (a) => (a as HTMLAnchorElement).href);
  assert.match(href, /\/pokemon\/[a-z-]+\/\?game=emerald/);
  // Opening the address directly shows the same place.
  await page.goto(at('/maps/emerald/#granite-cave'), { waitUntil: 'networkidle0' });
  assert.deepEqual(await shown(page), ['granite-cave']);
  assert.ok((await texts(page, '#granite-cave td')).includes('B1F'));
  assert.deepEqual(problems, []);
  await close();
});

test('stages: post-game places, and the stage filter', async () => {
  const { page, problems, close } = await open('/maps/ruby-sapphire/#sky-pillar');
  // Ruby / Sapphire: the whole tower (Rayquaza and the wild ones) opens after the Hall of Fame.
  const rs = await texts(page, '#sky-pillar .stage h3');
  assert.equal(rs.length, 1);
  assert.match(rs[0], /^After the Hall of Fame/);
  await page.goto(at('/maps/emerald/#sky-pillar'), { waitUntil: 'networkidle0' });
  assert.match((await texts(page, '#sky-pillar .stage h3'))[0], /^Main story/);

  await page.click('[data-stage-filter] [data-stage="post"]');
  const dim = (id: string) => page.$eval(`[data-place="${id}"]`, (a) => a.classList.contains('dim'));
  assert.equal(await dim('route-101'), true);
  assert.equal(await dim('battle-frontier'), false);
  assert.equal(await dim('littleroot'), false); // Johto starters, after the Hall of Fame
  await page.click('[data-stage-filter] [data-stage=""]');
  assert.equal(await dim('route-101'), false);
  assert.deepEqual(problems, []);
  await close();
});

test('places work from the keyboard, and caught Pokémon are ticked', async () => {
  const { page, problems, close } = await open('/maps/emerald/');
  await page.evaluate(() => localStorage.setItem('pokedex.v3', JSON.stringify({ version: 3, national: { seen: [], caught: [], shiny: [] }, games: { emerald: { seen: [261], caught: [261], shiny: [] } }, favorites: [], prefs: {} })));
  await page.reload({ waitUntil: 'networkidle0' });
  await page.evaluate(() => document.querySelector<SVGAElement>('a.pl[data-place="route-101"]')!.focus());
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => location.hash === '#route-101');
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'route-101');
  const ticked = await page.$$eval('#route-101 tr[data-id]', (trs) => trs.filter((t) => !t.querySelector<HTMLElement>('.got')!.hidden).map((t) => t.querySelector('.mon a')!.textContent));
  assert.deepEqual([...new Set(ticked)], ['Poochyena']);
  assert.deepEqual(problems, []);
  await close();
});

test('the map fits a phone, with the panel under it', async () => {
  const { page, problems, close } = await open('/maps/emerald/#route-104', { width: 390, height: 800 });
  const scroll = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.equal(scroll, 0);
  const [mapBottom, panelTop] = await page.evaluate(() => [
    document.querySelector('figure.map')!.getBoundingClientRect().bottom,
    document.getElementById('route-104')!.getBoundingClientRect().top,
  ]);
  assert.ok(panelTop >= mapBottom, `${panelTop} < ${mapBottom}`);
  // The map keeps a readable size and scrolls sideways inside its frame.
  const [sw, cw] = await page.$eval('.scroller', (el) => [el.scrollWidth, el.clientWidth]);
  assert.ok(sw >= 900 && cw < sw, `${sw} / ${cw}`);
  assert.deepEqual(problems, []);
  await close();
});
