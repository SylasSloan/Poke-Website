// The dex grid's browser script (src/components/DexGrid.astro): saved marks,
// filters, bulk marking, import / export. Reads progress through
// src/lib/storage.ts (migrating older saves) and applies it to the cards.
import {
  load, save, serialize, parseImport, merge, toggle, toggleFavorite, effective, marksIn, withMarks, markAll,
  gamesWith, migrationNotice, KEY, STATUSES, type SaveData, type Status, type Marks, type Mark,
} from '../lib/storage';
import { rangeIds, toMark, parseView, viewSearch, type View } from '../lib/dexview';
import { encodeSave, decodeSave, linkCode, LINK_KEY } from '../lib/share';
import { cardHtml, cardSearch, unpack, type GridCard } from '../lib/dexcard';

const root = document.querySelector<HTMLElement>('.dex')!;
const scope = root.dataset.scope!;
const national = scope === 'national';
const gameNames: Record<string, string> = JSON.parse(root.dataset.gameNames ?? '{}');
// Release order, as the games page lists them.
const gameOrder = new Map(Object.keys(gameNames).map((g, i) => [g, i]));
const inOrder = (gs: string[]) => [...gs].sort((a, b) => (gameOrder.get(a) ?? 99) - (gameOrder.get(b) ?? 99));

/**
 * One card in page order (a Pokémon in two sections is two entries), from
 * the page's JSON. Filters, counts and bulk marks use these; `el` is the
 * card once it is rendered (the first ones come in the HTML, the rest as
 * you scroll or filter: see fill()).
 */
interface Entry { id: number; group: string; types: string[]; search: string; card: GridCard; el: HTMLLIElement | null }
const entries: Entry[] = unpack(JSON.parse(document.getElementById('dex-data')!.textContent!)).map((card) => ({
  id: card.id, group: card.group, types: card.types, search: cardSearch(card), card, el: null,
}));
for (const el of root.querySelectorAll<HTMLLIElement>('.poke-card')) entries[Number(el.dataset.i)].el = el;
const entryIds = entries.map((e) => e.id);
const ids = new Set(entryIds);
const sections = [...root.querySelectorAll<HTMLElement>('[data-group-section]')];
const sectionOf = new Map(sections.map((s) => [s.dataset.groupSection!, s]));
const sectionTitle = (key: string) => sectionOf.get(key)?.dataset.title ?? key;
const notice = document.getElementById('notice')!;
const q = document.getElementById('q') as HTMLInputElement;
const typeBoxes = [...root.querySelectorAll<HTMLInputElement>('#types-pick input[type=checkbox]')];
const chips = [...root.querySelectorAll<HTMLButtonElement>('.gen-chip')];
const segBtns = [...root.querySelectorAll<HTMLButtonElement>('.seg-btn')];

let { data, migrated } = load(localStorage);
/**
 * What the filters show. From the URL (`?q=&status=&types=&dex=`) when it
 * has any of them, so a filtered view is a link; otherwise from the saved
 * prefs. Status and types are saved for every dex; the national dex also
 * remembers its generation chips, while a game's chips (its own regional
 * dexes) start clear on each visit.
 */
let view: View = parseView(location.search, {
  statuses: STATUSES, types: typeBoxes.map((b) => b.value), groups: sections.map((s) => s.dataset.groupSection!),
}) ?? {
  q: '',
  status: data.prefs.status ?? 'all',
  types: data.prefs.types ?? [],
  groups: national ? (data.prefs.generations ?? []).map(String) : [],
};
q.value = view.q;
/** Which entries the filters show, by position; updated by filter(). */
let shownNow: boolean[] = entries.map(() => true);
/** The last card whose Seen / Caught was clicked: one end of a shift-click range. */
let anchor: number | null = null;

function say(text: string) {
  notice.textContent = text;
  notice.hidden = false;
}
const first = migrationNotice(migrated, data);
if (first) say(first);

function commit(next: SaveData) {
  data = next;
  if (!save(localStorage, data)) say('Could not save: this browser refused to store progress (storage may be full or disabled). Your latest change may be lost on reload.');
}

/** What the cards show: this game's marks, or on the national dex its own plus every game's. */
const shown = (): Marks => (national ? effective(data) : marksIn(data, scope));

/** The marks being shown, as sets, from the last paint(); new cards are painted with them. */
let marks = { seen: new Set<number>(), caught: new Set<number>(), shiny: new Set<number>(), favorite: new Set<number>() };
let own = { seen: new Set<number>(), caught: new Set<number>(), shiny: new Set<number>() };

function paintCard({ id, el: card }: Entry) {
  if (!card) return;
  for (const btn of card.querySelectorAll<HTMLButtonElement>('[data-act]')) {
    const act = btn.dataset.act as keyof typeof marks;
    const on = marks[act].has(id);
    btn.setAttribute('aria-pressed', String(on));
    // National dex: a mark that comes only from a game is shown, but is undone in that game.
    btn.disabled = national && act !== 'favorite' && on && !own[act].has(id);
  }
  if (national) {
    const via = card.querySelector<HTMLElement>('.via')!;
    const where = inOrder(gamesWith(data, id, 'caught'));
    const list = (where.length ? where : inOrder(gamesWith(data, id, 'seen'))).map((g) => gameNames[g] ?? g);
    via.hidden = list.length === 0;
    via.textContent = list.length ? `${where.length ? 'Caught' : 'Seen'} in ${list.join(', ')}` : '';
  }
  card.classList.toggle('is-caught', marks.caught.has(id));
}

function paint() {
  const m = shown();
  const o = marksIn(data, scope);
  marks = { seen: new Set(m.seen), caught: new Set(m.caught), shiny: new Set(m.shiny), favorite: new Set(data.favorites) };
  own = { seen: new Set(o.seen), caught: new Set(o.caught), shiny: new Set(o.shiny) };
  const caughtByGroup = new Map<string, number>(), shinyByGroup = new Map<string, number>();
  const bump = (map: Map<string, number>, g: string) => map.set(g, (map.get(g) ?? 0) + 1);
  for (const e of entries) {
    paintCard(e);
    if (marks.caught.has(e.id)) bump(caughtByGroup, e.group);
    if (marks.shiny.has(e.id)) bump(shinyByGroup, e.group);
  }
  const count = (list: number[]) => list.filter((id) => ids.has(id)).length;
  for (const [kind, n] of [['seen', count(m.seen)], ['caught', count(m.caught)], ['shiny', count(m.shiny)]] as const) {
    root.querySelector(`[data-count="${kind}"]`)!.textContent = n.toLocaleString('en-US');
    (root.querySelector(`[data-fill="${kind}"]`) as HTMLElement).style.width = `${(n / ids.size) * 100}%`;
  }
  for (const el of root.querySelectorAll<HTMLElement>('[data-group-caught]')) {
    el.textContent = String(caughtByGroup.get(el.dataset.groupCaught!) ?? 0);
  }
  for (const el of root.querySelectorAll<HTMLElement>('[data-group-shiny]')) {
    el.textContent = String(shinyByGroup.get(el.dataset.groupShiny!) ?? 0);
  }
  filter();
}

// ---- Rendering the cards that aren't in the HTML yet.
const template = document.createElement('template');
/** Puts entry i's card in its section, in page order, painted. */
function render(i: number) {
  const e = entries[i];
  template.innerHTML = cardHtml(e.card, i, scope);
  const el = template.content.firstElementChild as HTMLLIElement;
  let next: HTMLLIElement | null = null;
  for (let j = i + 1; j < entries.length && entries[j].group === e.group; j++) if (entries[j].el) { next = entries[j].el; break; }
  sectionOf.get(e.group)!.querySelector('.grid')!.insertBefore(el, next);
  e.el = el;
  el.hidden = !shownNow[i];
  paintCard(e);
}
/** How far below the screen cards are rendered ahead. */
const AHEAD = 1500;
/**
 * Renders the cards the filters show, in page order, until the rendered
 * ones reach AHEAD px below the screen. Each section's sentinel (`.more`,
 * after its grid) marks how far it has got; a hidden card takes no room,
 * so a narrow filter renders its matches straight away.
 */
function fill() {
  const limit = innerHeight + AHEAD;
  for (const s of sections) {
    if (s.hidden) continue;
    const key = s.dataset.groupSection!;
    const more = s.querySelector<HTMLElement>('.more')!;
    let n = 0;
    for (let i = 0; i < entries.length; i++) {
      if (entries[i].group !== key || entries[i].el || !shownNow[i]) continue;
      if (n++ % 24 === 0 && more.getBoundingClientRect().top > limit) return;
      render(i);
    }
    if (more.getBoundingClientRect().top > limit) return;
  }
}
const nearScreen = new IntersectionObserver((seen) => { if (seen.some((x) => x.isIntersecting)) fill(); }, { rootMargin: `0px 0px ${AHEAD}px 0px` });
for (const s of sections) nearScreen.observe(s.querySelector('.more')!);
/** Printing shows every card. */
addEventListener('beforeprint', () => entries.forEach((e, i) => { if (!e.el) render(i); }));

function filter() {
  const status = view.status as Status;
  const types = new Set(view.types);
  const chosen = new Set(view.groups);
  const text = view.q.trim().toLowerCase().replace(/^#0*/, '');
  const { seen, caught, shiny, favorite: fav } = marks;

  const visibleGroups = new Set<string>();
  shownNow = entries.map(({ id, group, types: ts, search, el }) => {
    const ok =
      (chosen.size === 0 || chosen.has(group)) &&
      (types.size === 0 || ts.some((t) => types.has(t))) &&
      (!text || search.includes(text)) &&
      (status === 'all' ||
        (status === 'seen' && seen.has(id)) ||
        (status === 'caught' && caught.has(id)) ||
        (status === 'shiny' && shiny.has(id)) ||
        (status === 'missing' && !caught.has(id)) ||
        (status === 'favorites' && fav.has(id)));
    if (el) el.hidden = !ok;
    if (ok) visibleGroups.add(group);
    return ok;
  });
  for (const s of sections) s.hidden = !visibleGroups.has(s.dataset.groupSection!);
  document.getElementById('empty')!.hidden = visibleGroups.size > 0;
  fill();

  root.dataset.status = status; // the Missing view shows where to find each card
  for (const b of segBtns) b.setAttribute('aria-checked', String(b.dataset.status === status));
  for (const c of chips) c.setAttribute('aria-pressed', String(chosen.has(c.dataset.group!)));
  for (const box of typeBoxes) box.checked = types.has(box.value);
  document.getElementById('types-summary')!.textContent = types.size === 0 ? 'All' : types.size === 1 ? [...types][0].replace(/^./, (c) => c.toUpperCase()) : `${types.size} selected`;
}

/** Changes the view: saves it in prefs (not the filter text), writes it into the URL, filters. */
function setView(patch: Partial<View>) {
  view = { ...view, ...patch };
  if (!('q' in patch && Object.keys(patch).length === 1)) {
    commit({
      ...data,
      prefs: { ...data.prefs, status: view.status as Status, types: view.types, ...(national ? { generations: view.groups.map(Number) } : {}) },
    });
  }
  history.replaceState(history.state, '', location.pathname + viewSearch(view, location.search) + location.hash);
  filter();
}

// ---- Bulk marking: a shift-click range or a section's "Mark all", with undo.
const undoText = document.getElementById('undo-text')!;
const undoBtn = document.getElementById('undo-btn') as HTMLButtonElement;
/** The save before the last bulk action, while its Undo is offered. */
let undoTo: SaveData | null = null;
function undoNotice(text: string, before: SaveData | null = null) {
  undoTo = before;
  undoText.textContent = text;
  undoBtn.hidden = !before;
}
const clearUndo = () => undoNotice('');
undoBtn.addEventListener('click', () => {
  if (!undoTo) return;
  commit(undoTo);
  paint();
  undoNotice('Undone.');
});

function bulk(mark: Mark, list: number[], where: string) {
  // Only what isn't marked yet; on the national dex, marks from games stay theirs.
  const add = toMark(list, shown()[mark]);
  if (add.length === 0) {
    undoNotice(`Nothing to mark: everything shown ${where} is already ${mark}.`);
    return;
  }
  const before = data;
  commit(markAll(data, scope, mark, add));
  paint();
  undoNotice(`Marked ${add.length} ${where} as ${mark}.`, before);
}

// Shift-click would otherwise select the text between the two cards.
root.addEventListener('mousedown', (e) => {
  if (e.shiftKey && (e.target as Element).closest('.poke-card .mark')) e.preventDefault();
});

// One listener for every card button.
root.addEventListener('click', (e) => {
  const btn = (e.target as Element).closest<HTMLButtonElement>('.poke-card [data-act]');
  if (!btn || btn.disabled) return;
  const card = btn.closest<HTMLLIElement>('.poke-card')!;
  const id = Number(card.dataset.id);
  const act = btn.dataset.act!;
  const at = Number(card.dataset.i);
  if (act === 'favorite') {
    commit(toggleFavorite(data, id));
  } else if (e.shiftKey && anchor !== null && anchor !== at) {
    const from = anchor;
    anchor = at;
    bulk(act as Mark, rangeIds(entryIds, shownNow, from, at), 'in that range');
    return;
  } else {
    anchor = at;
    clearUndo();
    commit(toggle(data, scope, act as Mark, id));
  }
  paint();
});

for (const b of root.querySelectorAll<HTMLButtonElement>('[data-bulk]')) {
  b.addEventListener('click', () => {
    const key = b.dataset.section!;
    const list = entries.filter((e, i) => e.group === key && shownNow[i]).map((e) => e.id);
    bulk(b.dataset.bulk as Mark, list, `in ${sectionTitle(key)}`);
  });
}

for (const b of segBtns) b.addEventListener('click', () => setView({ status: b.dataset.status! }));
// Arrow keys move between the status options, as a radio group should.
root.querySelector('.seg')!.addEventListener('keydown', (e) => {
  const k = (e as KeyboardEvent).key;
  if (k !== 'ArrowRight' && k !== 'ArrowLeft') return;
  const i = STATUSES.indexOf(view.status as Status);
  const next = STATUSES[(i + (k === 'ArrowRight' ? 1 : STATUSES.length - 1)) % STATUSES.length];
  setView({ status: next });
  segBtns.find((b) => b.dataset.status === next)?.focus();
});
for (const c of chips) c.addEventListener('click', () => {
  const g = c.dataset.group!;
  // Chips stay in page order in the URL.
  const next = view.groups.includes(g) ? view.groups.filter((x) => x !== g) : [...view.groups, g];
  setView({ groups: chips.map((x) => x.dataset.group!).filter((x) => next.includes(x)) });
});
for (const box of typeBoxes) box.addEventListener('change', () => {
  setView({ types: typeBoxes.filter((b) => b.checked).map((b) => b.value) });
});
document.getElementById('types-clear')!.addEventListener('click', () => setView({ types: [] }));
q.addEventListener('input', () => setView({ q: q.value }));

// Export (the whole save, every game) / import.
document.getElementById('export')!.addEventListener('click', () => {
  const blob = new Blob([serialize(data)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `pokedex-progress-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
});
const fileInput = document.getElementById('import-file') as HTMLInputElement;
document.getElementById('import')!.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', async () => {
  const file = fileInput.files?.[0];
  fileInput.value = '';
  if (!file) return;
  try {
    const incoming = parseImport(await file.text());
    clearUndo();
    if (national) {
      const m = effective(incoming);
      const replace = confirm(
        `This file has ${m.seen.length} seen, ${m.caught.length} caught and ${incoming.favorites.length} favorites` +
        ` (${Object.keys(incoming.games).length} games).\n\n` +
        'OK: replace all your progress with it.\nCancel: add it to your progress.');
      commit(replace ? { ...incoming, prefs: data.prefs } : merge(data, incoming));
      say(replace ? 'Progress replaced from the imported file.' : 'Imported progress was added to yours.');
    } else {
      // A game's dex imports into that game only: the file's marks for this
      // game if it has them, otherwise everything in it (an older export).
      const own = incoming.games[scope];
      const m = own ?? effective(incoming);
      const name = root.querySelector('h1')!.textContent;
      const replace = confirm(
        `${own ? `For ${name}, this file has` : 'This file has'} ${m.seen.length} seen and ${m.caught.length} caught.\n\n` +
        `OK: replace your ${name} progress with it.\nCancel: add it to your ${name} progress.`);
      const cur = marksIn(data, scope);
      const next = replace ? m : { seen: [...cur.seen, ...m.seen], caught: [...cur.caught, ...m.caught], shiny: [...cur.shiny, ...m.shiny] };
      commit(withMarks(data, scope, next));
      say(replace ? `${name} progress replaced from the imported file.` : `Imported progress was added to ${name}.`);
    }
    paint();
  } catch (err) {
    say(`Import failed: ${(err as Error).message}`);
  }
});

// ---- Progress link: the save in a URL fragment (`/national/#p=...`).
document.getElementById('share')!.addEventListener('click', async () => {
  const link = new URL(root.dataset.nationalUrl!, location.href);
  link.hash = `${LINK_KEY}=${await encodeSave(data)}`;
  try {
    await navigator.clipboard.writeText(link.href);
    say('Progress link copied. Opening it offers to replace or add to the progress in that browser. It holds your whole save; for very big saves, Export is safer.');
  } catch {
    // No clipboard (an old browser, or permission refused): let them copy it by hand.
    prompt('Copy this progress link:', link.href);
  }
});

/** Removes `#p=` from the address (keeping anything else in the fragment). */
function dropLinkFromUrl() {
  const rest = new URLSearchParams(location.hash.replace(/^#/, ''));
  rest.delete(LINK_KEY);
  const hash = rest.toString();
  history.replaceState(history.state, '', location.pathname + location.search + (hash ? `#${hash}` : ''));
}

const offerBox = document.getElementById('link-offer')!;
/** The save from a progress link, while Replace / Add / Ignore is offered. */
let offered: SaveData | null = null;
async function offerLink() {
  const code = linkCode(location.hash);
  if (!code) return;
  try {
    offered = await decodeSave(code);
  } catch (err) {
    offered = null;
    offerBox.hidden = true;
    say(`${(err as Error).message} Nothing was changed.`);
    dropLinkFromUrl();
    return;
  }
  const m = effective(offered);
  const games = Object.keys(offered.games).length;
  document.getElementById('offer-text')!.textContent =
    `This progress link has ${m.seen.length} seen, ${m.caught.length} caught, ${m.shiny.length} shiny and ${offered.favorites.length} favorites` +
    ` (${games} ${games === 1 ? 'game' : 'games'}). Use it here?`;
  offerBox.hidden = false;
  offerBox.querySelector<HTMLButtonElement>('[data-offer="merge"]')!.focus();
}
offerBox.addEventListener('click', (e) => {
  const choice = (e.target as Element).closest<HTMLElement>('[data-offer]')?.dataset.offer;
  if (!choice || !offered) return;
  const incoming = offered;
  offered = null;
  offerBox.hidden = true;
  dropLinkFromUrl();
  if (choice === 'ignore') { say('The progress link was not used.'); return; }
  clearUndo();
  commit(choice === 'replace' ? { ...incoming, prefs: data.prefs } : merge(data, incoming));
  say(choice === 'replace' ? 'Progress replaced from the link.' : 'The link\'s progress was added to yours.');
  paint();
});
offerLink();
// A link pasted into a tab that already shows a dex only changes the fragment.
window.addEventListener('hashchange', offerLink);

// Keep tabs in sync: another tab saving progress updates this one.
window.addEventListener('storage', (e) => {
  if (e.key !== KEY) return;
  data = load(localStorage).data;
  clearUndo();
  paint();
});

paint();
