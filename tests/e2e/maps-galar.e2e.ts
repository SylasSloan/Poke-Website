// Browser tests: the Galar map (/maps/sword-shield/), whose panels load when opened.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, stop, open, at, texts } from './harness.ts';

before(start);
after(stop);

test('Galar: a Wild Area zone loads its panel on click; the stage filter applies to it', async () => {
  const { page, problems, close } = await open('/maps/');
  assert.ok((await texts(page, '.map-card .name')).includes('Sword · Shield'));
  await Promise.all([page.waitForNavigation(), page.click('.map-card[href$="/maps/sword-shield/"]')]);
  assert.deepEqual(await texts(page, '.area-label'), ['Wild Area', 'Crown Tundra', 'Isle of Armor']);
  assert.equal(await page.$('#bridge-field table'), null, 'tables are not in the page');

  await page.click('[data-stage-filter] [data-stage="post"]');
  await page.click('a.pl[data-place="bridge-field"] text');
  await page.waitForSelector('#bridge-field table');
  assert.deepEqual((await texts(page, '#bridge-field .stage h3')).map((h) => h.replace(/ \d+ Pokémon$/, '')), ['Main story', 'After the Hall of Fame']);
  assert.equal(await page.$eval('#bridge-field [data-stage-block="story"]', (b) => (b as HTMLElement).hidden), true);
  assert.equal(await page.$eval('#bridge-field [data-stage-block="post"]', (b) => (b as HTMLElement).hidden), false);
  assert.deepEqual(problems, []);
  await close();
});

test('Galar: opening a place by its link loads it, and caught ticks show', async () => {
  const { page, problems, close } = await open('/');
  await page.evaluate(() => localStorage.setItem('pokedex.v3', JSON.stringify({
    version: 3, national: { seen: [], caught: [], shiny: [] }, favorites: [], prefs: {},
    games: { 'sword-shield': { seen: [831], caught: [831], shiny: [] } },
  })));
  await page.goto(at('/maps/sword-shield/#rolling-fields'), { waitUntil: 'networkidle0' });
  await page.waitForSelector('#rolling-fields table');
  const wooloo = await page.$$eval('#rolling-fields tr[data-id="831"] .got', (g) => g.map((x) => (x as HTMLElement).hidden));
  assert.ok(wooloo.length > 0 && wooloo.every((h) => h === false), 'Wooloo is ticked');
  assert.deepEqual(problems, []);
  await close();
});
