// Shared set-up for the browser tests (tests/e2e/*.e2e.ts, `npm run e2e`).
// Serves the built site (dist/, so run `npm run build` first) with
// `astro preview`, drives an installed Edge or Chrome through puppeteer-core,
// and gives each test a fresh browser context (its own localStorage) that
// records page errors, console errors and failed requests to the site.
import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import puppeteer, { type Browser, type Page } from 'puppeteer-core';

const ROOT = path.resolve(import.meta.dirname, '../..');
// The build's base path: "/" locally, "/Poke-Website/" in CI (SITE_BASE).
const BASE = (process.env.SITE_BASE ?? '/').replace(/\/?$/, '/');
// A free port unless E2E_PORT is set, so two test runs (or a dev server
// already on a port) never answer for each other. Set in start().
let ORIGIN = '';
/** A site path ("/national/") as a full URL under the base path. */
export const at = (p = '/') => ORIGIN + BASE + p.replace(/^\//, '');

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address() as net.AddressInfo;
      srv.close(() => resolve(port));
    });
  });
}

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
  const port = process.env.E2E_PORT ? Number(process.env.E2E_PORT) : await freePort();
  ORIGIN = `http://127.0.0.1:${port}`;
  // --strictPort-like check: if something already answers, it isn't our build.
  if (await fetch(ORIGIN).then(() => true, () => false)) throw new Error(`Port ${port} is already in use; set E2E_PORT to a free port.`);
  server = spawn(process.execPath, [path.join(ROOT, 'node_modules/astro/bin/astro.mjs'), 'preview', '--port', String(port), '--host', '127.0.0.1'],
    { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
  // Astro runs one preview server per project; if it quits, say why.
  let output = '';
  server.stdout!.on('data', (d) => { output += d; });
  server.stderr!.on('data', (d) => { output += d; });
  const exited = new Promise<never>((_, reject) => server!.once('exit', (code) =>
    reject(new Error(`astro preview exited (${code}) before the site was up:\n${output.trim()}`))));
  await Promise.race([waitForServer(at('/')), exited]);
  exited.catch(() => {}); // stop() kills it later on purpose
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

const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');

/** A page in a fresh browser context: empty localStorage, no shared state. */
export async function open(path = '/', viewport = { width: 1280, height: 900 }): Promise<TestPage> {
  const context = await browser!.createBrowserContext();
  const page = await context.newPage();
  await page.setViewport(viewport);
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(`page error: ${e}`));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`console: ${m.text()}`); });
  // Only the site's own files fail a test; the sprite host's are its business.
  const origin = ORIGIN;
  // Sprites come from an outside host that rate-limits (HTTP 429) under load;
  // answer outside image requests here with a 1×1 PNG so tests never depend on it.
  await page.setRequestInterception(true);
  page.on('request', (r) => {
    if (r.isInterceptResolutionHandled()) return;
    if (!r.url().startsWith(origin) && r.resourceType() === 'image') r.respond({ status: 200, contentType: 'image/png', body: PIXEL });
    else r.continue();
  });
  page.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(origin)) problems.push(`${r.status()} ${r.url()}`); });
  page.on('requestfailed', (r) => { if (r.url().startsWith(origin)) problems.push(`failed ${r.url()}`); });
  if (path) await page.goto(at(path), { waitUntil: 'networkidle0' });
  return { page, problems, close: () => context.close() };
}

/** Text of every element matching a selector. */
export const texts = (page: Page, sel: string) => page.$$eval(sel, (els) => els.map((e) => (e.textContent ?? '').trim()));

/** A temporary folder for downloads and import files. */
export const tempDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'pokedex-e2e-'));
