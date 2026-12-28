// Run with `npm test`. Team builder helpers (src/lib/team.ts) against the real type chart.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  TEAM_SIZE, ALL_GAMES, cleanTeam, parseTeamQuery, serializeTeam, parseSavedTeam,
  weaknesses, teamDefense, coverage, listText, gameVersionGroups, formsInGame, eraTypes, eraChart, typesIn,
} from '../src/lib/team.ts';
import { TYPES } from '../src/lib/types.ts';
import { GAMES } from '../src/lib/games.ts';

const read = (f: string) => JSON.parse(fs.readFileSync(new URL(`../data/${f}`, import.meta.url), 'utf-8'));
const chart = Object.fromEntries(read('types.json').map((t: { slug: string; damageTo: Record<string, number> }) => [t.slug, t.damageTo]));

test('cleanTeam drops bad slugs and repeats and keeps six', () => {
  assert.deepEqual(cleanTeam(['Charizard', ' pikachu ', 'charizard', '', '../x', 'a b', 3, 'rattata-alola']), ['charizard', 'pikachu', 'rattata-alola']);
  assert.equal(cleanTeam(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']).length, TEAM_SIZE);
});

test('the team link round-trips and the URL is only used when it has a team or game', () => {
  const state = { game: 'red-blue', team: ['charizard', 'pikachu', 'rattata-alola'] };
  const q = serializeTeam(state);
  assert.equal(q, '?game=red-blue&team=charizard,pikachu,rattata-alola');
  assert.deepEqual(parseTeamQuery(q), state);
  // Commas may arrive escaped from a chat app.
  assert.deepEqual(parseTeamQuery('?team=charizard%2Cpikachu'), { game: ALL_GAMES, team: ['charizard', 'pikachu'] });
  assert.equal(parseTeamQuery(''), null);
  assert.equal(parseTeamQuery('?form=x'), null);
  assert.deepEqual(parseTeamQuery('?game=<script>'), { game: ALL_GAMES, team: [] });
  assert.equal(serializeTeam({ game: ALL_GAMES, team: [] }), '');
  assert.equal(serializeTeam({ game: ALL_GAMES, team: ['mew'] }), '?team=mew');
});

test('parseSavedTeam accepts a saved team and rejects junk', () => {
  assert.deepEqual(parseSavedTeam('{"game":"x-y","team":["lucario","lucario-mega"]}'), { game: 'x-y', team: ['lucario', 'lucario-mega'] });
  assert.deepEqual(parseSavedTeam('{"team":["mew"]}'), { game: ALL_GAMES, team: ['mew'] });
  for (const bad of [null, '', 'not json', '[]', '{"team":"mew"}', 'null']) assert.equal(parseSavedTeam(bad), null, String(bad));
});

test('weaknesses split 4×, 2× and immunities', () => {
  // Charizard (Fire / Flying): 4× Rock, 2× Water and Electric, immune to Ground.
  assert.deepEqual(weaknesses(chart, TYPES, ['fire', 'flying']), { x4: ['rock'], x2: ['water', 'electric'], immune: ['ground'] });
  // Gengar (Ghost / Poison): immune to Normal and Fighting.
  const g = weaknesses(chart, TYPES, ['ghost', 'poison']);
  assert.deepEqual(g.immune, ['normal', 'fighting']);
  assert.deepEqual(g.x2, ['ground', 'psychic', 'ghost', 'dark']);
});

test('teamDefense counts weak and resisting members and flags holes', () => {
  const team = [['grass'], ['grass', 'poison'], ['grass', 'ground'], ['water']];
  const rows = Object.fromEntries(teamDefense(chart, TYPES, team).map((r) => [r.type, r]));
  // Fire hits the three Grass types, but Water resists it: not a hole.
  assert.deepEqual(rows.fire.mults, [2, 2, 2, 0.5]);
  assert.equal(rows.fire.weak, 3);
  assert.equal(rows.fire.resist, 1);
  assert.equal(rows.fire.danger, false);
  // Ice is 4× on Grass / Ground. Flying: three weak, nobody resists.
  assert.equal(rows.ice.mults[2], 4);
  assert.equal(rows.flying.weak, 3);
  assert.equal(rows.flying.resist, 0);
  assert.equal(rows.flying.danger, true);
  // Immunities count as resisting.
  assert.equal(rows.electric.mults[2], 0);
  assert.ok(rows.electric.resist >= 1);
  assert.ok(teamDefense(chart, TYPES, []).every((r) => r.mults.length === 0 && !r.danger));
});

test('coverage lists STAB super-effective hits and gaps', () => {
  const { hits, gaps } = coverage(chart, TYPES, [['fire', 'flying'], ['water']]);
  assert.deepEqual(hits.grass, ['fire', 'flying']);
  assert.deepEqual(hits.rock, ['water']);
  assert.deepEqual(hits.fire, ['water']);
  assert.ok(gaps.includes('dragon') && gaps.includes('normal') && gaps.includes('water'));
  assert.ok(!gaps.includes('steel')); // Fire
  assert.deepEqual(coverage(chart, TYPES, []).gaps, [...TYPES]);
});

test('listText joins with "and"', () => {
  assert.equal(listText([]), '');
  assert.equal(listText(['Ice']), 'Ice');
  assert.equal(listText(['Ice', 'Rock', 'Fire']), 'Ice, Rock and Fire');
});

test('every game card maps to real version groups', () => {
  const groups = new Set(read('version-groups.json').map((g: { slug: string }) => g.slug));
  for (const g of GAMES) for (const vg of gameVersionGroups(g.slug)) assert.ok(groups.has(vg), `${g.slug}: ${vg}`);
  assert.deepEqual(gameVersionGroups('sword-shield'), ['sword-shield', 'the-isle-of-armor', 'the-crown-tundra']);
});

test('formsInGame keeps forms that have moves in the game', () => {
  const forms = (slugs: string[]) => slugs.map((s) => {
    const p = read(`pokemon/${s}.json`);
    return { isDefault: p.isDefault, groups: Object.keys(p.learnset) };
  });
  // Red / Blue: plain Rattata only. Sun / Moon: both.
  assert.deepEqual(formsInGame(forms(['rattata', 'rattata-alola']), ['red-blue']), [true, false]);
  assert.deepEqual(formsInGame(forms(['rattata', 'rattata-alola']), ['sun-moon']), [true, true]);
  // X / Y has Mega Charizard; Gold / Silver doesn't.
  assert.deepEqual(formsInGame(forms(['charizard', 'charizard-mega-x']), ['x-y']), [true, true]);
  assert.deepEqual(formsInGame(forms(['charizard', 'charizard-mega-x']), ['gold-silver']), [true, false]);
  // Legends: Arceus has Hisuian Growlithe, not Kanto's.
  assert.deepEqual(formsInGame(forms(['growlithe', 'growlithe-hisui']), ['legends-arceus']), [false, true]);
  // A regular form with no data for a game stays when no other form has any.
  assert.deepEqual(formsInGame([{ isDefault: true, groups: [] }], ['legends-za']), [true]);
});

test('older games use their own type chart', () => {
  assert.equal(eraTypes(TYPES, 1).length, 15);
  assert.ok(!eraTypes(TYPES, 3).includes('fairy') && eraTypes(TYPES, 3).includes('steel'));
  assert.equal(eraTypes(TYPES, 9).length, 18);
  const g1 = eraChart(chart, 1), g4 = eraChart(chart, 4);
  assert.equal(g1.ghost.psychic, 0);
  assert.equal(g1.bug.poison, 2);
  assert.equal(g1.poison.bug, 2);
  assert.equal(g1.ice.fire, 1);
  assert.equal(g4.ghost.psychic, 2);
  assert.equal(g4.dark.steel, 0.5);
  assert.equal(chart.dark.steel ?? 1, 1); // today's chart is untouched
  assert.equal(eraChart(chart, 6), chart);
  // Gen 1 Gengar (Ghost / Poison) is weak to Bug there, not today.
  const w = (c: typeof chart, gen: number) => weaknesses(c, eraTypes(TYPES, gen), ['ghost', 'poison']);
  assert.ok(w(g1, 1).x2.includes('bug'));
  assert.ok(!w(chart, 9).x2.includes('bug'));
});

test('typesIn picks the types a form had in a generation', () => {
  const past = [{ generation: 5, types: ['normal'] }];
  assert.deepEqual(typesIn(['fairy'], past, 1), ['normal']);
  assert.deepEqual(typesIn(['fairy'], past, 5), ['normal']);
  assert.deepEqual(typesIn(['fairy'], past, 6), ['fairy']);
  assert.deepEqual(typesIn(['electric', 'steel'], [{ generation: 1, types: ['electric'] }], 2), ['electric', 'steel']);
  assert.deepEqual(typesIn(['grass'], undefined, 1), ['grass']);
});
