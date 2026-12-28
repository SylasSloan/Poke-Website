// Browser tests: a Pokémon page opened from a game's dex (?game=) shows itself
// as part of that game (7.3).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, stop, open, at } from './harness.ts';

before(start);
after(stop);

test('?game= sets the breadcrumb, number, sprite, move tab, locations and pager', async () => {
  const { page, problems, close } = await open('/pokemon/charmander/?game=red-blue');
  const crumb = await page.$eval('[data-crumb-dex]', (a) => ({ text: a.textContent, href: (a as HTMLAnchorElement).href }));
  assert.equal(crumb.text, 'Red · Blue');
  assert.ok(crumb.href.endsWith('/games/red-blue/'), crumb.href);
  assert.equal(await page.$eval('[data-form-panel="charmander"] [data-game-label]', (s) => s.textContent), ' · #004 in Kanto');
  const sprite = await page.$eval('[data-game-sprite="charmander"]', (i) => ({ src: (i as HTMLImageElement).src, hidden: (i as HTMLImageElement).hidden }));
  assert.equal(sprite.hidden, false);
  assert.match(sprite.src, /red-blue/);
  await page.waitForFunction(() => document.querySelector<HTMLElement>('[data-moves]')?.dataset.game === 'red-blue');
  const opened = await page.$$eval('[data-form-panel="charmander"] details[data-versions]', (ds) =>
    ds.filter((d) => (d as HTMLDetailsElement).open).map((d) => (d as HTMLElement).dataset.versions));
  assert.ok(opened.length > 0 && opened.every((v) => /\b(red|blue)\b/.test(v!)), opened.join(' | '));
  assert.equal(await page.$eval('[data-track-scope]', (p) => p.textContent), 'Marks for Red · Blue');

  const next = await page.$eval('[data-pager] a[rel="next"]', (a) => (a as HTMLAnchorElement).href);
  assert.ok(next.includes('/pokemon/charmeleon/') && next.includes('game=red-blue'), next);
  // → goes there; ← comes back.
  await page.mouse.click(5, 300);
  await Promise.all([page.waitForNavigation(), page.keyboard.press('ArrowRight')]);
  assert.ok(page.url().includes('/pokemon/charmeleon/?game=red-blue'), page.url());
  await Promise.all([page.waitForNavigation(), page.keyboard.press('ArrowLeft')]);
  assert.ok(page.url().includes('/pokemon/charmander/?game=red-blue'), page.url());
  assert.deepEqual(problems, []);
  await close();
});

test('marks on a game-aware page go to that game', async () => {
  const { page, problems, close } = await open('/pokemon/charmander/?game=red-blue');
  await page.click('[data-form-panel="charmander"] [data-track="caught"]');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('pokedex.v3')!));
  assert.deepEqual(saved.games['red-blue'].caught, [4]);
  assert.deepEqual(saved.national.caught, []);
  // Without ?game= the national page shows it, locked (it comes from the game).
  await page.goto(at('/pokemon/charmander/'), { waitUntil: 'networkidle0' });
  const btn = await page.$eval('[data-form-panel="charmander"] [data-track="caught"]', (b) => ({
    pressed: b.getAttribute('aria-pressed'), disabled: (b as HTMLButtonElement).disabled,
  }));
  assert.deepEqual(btn, { pressed: 'true', disabled: true });
  assert.equal(await page.$eval('[data-crumb-dex]', (a) => a.textContent), 'Pokédex');
  assert.deepEqual(problems, []);
  await close();
});

test("a game's own form opens, and its neighbours keep theirs", async () => {
  const { page, problems, close } = await open('/pokemon/raticate/?game=sun-moon');
  assert.equal(await page.$eval('[data-form-tabs] [aria-selected="true"]', (b) => (b as HTMLElement).dataset.form), 'raticate-alola');
  const prev = await page.$eval('[data-pager] a[rel="prev"]', (a) => (a as HTMLAnchorElement).href);
  assert.ok(prev.includes('/pokemon/rattata/') && prev.includes('form=rattata-alola'), prev);
  assert.deepEqual(problems, []);
  await close();
});
