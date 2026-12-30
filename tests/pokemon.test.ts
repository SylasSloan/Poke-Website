// Run with `npm test`. Pure helpers from src/lib/pokemon.ts and
// src/lib/moves-render.ts, plus a few checks against the real data/ files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  statRange, typeDefenses, multLabel, formatHeight, formatWeight, genderText, evYieldText,
  growthRateName, eggGroupName, versionNames, tmLabel, compareMachines, megaStoneFor,
  evoCondition, evoConditions, summarizeEncounters, placeName, sourcesOf, regionalDex, conditionText, titleCase, whereText,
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
    { area: 'Route 1', method: 'Walk', levels: '2–5', chance: '10–20%', conditions: 'Time: Morning' },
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

test('move pages open on the newest game with a normal way to learn the move', async () => {
  const { defaultLearnerGame } = await import('../src/lib/learners-render.ts');
  const p = {
    mons: [['/pokemon/charizard/', 'Charizard', 6, ['fire', 'flying'], 6]] as [string, string, number, string[], number][],
    games: [
      { slug: 'red-blue', name: 'Red · Blue', gen: 1 },
      { slug: 'scarlet-violet', name: 'Scarlet · Violet', gen: 9 },
      { slug: 'champions', name: 'Champions', gen: 9 },
    ],
    data: {
      'red-blue': { l: [[0, 46]] as [number, number][], m: [], e: [], t: [], o: [] },
      'scarlet-violet': { l: [], m: [0], e: [], t: [], o: [] },
      champions: { l: [], m: [], e: [], t: [], o: [['Training', 0]] as [string, number][] },
    },
  };
  assert.equal(defaultLearnerGame(p)?.slug, 'scarlet-violet');
  delete (p.data as Record<string, unknown>)['scarlet-violet'];
  p.games.splice(1, 1);
  assert.equal(defaultLearnerGame(p)?.slug, 'red-blue');
});

test('move pages skip a newest game whose learner list is only partial', async () => {
  const { defaultLearnerGame } = await import('../src/lib/learners-render.ts');
  const mon: [string, string, number, string[], number] = ['/x/', 'X', 1, ['fire'], 1];
  const p = {
    mons: Array.from({ length: 10 }, () => mon),
    games: [{ slug: 'scarlet-violet', name: 'SV', gen: 9 }, { slug: 'legends-za', name: 'ZA', gen: 9 }],
    data: {
      'scarlet-violet': { l: [], m: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], e: [], t: [], o: [] },
      'legends-za': { l: [], m: [0, 1], e: [], t: [], o: [] },
    },
  };
  assert.equal(defaultLearnerGame(p)?.slug, 'scarlet-violet');
});

test('learner lists put a species before its forms with the same number', async () => {
  const { renderLearners } = await import('../src/lib/learners-render.ts');
  // Learners are numbered in site order: Geodude (0) before Alolan Geodude (1).
  const p = {
    mons: [
      ['/pokemon/geodude/', 'Geodude', 74, ['rock', 'ground'], 74],
      ['/pokemon/geodude/?form=geodude-alola', 'Alolan Geodude', 74, ['rock', 'electric'], 10109],
      ['/pokemon/onix/', 'Onix', 95, ['rock', 'ground'], 95],
    ] as [string, string, number, string[], number][],
    games: [{ slug: 'scarlet-violet', name: 'SV', gen: 9 }],
    data: { 'scarlet-violet': { l: [[2, 1], [1, 6], [0, 6]] as [number, number][], m: [2, 1, 0], e: [], t: [], o: [] } },
  };
  const html = renderLearners(p, 'scarlet-violet');
  const order = [...html.matchAll(/>(Geodude|Alolan Geodude|Onix)</g)].map((m) => m[1]);
  assert.deepEqual(order, ['Geodude', 'Alolan Geodude', 'Onix', 'Geodude', 'Alolan Geodude', 'Onix']);
});

test('effect texts render their markdown: lists, tables, code, emphasis', async () => {
  const { effectHtml } = await import('../src/lib/effect-text.ts');
  assert.equal(effectHtml('Plain text.'), 'Plain text.');
  assert.equal(effectHtml('Uses <b> & "x"'), 'Uses &lt;b&gt; &amp; &quot;x&quot;');
  assert.equal(effectHtml('Lead:\n\n* One\n* Two'), 'Lead:<ul><li>One</li><li>Two</li></ul>');
  assert.equal(effectHtml('A.\n\n*Bug*: oops.'), 'A.<p><em>Bug</em>: oops.</p>');
  // A multiplication is not emphasis, inside or outside backticks.
  assert.equal(effectHtml('Power is `x * 40` and 64 * HP * 2.'), 'Power is <code>x * 40</code> and 64 * HP * 2.');
  const t = effectHtml('Damage:\n\nMagnitude | Power\n--------: | -----\n4 | 10\n5 | 30\n\nAfter.');
  assert.match(t, /^Damage:<div class="effect-table-wrap"><table class="effect-table">/);
  assert.match(t, /<th class="n">Magnitude<\/th><th>Power<\/th>/);
  assert.match(t, /<tr><td class="n">5<\/td><td>30<\/td><\/tr><\/tbody><\/table><\/div><p>After\.<\/p>$/);
});

test('effect texts in data keep their markdown line breaks', () => {
  const magnitude = read('moves.json').find((m: { slug: string }) => m.slug === 'magnitude');
  assert.match(magnitude.effect, /\nMagnitude \| Power \| Chance\n/);
});

test('encounter conditions group by family and drop "any time" pairs', () => {
  assert.equal(conditionText(['Weather Normal', 'Story Progress Before Hall of Fame', 'Weather Fog', 'Story Progress Hall of Fame']),
    'Weather: Normal, Fog');
  assert.equal(conditionText(['Story Progress Before Hall of Fame', 'Max Den Rating 2 Star', 'Max Den Rating 3 Star', 'Swarm Yes']),
    'Story: before the Hall of Fame · Den rating: 2 Star, 3 Star · Swarm Yes');
  assert.equal(conditionText([]), '');
});

test('titleCase keeps small words lowercase and knows a few acronyms', () => {
  assert.equal(titleCase('hall-of-fame'), 'Hall of Fame');
  assert.equal(titleCase('the-isle-of-armor'), 'The Isle of Armor');
  assert.equal(titleCase('ss-anne'), 'S.S. Anne');
  assert.equal(titleCase('sos-from-bubbling-spot'), 'SOS from Bubbling Spot');
});

test('summarizeEncounters keeps story stages apart', () => {
  const rows = summarizeEncounters([
    { area: 'Stony Wilderness Main', method: 'Walk', minLevel: 26, maxLevel: 28, chance: 10, conditions: ['Weather Raining', 'Story Progress Before Hall of Fame'] },
    { area: 'Stony Wilderness Main', method: 'Walk', minLevel: 60, maxLevel: 60, chance: 10, conditions: ['Weather Raining', 'Story Progress Hall of Fame'] },
  ]);
  assert.deepEqual(rows.map((r) => [r.levels, r.conditions]), [
    ['26–28', 'Weather: Raining · Story: before the Hall of Fame'],
    ['60', 'Weather: Raining · Story: after the Hall of Fame'],
  ]);
});

test('summarizeEncounters shows unknown levels and chances as a dash, rarity words, and the source', () => {
  const rows = summarizeEncounters([
    { area: 'Windbreak Stand', method: 'Walking', minLevel: null, maxLevel: null, chance: null, rarity: 'Uncommon', conditions: [], source: 'pokemondb' },
    { area: 'Windbreak Stand', method: 'Walking', minLevel: null, maxLevel: null, chance: null, rarity: 'Common', conditions: [], source: 'pokemondb' },
    { area: 'Kitakami Road', method: 'Wild', minLevel: null, maxLevel: null, chance: null, conditions: [], source: 'serebii' },
    { area: 'Tagtree Thicket', method: 'Walking', minLevel: 22, maxLevel: 47, chance: 15, conditions: ['Time Morning'], source: 'pokemondb' },
  ]);
  assert.deepEqual(rows, [
    { area: 'Windbreak Stand', method: 'Walking', levels: '—', chance: 'Common, Uncommon', conditions: '', source: 'pokemondb' },
    { area: 'Kitakami Road', method: 'Wild', levels: '—', chance: '—', conditions: '', source: 'serebii' },
    { area: 'Tagtree Thicket', method: 'Walking', levels: '22–47', chance: '15%', conditions: 'Time: Morning', source: 'pokemondb' },
  ]);
  assert.deepEqual(sourcesOf(rows), ['pokemondb', 'serebii']);
  assert.deepEqual(sourcesOf([{ source: undefined }]), []);
});

test('whereText: first areas, "…" for more, and version-only games', () => {
  const e = (area: string) => ({ area, method: 'Walk', minLevel: 3, maxLevel: 5, chance: 10, conditions: [] });
  const red = { slug: 'red', name: 'Red', base: true };
  const blue = { slug: 'blue', name: 'Blue', base: true };
  assert.equal(whereText([{ ...red, encounters: [e('Route 1 Area'), e('Route 22 Area')] }, { ...blue, encounters: [e('Route 1 Area')] }]), 'Route 1, Route 22');
  assert.equal(whereText([{ ...red, encounters: [e('A'), e('B'), e('C')] }, { ...blue, encounters: [] }]), 'A, B… (Red only)');
  assert.equal(whereText([{ ...red, encounters: [] }, { ...blue, encounters: [] }]), null);
  // A DLC version counts for its base version.
  const sword = { slug: 'sword', name: 'Sword', base: true }, shield = { slug: 'shield', name: 'Shield', base: true };
  const ioa = { slug: 'the-isle-of-armor-shield', name: 'The Isle of Armor (Shield)', base: false };
  assert.equal(whereText([{ ...sword, encounters: [] }, { ...shield, encounters: [] }, { ...ioa, encounters: [e('Fields of Honor')] }]), 'Fields of Honor (Shield only)');
});

test('placeName reads PokeAPI\'s unnamed floors as their place', () => {
  assert.equal(placeName('Glittering Cave Unknown Area 303'), 'Glittering Cave');
  assert.equal(placeName('Unova Victory Road 1F Unknown Room'), 'Unova Victory Road 1F');
  assert.equal(placeName('Unknown All Poliwag Area'), 'Unlisted place');
  assert.equal(placeName('Unknown Dungeon Area'), 'Unknown Dungeon');
  assert.equal(placeName('Kalos Route 2 Area'), 'Kalos Route 2');
  // Two floors of one place share a row.
  const rows = summarizeEncounters([
    { area: 'Frost Cavern Unknown Area 313', method: 'Walk', minLevel: 38, maxLevel: 40, chance: 20, conditions: [] },
    { area: 'Frost Cavern Unknown Area 314', method: 'Walk', minLevel: 39, maxLevel: 41, chance: 10, conditions: [] },
  ]);
  assert.deepEqual(rows.map((r) => [r.area, r.levels]), [['Frost Cavern', '38–41']]);
});
