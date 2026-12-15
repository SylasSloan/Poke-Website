// Run with `npm test`. Pure helpers from src/lib/pokemon.ts and
// src/lib/moves-render.ts, plus a few checks against the real data/ files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  statRange, typeDefenses, multLabel, formatHeight, formatWeight, genderText, evYieldText,
  growthRateName, eggGroupName, versionNames, tmLabel, compareMachines, megaStoneFor,
  evoCondition, evoConditions, summarizeEncounters, regionalDex,
} from '../src/lib/pokemon.ts';
import { renderGame, renderMoves, gamesFor, defaultGame, formGames, type MovesPayload } from '../src/lib/moves-render.ts';

const read = (f: string) => JSON.parse(fs.readFileSync(new URL(`../data/${f}`, import.meta.url), 'utf-8'));
const groups = read('version-groups.json');

test('statRange matches known Lv 50 / Lv 100 values', () => {
  // Charizard: HP 78, Sp. Atk 109 (PokemonDB-style ranges).
  assert.deepEqual(statRange(78, 'hp', 50), [138, 185]);
  assert.deepEqual(statRange(78, 'hp', 100), [266, 360]);
  assert.deepEqual(statRange(109, 'spa', 50), [102, 177]);
  assert.deepEqual(statRange(109, 'spa', 100), [200, 348]);
  // Shedinja's 1 HP never changes.
  assert.deepEqual(statRange(1, 'hp', 100), [1, 1]);
});

test('typeDefenses multiplies both types', () => {
  const chart = Object.fromEntries(read('types.json').map((t: { slug: string; damageTo: Record<string, number> }) => [t.slug, t.damageTo]));
  const d = Object.fromEntries(typeDefenses(chart, Object.keys(chart), ['fire', 'flying']).map((x) => [x.type, x.mult]));
  assert.equal(d.rock, 4);
  assert.equal(d.ground, 0);
  assert.equal(d.grass, 0.25);
  assert.equal(d.water, 2);
  assert.equal(d.normal, 1);
  assert.equal(multLabel(0.25), '¼');
  assert.equal(multLabel(1), '');
});

test('formatting helpers', () => {
  assert.equal(formatHeight(17), '1.7 m (5′07″)');
  assert.equal(formatWeight(905), '90.5 kg (199.5 lb)');
  assert.equal(genderText(1), '87.5% ♂ · 12.5% ♀');
  assert.equal(genderText(-1), 'Genderless');
  assert.equal(genderText(8), '100% ♀');
  assert.equal(evYieldText({ spa: 3 }), '3 Sp. Atk');
  assert.equal(evYieldText({ atk: 1, spe: 2 }), '1 Attack, 2 Speed');
  assert.equal(growthRateName('medium-slow'), 'Medium Slow');
  assert.equal(growthRateName('slow-then-very-fast'), 'Erratic');
  assert.equal(eggGroupName('ground'), 'Field');
  assert.equal(eggGroupName('water1'), 'Water 1');
});

test('versionNames splits group names and marks Japan-only releases', () => {
  const v = versionNames(groups);
  assert.equal(v.get('red'), 'Red');
  assert.equal(v.get('lets-go-eevee'), 'Let’s Go, Eevee!');
  assert.equal(v.get('the-isle-of-armor-shield'), 'Shield: The Isle of Armor');
  assert.equal(v.get('blue-japan'), 'Blue (Japan)');
});

test('tmLabel pads per game and machines sort TM, TR, HM', () => {
  assert.equal(tmLabel('TM1', 'red-blue').label, 'TM01');
  assert.equal(tmLabel('TM01', 'scarlet-violet').label, 'TM001');
  assert.equal(tmLabel('TM226', 'scarlet-violet').label, 'TM226');
  assert.equal(tmLabel('TM', 'legends-za').label, 'TM');
  const sorted = ['HM01', 'TR05', 'TM10', 'TM02'].map((l) => tmLabel(l, 'sword-shield')).sort(compareMachines).map((x) => x.label);
  assert.deepEqual(sorted, ['TM02', 'TM10', 'TR05', 'HM01']);
});

test('every Mega form finds its Mega Stone (Rayquaza needs none)', () => {
  const stones = read('items.json').filter((i: { group: string }) => i.group === 'Mega Stones');
  const dir = new URL('../data/pokemon/', import.meta.url);
  const megas = fs.readdirSync(dir).map((f) => JSON.parse(fs.readFileSync(new URL(f, dir), 'utf-8'))).filter((p) => p.isMega);
  assert.ok(megas.length > 90);
  const found = Object.fromEntries(megas.map((m) => [m.slug, megaStoneFor(m, stones)?.slug ?? null]));
  for (const [slug, stone] of Object.entries(found)) {
    if (slug === 'rayquaza-mega') assert.equal(stone, null);
    else assert.ok(stone, `no stone for ${slug}`);
  }
  assert.equal(found['charizard-mega-x'], 'charizardite-x');
  assert.equal(found['absol-mega'], 'absolite');
  assert.equal(found['absol-mega-z'], 'absolite-z');
  assert.equal(found['lucario-mega-z'], 'lucarionite-z');
  assert.equal(found['raichu-mega-y'], 'raichunite-y');
  assert.equal(found['scizor-mega'], 'scizorite');
});

test('evolution conditions read naturally', () => {
  const names = { item: (s: string) => ({ 'thunder-stone': 'Thunder Stone', 'kings-rock': 'King’s Rock' })[s] ?? s, move: (s: string) => s, species: (s: string) => s };
  assert.equal(evoCondition({ trigger: 'level-up', min_level: 36 }, names), 'Lv 36');
  assert.equal(evoCondition({ trigger: 'use-item', item: 'thunder-stone' }, names), 'Thunder Stone');
  assert.equal(evoCondition({ trigger: 'trade', held_item: 'kings-rock' }, names), 'Trade, holding King’s Rock');
  assert.equal(evoCondition({ trigger: 'level-up', min_happiness: 220, time_of_day: 'night' }, names), 'Level up, high friendship, at night');
  assert.equal(evoConditions([{ trigger: 'level-up', min_level: 16 }, { trigger: 'level-up', min_level: 16 }], names), 'Lv 16');
});

test('summarizeEncounters merges rows per area and method', () => {
  const rows = summarizeEncounters([
    { area: 'Route 1 Area', method: 'Walk', minLevel: 2, maxLevel: 3, chance: 20, conditions: ['Time Morning'] },
    { area: 'Route 1 Area', method: 'Walk', minLevel: 4, maxLevel: 5, chance: 10, conditions: ['Radio Off'] },
    { area: 'Cave', method: 'Sos', minLevel: 9, maxLevel: 9, chance: 5, conditions: [] },
  ]);
  assert.deepEqual(rows, [
    { area: 'Route 1', method: 'Walk', levels: '2–5', chance: '10–20%', conditions: 'Time Morning' },
    { area: 'Cave', method: 'SOS', levels: '9', chance: '5%', conditions: '' },
  ]);
});

test('regionalDex: real numbers, merged games, DLC labels', () => {
  const charizard = read('species.json').find((s: { slug: string }) => s.slug === 'charizard');
  const rows = regionalDex(charizard.dexNumbers, groups, read('pokedexes.json'));
  const find = (games: string) => rows.find((r) => r.games === games);
  assert.deepEqual(find('Red · Blue · Yellow'), { games: 'Red · Blue · Yellow', dex: 'Kanto', num: '006' });
  assert.equal(find('HeartGold · SoulSilver')?.num, '236');
  assert.equal(find('X · Y')?.num, '085');
  assert.equal(find('The Indigo Disk')?.dex, 'Blueberry');
  assert.ok(!rows.some((r) => r.dex === 'National'));
});

test('move tables render the chosen game and fall back for forms without moves', () => {
  const p: MovesPayload = {
    moves: [
      ['ember', 'Ember', 'fire', 'special', 40, 100, 25],
      ['protect', 'Protect', 'normal', 'status', null, null, 10],
      ['aerial-ace', 'Aerial Ace', 'flying', 'physical', 60, null, 20],
    ],
    games: [
      { slug: 'red-blue', name: 'Red · Blue', gen: 1 },
      { slug: 'scarlet-violet', name: 'Scarlet · Violet', gen: 9 },
      { slug: 'champions', name: 'Champions', gen: 9 },
    ],
    forms: {
      base: {
        'red-blue': { l: [[1, 0]], m: [], e: [], t: [], o: [] },
        'scarlet-violet': { l: [[0, 2], [1, 0]], m: [['TM007', 1]], e: [], t: [], o: [] },
        champions: { l: [], m: [], e: [], t: [], o: [['Training', 0]] },
      },
      gmax: 'base',
    },
  };
  assert.equal(gamesFor(p, 'gmax').length, 3);
  assert.equal(defaultGame(gamesFor(p, 'base'), formGames(p, 'base'))?.slug, 'scarlet-violet');
  const html = renderGame(p, formGames(p, 'base')['scarlet-violet']);
  assert.match(html, />Evo</);
  assert.match(html, /TM007/);
  assert.match(html, /<h3>TMs<\/h3>/);
  assert.match(html, /aria-label="Status"/);
  // Protect (status, no accuracy) shows a dash; Aerial Ace (never misses) shows ∞.
  assert.match(html, /Protect<\/a>.*?<td class="n">—<\/td><td class="n">—<\/td><td class="n">10/);
  assert.match(html, /Aerial Ace<\/a>.*?<td class="n">60<\/td><td class="n">∞<\/td>/);
  assert.match(renderGame(p, formGames(p, 'base').champions), /Other ways.*Training/s);
  const r = renderMoves(p, 'base', 'red-blue');
  assert.equal(r.game?.slug, 'red-blue');
  assert.match(r.gens, /data-gen="1" aria-selected="true"/);
  assert.match(r.games, /Red · Blue/);
});
