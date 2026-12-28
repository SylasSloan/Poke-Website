// Browser tests: bulk marking (shift-click ranges, "Mark all" per section, undo).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import type { Page } from 'puppeteer-core';
import { start, stop, open, at } from './harness.ts';

before(start);
after(stop);

const count = (page: Page, kind: string) => page.$eval(`[data-count="${kind}"]`, (el) => el.textContent!.trim());
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('pokedex.v3') ?? 'null'));
async function shiftClick(page: Page, sel: string) {
  await page.keyboard.down('Shift');
  await page.click(sel);
  await page.keyboard.up('Shift');
}

test('shift-click marks the range from the last clicked card, and Undo restores the save', async () => {
  const { page, problems, close } = await open('/games/red-blue/');
  await page.click('.poke-card[data-id="1"] [data-act="caught"]');
  assert.equal(await page.$eval('#undo-text', (e) => e.textContent), '', 'a single mark offers no undo');
  await shiftClick(page, '.poke-card[data-id="10"] [data-act="caught"]');
  assert.equal(await count(page, 'caught'), '10');
  assert.equal(await page.$eval('#undo', (e) => e.getAttribute('role')), 'status');
  assert.match(await page.$eval('#undo-text', (e) => e.textContent!), /Marked 9 in that range as caught/);
  assert.equal(await page.$eval('[data-group-caught]', (e) => e.textContent), '10');
  await page.click('#undo-btn');
  assert.equal(await count(page, 'caught'), '1');
  assert.deepEqual((await saved(page)).games['red-blue'].caught, [1]);
  assert.equal(await page.$eval('#undo-btn', (b) => (b as HTMLElement).hidden), true);
  assert.equal(await page.evaluate(() => getSelection()!.toString()), '', 'shift-click selects no text');
  assert.deepEqual(problems, []);
  await close();
});

test('a range only marks the cards the filters show', async () => {
  const { page, problems, close } = await open('/national/');
  await page.click('#types-pick summary');
  await page.click('#types-pick input[value="fire"]');
  await page.click('#types-pick summary');
  await page.click('.poke-card[data-id="4"] [data-act="seen"]');
  await shiftClick(page, '.poke-card[data-id="38"] [data-act="seen"]');
  // Charmander, Charmeleon, Charizard, Vulpix, Ninetales.
  assert.deepEqual((await saved(page)).national.seen, [4, 5, 6, 37, 38]);
  assert.deepEqual(problems, []);
  await close();
});

test('"Mark all" marks a section; on the national dex, game-only marks stay with their game', async () => {
  const { page, problems, close } = await open('/games/sword-shield/');
  await page.click('[data-bulk="seen"][data-section="galar"]');
  assert.equal(await count(page, 'seen'), '400');
  assert.match(await page.$eval('#undo-text', (e) => e.textContent!), /Marked 400 in Galar as seen/);
  await page.click('#undo-btn');
  assert.equal(await count(page, 'seen'), '0');

  await page.goto(at('/games/red-blue/'), { waitUntil: 'networkidle0' });
  await page.click('.poke-card[data-id="25"] [data-act="caught"]');
  await page.goto(at('/national/'), { waitUntil: 'networkidle0' });
  await page.click('[data-bulk="caught"][data-section="1"]');
  assert.match(await page.$eval('#undo-text', (e) => e.textContent!), /Marked 150 in Generation I as caught/);
  const s = await saved(page);
  assert.equal(s.national.caught.length, 150);
  assert.ok(!s.national.caught.includes(25), 'Pikachu stays caught in Red / Blue only');
  assert.equal(await page.$eval('.poke-card[data-id="25"] [data-act="caught"]', (b) => (b as HTMLButtonElement).disabled), true);
  assert.equal(await count(page, 'caught'), '151');
  // Everything already marked: nothing to undo.
  await page.click('[data-bulk="caught"][data-section="1"]');
  assert.match(await page.$eval('#undo-text', (e) => e.textContent!), /Nothing to mark/);
  assert.equal(await page.$eval('#undo-btn', (b) => (b as HTMLElement).hidden), true);
  assert.deepEqual(problems, []);
  await close();
});

test('bulk buttons and the undo notice read well in dark mode', async () => {
  const { page, problems, close } = await open('/404');
  await page.evaluate(() => localStorage.setItem('pokedex.theme', 'dark'));
  await page.goto(at('/games/red-blue/'), { waitUntil: 'networkidle0' });
  await page.click('[data-bulk="seen"][data-section="kanto"]');
  const colors = await page.evaluate(() => {
    const rgb = (el: Element, p: 'color' | 'backgroundColor') => getComputedStyle(el)[p];
    return {
      undoBg: rgb(document.getElementById('undo')!, 'backgroundColor'),
      undoInk: rgb(document.getElementById('undo')!, 'color'),
      btnBg: rgb(document.querySelector('[data-bulk]')!, 'backgroundColor'),
    };
  });
  assert.equal(colors.undoBg, 'rgb(37, 42, 51)'); // --table-head (dark)
  assert.equal(colors.undoInk, 'rgb(236, 235, 231)'); // --ink (dark)
  assert.equal(colors.btnBg, 'rgb(27, 31, 38)'); // --surface (dark)
  assert.deepEqual(problems.filter((p) => !p.includes('/404')), []);
  await close();
});
