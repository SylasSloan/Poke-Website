// Browser tests: the Sinnoh and Orre maps (/maps/diamond-pearl/, /maps/platinum/, /maps/colosseum/, /maps/xd/).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, stop, open, at, texts } from './harness.ts';

before(start);
after(stop);

const shown = (page: import('puppeteer-core').Page) =>
  page.$$eval('.panel', (ps) => ps.filter((p) => getComputedStyle(p).display !== 'none').map((p) => p.id || 'intro'));

test('Sinnoh: a route shows its Pokémon; the Battle Zone is post-game; the Distortion World is Platinum only', async () => {
  const { page, problems, close } = await open('/maps/diamond-pearl/');
  await page.click('a.pl[data-place="route-201"] .tag');
  await page.waitForFunction(() => location.hash === '#route-201');
  assert.deepEqual(await shown(page), ['route-201']);
  const names = await texts(page, '#route-201 .mon a');
  assert.ok(names.includes('Starly') && names.includes('Bidoof'), names.join());
  assert.ok((await texts(page, '#route-201 td')).some((t) => /Pearl only/.test(t)));

  await page.goto(at('/maps/diamond-pearl/#stark-mountain'), { waitUntil: 'networkidle0' });
  const h = await texts(page, '#stark-mountain .stage h3');
  assert.equal(h.length, 1);
  assert.match(h[0], /^After the Hall of Fame/);
  await page.click('[data-stage-filter] [data-stage="post"]');
  const dim = (id: string) => page.$eval(`[data-place="${id}"]`, (a) => a.classList.contains('dim'));
  assert.equal(await dim('route-201'), true);
  assert.equal(await dim('resort-area'), false);
  assert.equal(await page.$('[data-place="distortion-world"]'), null);

  await page.goto(at('/maps/platinum/#distortion-world'), { waitUntil: 'networkidle0' });
  assert.deepEqual(await shown(page), ['distortion-world']);
  assert.ok((await texts(page, '#distortion-world .mon a')).includes('Giratina'));
  assert.deepEqual(problems, []);
  await close();
});

test('Orre: Citadark Isle is XD only, Japan-only Pokémon are events, and the map fits a phone', async () => {
  const { page, problems, close } = await open('/maps/xd/#citadark-isle');
  assert.deepEqual(await shown(page), ['citadark-isle']);
  assert.ok((await texts(page, '#citadark-isle .mon a')).includes('Lugia'));
  // Roads are drawn but are not links.
  assert.ok((await page.$$('.pl.route.empty')).length > 5);
  assert.equal(await page.$('a.pl.route'), null);

  await page.goto(at('/maps/colosseum/'), { waitUntil: 'networkidle0' });
  assert.equal(await page.$('[data-place="citadark-isle"]'), null);
  await page.click('.elsewhere [data-place="card-e-room"]');
  await page.waitForFunction(() => location.hash === '#card-e-room');
  assert.match((await texts(page, '#card-e-room .stage h3'))[0], /^Events/);

  await page.setViewport({ width: 390, height: 800 });
  await page.goto(at('/maps/colosseum/#the-under'), { waitUntil: 'networkidle0' });
  const scroll = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.equal(scroll, 0);
  assert.deepEqual(problems, []);
  await close();
});
