// Move tables for the Pokémon page. Every game's learnset for every form would
// be ~100 MB of prebuilt HTML across the site, so each page embeds a compact
// JSON payload instead (built by movesPayload() in data.ts) and this module
// turns one game of it into HTML. It runs at build time for the first tab and
// in the browser when the reader switches form, generation or game.

import { TYPE_COLOR, typeInk, typeName, isType } from './types.ts';
import { url } from './url.ts';

/** [slug, name, type, category, power, accuracy, pp] */
export type MoveRow = [string, string, string, string | null, number | null, number | null, number | null];

/** One game's learnset. Numbers are indexes into MovesPayload.moves. */
export interface GameMoves {
  l: [number, number][]; // level up: [level (0 = on evolution), move]
  m: [string, number][]; // machines, already labelled and sorted: [label, move]
  e: number[];           // egg moves
  t: number[];           // tutor
  o: [string, number][]; // other ways: [how, move]
}

export interface GameInfo { slug: string; name: string; gen: number }

export interface MovesPayload {
  moves: MoveRow[];
  games: GameInfo[]; // every game any form has, oldest first
  /** form slug -> game slug -> moves, or the slug of a form whose moves it shares. */
  forms: Record<string, Record<string, GameMoves> | string>;
}

export function formGames(p: MovesPayload, form: string): Record<string, GameMoves> {
  let f = p.forms[form];
  for (let i = 0; typeof f === 'string' && i < 4; i++) f = p.forms[f];
  return typeof f === 'object' && f ? f : {};
}

/** Games this form has moves in, oldest first. */
export function gamesFor(p: MovesPayload, form: string): GameInfo[] {
  const games = formGames(p, form);
  return p.games.filter((g) => games[g.slug]);
}

/** The tab to open first: the newest game with a level-up list, else the newest game. */
export function defaultGame(games: GameInfo[], data: Record<string, GameMoves>): GameInfo | undefined {
  for (let i = games.length - 1; i >= 0; i--) if (data[games[i].slug]?.l.length) return games[i];
  return games[games.length - 1];
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const CAT_LABEL: Record<string, string> = { physical: 'Physical', special: 'Special', status: 'Status' };

function row(first: string, m: MoveRow): string {
  const [slug, name, type, cat, power, acc, pp] = m;
  const badge = isType(type)
    ? `<span class="mv-type" style="--badge-bg:${TYPE_COLOR[type]};--badge-ink:${typeInk(type)}">${typeName(type)}</span>`
    : `<span class="mv-type">${esc(typeName(type))}</span>`;
  const icon = cat && CAT_LABEL[cat]
    ? `<svg class="mv-cat" width="22" height="22" role="img" aria-label="${CAT_LABEL[cat]}"><use href="#cat-${cat}"/></svg>`
    : '<span class="muted">—</span>';
  // Moves that never miss have no accuracy in PokeAPI; status moves with no power show a dash.
  const accText = acc == null ? (cat === 'status' ? '—' : '∞') : String(acc);
  return `<tr><td class="n first">${first}</td><td class="mv-name"><a href="${url(`/moves/${esc(slug)}/`)}">${esc(name)}</a></td>` +
    `<td>${badge}</td><td class="c">${icon}</td><td class="n">${power ?? '—'}</td><td class="n">${accText}</td><td class="n">${pp ?? '—'}</td></tr>`;
}

function table(title: string, firstCol: string, rows: string[], wide = false): string {
  if (!rows.length) return '';
  return `<div class="mv-block${wide ? ' wide' : ''}"><h3>${esc(title)}</h3><div class="mv-frame"><table class="mv-table">` +
    `<thead><tr><th scope="col" class="n">${esc(firstCol)}</th><th scope="col">Move</th><th scope="col">Type</th>` +
    `<th scope="col" class="c">Cat.</th><th scope="col" class="n">Power</th><th scope="col" class="n">Acc.</th><th scope="col" class="n">PP</th></tr></thead>` +
    `<tbody>${rows.join('')}</tbody></table></div></div>`;
}

function machineTitle(labels: string[]): string {
  const kinds = new Set(labels.map((l) => l.replace(/\d+$/, '')));
  const names = ['TM', 'TR', 'HM'].filter((k) => kinds.has(k)).map((k) => k + 's');
  return names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0] ?? 'TMs';
}

/** The HTML for one game: level-up table on the left, the other methods beside it. */
export function renderGame(p: MovesPayload, g: GameMoves | undefined): string {
  if (!g) return '<p class="muted">No move data for this game.</p>';
  const mv = (i: number) => p.moves[i];
  const byName = (a: number, b: number) => mv(a)[1].localeCompare(mv(b)[1]);
  const level = table('Level up', 'Lv.', g.l.map(([lv, i]) => row(lv === 0 ? 'Evo' : String(lv), mv(i))), true);
  const side = [
    table(machineTitle(g.m.map(([l]) => l)), 'No.', g.m.map(([label, i]) => row(esc(label), mv(i)))),
    table('Egg moves', '', [...g.e].sort(byName).map((i) => row('', mv(i)))),
    table('Move tutor', '', [...g.t].sort(byName).map((i) => row('', mv(i)))),
    table('Other ways', 'How', [...g.o].sort((a, b) => a[0].localeCompare(b[0]) || byName(a[1], b[1])).map(([how, i]) => row(esc(how), mv(i)))),
  ].join('');
  if (!level && !side) return '<p class="muted">No move data for this game.</p>';
  return `<div class="mv-grid"><div class="mv-col">${level || '<div class="mv-block wide"><h3>Level up</h3><p class="muted">None in this game.</p></div>'}</div>` +
    (side ? `<div class="mv-col">${side}</div>` : '') + '</div>';
}

/** Generation tabs (underline style) for the games a form has. */
export function renderGenTabs(games: GameInfo[], selectedGen: number): string {
  const gens = [...new Set(games.map((g) => g.gen))];
  return gens.map((n) => {
    const on = n === selectedGen;
    return `<button type="button" role="tab" data-gen="${n}" aria-selected="${on}" tabindex="${on ? 0 : -1}">Gen ${n}</button>`;
  }).join('');
}

/** Game tabs (segmented style) within one generation. */
export function renderGameTabs(games: GameInfo[], gen: number, selected: string): string {
  return games.filter((g) => g.gen === gen).map((g) => {
    const on = g.slug === selected;
    return `<button type="button" role="tab" data-game="${g.slug}" aria-selected="${on}" tabindex="${on ? 0 : -1}">${esc(g.name)}</button>`;
  }).join('');
}

/** Everything the section shows for a form, with `game` (or the default game) open. */
export function renderMoves(p: MovesPayload, form: string, game?: string): { gens: string; games: string; body: string; game?: GameInfo } {
  const data = formGames(p, form);
  const list = gamesFor(p, form);
  const g = list.find((x) => x.slug === game) ?? defaultGame(list, data);
  if (!g) return { gens: '', games: '', body: '<p class="muted">No move data for this form.</p>' };
  return { gens: renderGenTabs(list, g.gen), games: renderGameTabs(list, g.gen, g.slug), body: renderGame(p, data[g.slug]), game: g };
}
