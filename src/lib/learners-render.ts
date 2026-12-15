// "Learned by" lists on a move page. Popular moves (Protect) are learned by
// hundreds of Pokémon in ~25 games, so each page embeds a compact payload
// (learnersPayload() in data.ts) and this module renders one game of it, at
// build time for the first game and in the browser when the reader picks another.

import { TYPE_COLOR, typeInk, typeName, isType } from './types.ts';
import type { GameInfo } from './moves-render.ts';

/** [href, name, national number, types, Pokémon id for the sprite (0 = none)] */
export type Learner = [string, string, number, string[], number];

export interface LearnerGame {
  l: [number, number][];   // level up: [learner, level (0 = on evolution)]
  m: number[];             // TM / TR / HM
  e: number[];             // egg
  t: number[];             // tutor
  o: [string, number][];   // other: [how, learner]
}

export interface LearnerPayload {
  mons: Learner[];
  games: GameInfo[]; // oldest first
  data: Record<string, LearnerGame>;
}

const SPRITE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/';
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const num = (n: number) => String(n).padStart(4, '0');

function badges(types: string[]): string {
  return `<span class="lr-types">${types.map((t) => isType(t)
    ? `<span class="lr-type" style="--badge-bg:${TYPE_COLOR[t]};--badge-ink:${typeInk(t)}">${typeName(t)}</span>`
    : `<span class="lr-type">${esc(typeName(t))}</span>`).join('')}</span>`;
}

function chip(m: Learner, extra = ''): string {
  const [href, name, n, , id] = m;
  const img = id ? `<img src="${SPRITE}${id}.png" alt="" width="40" height="40" loading="lazy">` : '<span class="lr-ph"></span>';
  return `<li><a class="lr-chip" href="${esc(href)}">${img}<span><span class="lr-num">#${num(n)}${extra ? ` · ${esc(extra)}` : ''}</span><span class="lr-name">${esc(name)}</span></span></a></li>`;
}

function chips(title: string, list: string[]): string {
  if (!list.length) return '';
  return `<div class="lr-block"><h3>${esc(title)} <span class="lr-count">${list.length}</span></h3><ul class="lr-chips">${list.join('')}</ul></div>`;
}

const byNum = (p: LearnerPayload) => (a: number, b: number) => p.mons[a][2] - p.mons[b][2] || a - b;

/**
 * The game to open first: the newest one whose list is at least half as long
 * as the longest list for this move. PokeAPI's data for some new games is
 * partial (Legends: Z-A covers ~150 forms), and Champions only has a
 * "training" list, so plain "newest" would open on a near-empty game.
 */
export function defaultLearnerGame(p: LearnerPayload): GameInfo | undefined {
  const size = (slug: string) => {
    const g = p.data[slug];
    return g ? new Set([...g.l.map(([i]) => i), ...g.m, ...g.e, ...g.t]).size : 0;
  };
  const most = Math.max(0, ...p.games.map((g) => size(g.slug)));
  for (let i = p.games.length - 1; i >= 0; i--) {
    if (most > 0 && size(p.games[i].slug) * 2 >= most) return p.games[i];
  }
  return p.games[p.games.length - 1];
}

export function renderLearners(p: LearnerPayload, game: string): string {
  const g = p.data[game];
  if (!g) return '<p class="muted">No Pokémon learn this move in this game.</p>';
  const sort = byNum(p);
  const level = [...g.l].sort((a, b) => sort(a[0], b[0]) || a[1] - b[1]).map(([i, lv]) => {
    const [href, name, n, types] = p.mons[i];
    return `<tr><td class="n muted">${num(n)}</td><td class="lr-mon"><a href="${esc(href)}">${esc(name)}</a></td><td>${badges(types)}</td><td class="n">${lv === 0 ? 'Evo' : lv}</td></tr>`;
  });
  const levelHtml = level.length
    ? `<div class="lr-block"><h3>By level up <span class="lr-count">${new Set(g.l.map(([i]) => i)).size}</span></h3><div class="lr-frame"><table class="lr-table"><thead><tr><th scope="col" class="n">#</th><th scope="col">Pokémon</th><th scope="col">Type</th><th scope="col" class="n">Lv.</th></tr></thead><tbody>${level.join('')}</tbody></table></div></div>`
    : '';
  const rest = [
    chips('By TM', [...g.m].sort(sort).map((i) => chip(p.mons[i]))),
    chips('As an egg move', [...g.e].sort(sort).map((i) => chip(p.mons[i]))),
    chips('From a move tutor', [...g.t].sort(sort).map((i) => chip(p.mons[i]))),
    chips('Other ways', [...g.o].sort((a, b) => sort(a[1], b[1])).map(([how, i]) => chip(p.mons[i], how))),
  ].join('');
  return `<div class="lr-grid">${levelHtml ? `<div class="lr-col">${levelHtml}</div>` : ''}${rest ? `<div class="lr-col">${rest}</div>` : ''}</div>`;
}
