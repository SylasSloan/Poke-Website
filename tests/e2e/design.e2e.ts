// Browser tests: the phone header (one row, menu, search) and dark mode.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import type { Page } from 'puppeteer-core';
import { start, stop, open, at } from './harness.ts';

before(start);
after(stop);

const PHONE = { width: 390, height: 844 };
const visible = (page: Page, sel: string) =>
  page.$eval(sel, (el) => { const r = el.getBoundingClientRect(); return getComputedStyle(el).display !== 'none' && r.width > 0 && r.height > 0; });
const focused = (page: Page) => page.evaluate(() => {
  const el = document.activeElement as HTMLElement | null;
  return el ? (el.id || el.className || el.tagName) : '';
});

test('phone header is one row; the menu opens and closes with the keyboard', async () => {
  const { page, problems, close } = await open('/stats/', PHONE);
  // Brand, search, theme and menu share one row; the links are folded away.
  const header = await page.$eval('.site-header', (h) => h.getBoundingClientRect().height);
  assert.ok(header < 64, `header is ${header}px tall`);
  const mids = await page.$$eval('.brand, .search-open, .theme-toggle, .menu-toggle', (els) => els.map((e) => { const r = e.getBoundingClientRect(); return Math.round(r.top + r.height / 2); }));
  assert.equal(new Set(mids).size, 1, `vertical centres ${mids}`);
  assert.equal(await visible(page, '#site-menu'), false);
  assert.equal(await visible(page, '#global-search'), false);

  // Keyboard: Enter on the menu button opens it and focuses the first link.
  await page.focus('.menu-toggle');
  await page.keyboard.press('Enter');
  assert.equal(await page.$eval('.menu-toggle', (b) => b.getAttribute('aria-expanded')), 'true');
  assert.equal(await visible(page, '#site-menu'), true);
  assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Pokédex');
  // The current section keeps its active styling.
  assert.equal(await page.$eval('#site-menu [aria-current="page"]', (a) => a.textContent), 'Stats');
  // Escape closes it and puts focus back on the button.
  await page.keyboard.press('Escape');
  assert.equal(await page.$eval('.menu-toggle', (b) => b.getAttribute('aria-expanded')), 'false');
  assert.equal(await visible(page, '#site-menu'), false);
  assert.match(await focused(page), /menu-toggle/);

  // A click outside closes it too.
  await page.click('.menu-toggle');
  assert.equal(await visible(page, '#site-menu'), true);
  await page.mouse.click(4, 800); // the page margin, below the panel
  assert.equal(await visible(page, '#site-menu'), false);
  assert.deepEqual(problems, []);
  await close();
});

test('phone search button and "/" open the search box over the header', async () => {
  const { page, problems, close } = await open('/', PHONE);
  await page.click('.search-open');
  assert.equal(await visible(page, '#global-search'), true);
  assert.equal(await focused(page), 'global-search');
  await page.keyboard.type('pikach');
  await page.waitForSelector('#search-results:not([hidden]) a');
  // Escape closes the results first, then folds the box back to the button.
  await page.keyboard.press('Escape');
  assert.equal(await page.$eval('#search-results', (r) => (r as HTMLElement).hidden), true);
  await page.keyboard.press('Escape');
  assert.equal(await visible(page, '#global-search'), false);
  assert.match(await focused(page), /search-open/);
  // The "/" shortcut works on phones as well.
  await page.keyboard.press('/');
  assert.equal(await visible(page, '#global-search'), true);
  assert.equal(await focused(page), 'global-search');
  assert.deepEqual(problems, []);
  await close();
});

test('desktop header keeps the links and search box; no phone buttons', async () => {
  const { page, problems, close } = await open('/');
  assert.equal(await visible(page, '#site-menu'), true);
  assert.equal(await visible(page, '#global-search'), true);
  assert.equal(await visible(page, '.menu-toggle'), false);
  assert.equal(await visible(page, '.search-open'), false);
  assert.equal(await visible(page, '.theme-toggle'), true);
  await page.keyboard.press('/');
  assert.equal(await focused(page), 'global-search');
  assert.deepEqual(problems, []);
  await close();
});

test('the theme toggle switches, persists across reloads, and clears back to the system', async () => {
  const { page, problems, close } = await open('');
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]);
  await page.goto(at('/types/'), { waitUntil: 'networkidle0' });
  const theme = () => page.evaluate(() => document.documentElement.dataset.theme);
  const paper = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  assert.equal(await theme(), 'light');
  const lightPaper = await paper();
  assert.equal(await page.$eval('.theme-toggle', (b) => b.getAttribute('aria-pressed')), 'false');

  await page.click('.theme-toggle');
  assert.equal(await theme(), 'dark');
  assert.equal(await page.$eval('.theme-toggle', (b) => b.getAttribute('aria-pressed')), 'true');
  assert.notEqual(await paper(), lightPaper);
  assert.equal(await page.evaluate(() => localStorage.getItem('pokedex.theme')), 'dark');

  await page.reload({ waitUntil: 'networkidle0' });
  assert.equal(await theme(), 'dark');
  assert.equal(await page.$eval('.theme-toggle', (b) => b.getAttribute('aria-pressed')), 'true');

  // Back to light, which is what the system shows: the stored choice goes.
  await page.click('.theme-toggle');
  assert.equal(await theme(), 'light');
  assert.equal(await page.evaluate(() => localStorage.getItem('pokedex.theme')), null);
  assert.deepEqual(problems, []);
  await close();
});

test('with no stored choice the system dark setting is followed, before first paint', async () => {
  const { page, problems, close } = await open('');
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]);
  // The attribute is already set when the first stylesheet could apply.
  await page.evaluateOnNewDocument(() => {
    document.addEventListener('DOMContentLoaded', () => {
      (window as unknown as { themeAtReady: string }).themeAtReady = document.documentElement.dataset.theme ?? '';
    });
  });
  await page.goto(at('/pokemon/charizard/'), { waitUntil: 'networkidle0' });
  assert.equal(await page.evaluate(() => (window as unknown as { themeAtReady: string }).themeAtReady), 'dark');
  assert.equal(await page.$eval('.theme-toggle', (b) => b.getAttribute('aria-pressed')), 'true');
  // A stored choice wins over the system.
  await page.evaluate(() => localStorage.setItem('pokedex.theme', 'light'));
  await page.reload({ waitUntil: 'networkidle0' });
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'light');
  // The system changing does not override a stored choice; clearing it does follow.
  await page.evaluate(() => localStorage.removeItem('pokedex.theme'));
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]);
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]);
  await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark');
  assert.deepEqual(problems, []);
  await close();
});

test('tablet and small-laptop widths keep the eight links on one row', async () => {
  for (const width of [700, 900, 1100, 1120, 1280]) {
    const { page, problems, close } = await open('/', { width, height: 800 });
    const tops = await page.$$eval('#site-menu a', (as) => [...new Set(as.map((a) => Math.round(a.getBoundingClientRect().top)))]);
    assert.equal(tops.length, 1, `links on ${tops.length} rows at ${width} px`);
    assert.equal(await page.$$eval('#site-menu a', (as) => as.length), 8);
    assert.deepEqual(problems, []);
    await close();
  }
});
