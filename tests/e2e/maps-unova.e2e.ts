// Browser tests: the Unova map (/maps/black-white/, /maps/black-2-white-2/).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, stop, open, at, texts } from './harness.ts';

before(start);
after(stop);

const places = (page: import('puppeteer-core').Page) => page.$$eval('a.pl[data-place]', (as) => as.map((a) => a.getAttribute('data-place')));

test('each Unova game shows its own places; a route lists its version exclusives', async () => {
  const { page, problems, close } = await open('/maps/');
  const names = await texts(page, '.map-card .name');
  assert.ok(names.includes('Black · White') && names.includes('Black 2 · White 2'), names.join());

  await page.goto(at('/maps/black-white/'), { waitUntil: 'networkidle0' });
  const bw = await places(page);
  assert.ok(bw.includes('liberty-garden') && !bw.includes('aspertia'));
  await page.click('a.pl[data-place="route-5"] .tag');
  await page.waitForFunction(() => location.hash === '#route-5');
  const notes = await page.$$eval('#route-5 tr[data-id]', (trs) => trs.map((t) => t.textContent ?? ''));
  assert.ok(notes.some((t) => t.includes('Gothita') && t.includes('Black only')));
  assert.ok(notes.some((t) => t.includes('Solosis') && t.includes('White only')));

  await page.goto(at('/maps/black-2-white-2/#aspertia'), { waitUntil: 'networkidle0' });
  const b2 = await places(page);
  assert.ok(b2.includes('aspertia') && b2.includes('humilau') && !b2.includes('liberty-garden'));
  assert.ok((await texts(page, '#aspertia .mon a')).includes('Snivy'));
  assert.deepEqual(problems, []);
  await close();
});

test('the post-game filter: the east in Black / White, the west in Black 2 / White 2', async () => {
  const { page, problems, close } = await open('/maps/black-white/');
  const dim = (id: string) => page.$eval(`[data-place="${id}"]`, (a) => a.classList.contains('dim'));
  await page.click('[data-stage-filter] [data-stage="post"]');
  assert.equal(await dim('route-14'), false);
  assert.equal(await dim('undella'), false);
  assert.equal(await dim('route-1'), true);

  await page.goto(at('/maps/black-2-white-2/'), { waitUntil: 'networkidle0' });
  await page.click('[data-stage-filter] [data-stage="post"]');
  assert.equal(await dim('route-1'), false);
  assert.equal(await dim('striaton'), false);
  assert.equal(await dim('route-14'), true);
  // Celestial Tower stays lit: Mesprit comes after the Hall of Fame.
  assert.equal(await dim('celestial-tower'), false);
  await page.goto(at('/maps/black-2-white-2/#celestial-tower'), { waitUntil: 'networkidle0' });
  const h3 = await texts(page, '#celestial-tower .stage h3');
  assert.match(h3[0], /^Main story/);
  assert.match(h3[1], /^After the Hall of Fame/);
  assert.deepEqual(problems, []);
  await close();
});
