// Shared set-up for the browser tests (tests/e2e/*.e2e.ts, `npm run e2e`).
// Serves the built site (dist/, so run `npm run build` first) with
// `astro preview`, drives an installed Edge or Chrome through puppeteer-core,
// and gives each test a fresh browser context (its own localStorage) that
// records page errors, console errors and failed requests to the site.
import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import puppeteer, { type Browser, type Page } from 'puppeteer-core';

const ROOT = path.resolve(import.meta.dirname, '../..');
const PORT = Number(process.env.E2E_PORT ?? 4399);
// The build's base path: "/" locally, "/Poke-Website/" in CI (SITE_BASE).
const BASE = (process.env.SITE_BASE ?? '/').replace(/\/?$/, '/');
export const ORIGIN = `http://127.0.0.1:${PORT}`;
/** A site path ("/national/") as a full URL under the base path. */
export const at = (p = '/') => ORIGIN + BASE + p.replace(/^\//, '');

const BROWSERS = [
  process.env.PUPPETEER_EXECUTABLE_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];

function findBrowser(): string {
  const hit = BROWSERS.find((p) => p && fs.existsSync(p));
  if (!hit) throw new Error('No Edge or Chrome found. Set PUPPETEER_EXECUTABLE_PATH to a Chromium-based browser.');
  return hit;
}

let server: ChildProcess | undefined;
let browser: Browser | undefined;

async function waitForServer(url: string, ms = 30_000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { if ((await fetch(url)).ok) return; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`The site did not start at ${url}`);
}

/** Starts the preview server and the browser (once per test file). */
export async function start(): Promise<Browser> {
  if (!fs.existsSync(path.join(ROOT, 'dist', 'index.html'))) throw new Error('No dist/: run `npm run build` first.');
  server = spawn(process.execPath, [path.join(ROOT, 'node_modules/astro/bin/astro.mjs'), 'preview', '--port', String(PORT), '--host', '127.0.0.1'],
    { cwd: ROOT, stdio: 'ignore' });
  await waitForServer(at('/'));
  browser = await puppeteer.launch({ executablePath: findBrowser(), headless: true, args: ['--no-sandbox'] });
  return browser;
}

export async function stop() {
  await browser?.close();
  server?.kill();
}

export interface TestPage {
  page: Page;
  /** Page errors, console errors and failed requests to the site itself. */
  problems: string[];
  close(): Promise<void>;
}

/** A page in a fresh browser context: empty localStorage, no shared state. */
export async function open(path = '/', viewport = { width: 1280, height: 900 }): Promise<TestPage> {
  const context = await browser!.createBrowserContext();
  const page = await context.newPage();
  await page.setViewport(viewport);
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(`page error: ${e}`));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`console: ${m.text()}`); });
  // Only the site's own files fail a test; the sprite host's are its business.
  page.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(ORIGIN)) problems.push(`${r.status()} ${r.url()}`); });
  page.on('requestfailed', (r) => { if (r.url().startsWith(ORIGIN)) problems.push(`failed ${r.url()}`); });
  if (path) await page.goto(at(path), { waitUntil: 'networkidle0' });
  return { page, problems, close: () => context.close() };
}

/** Text of every element matching a selector. */
export const texts = (page: Page, sel: string) => page.$$eval(sel, (els) => els.map((e) => (e.textContent ?? '').trim()));

/** A temporary folder for downloads and import files. */
export const tempDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'pokedex-e2e-'));
