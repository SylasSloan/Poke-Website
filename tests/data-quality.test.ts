// Run with `npm test`. Data clean-up checks against the real data/ files: levels
// filled from Serebii, one spelling per place, older stats / abilities, and
// evolution fixes. Each guards a problem found and fixed on 2026-12-29.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allForms, getPokemon, getSpecies, evolutionChain } from '../src/lib/data.ts';
import { evoCondition, pastStatLines, upTo } from '../src/lib/pokemon.ts';
import { GAMES } from '../src/lib/games.ts';
import { mapView } from '../src/lib/mapdata.ts';

const rows = (versions: string[]) => allForms().flatMap(({ form }) => versions.flatMap((v) => (form.encounters[v] ?? []).map((e) => ({ ...e, form: form.slug }))));
const share = (rs: { minLevel: number | null }[]) => rs.filter((r) => r.minLevel != null).length / rs.length;
const SV = ['scarlet', 'violet', 'the-teal-mask-scarlet', 'the-teal-mask-violet', 'the-indigo-disk-scarlet', 'the-indigo-disk-violet'];

test('every Tera Raid row has the level its star rating gives', () => {
  const raids = rows(SV).filter((r) => r.method === 'Tera Raid');
  assert.ok(raids.length > 1000);
  assert.ok(raids.every((r) => r.minLevel != null));
  const six = raids.find((r) => r.conditions.includes('Raid: 6★'))!;
  assert.equal(six.minLevel, 90);
});

test('levels filled from Serebii: fixed spawns and most Legends: Arceus spawns', () => {
  assert.ok(share(rows(SV).filter((r) => r.method === 'Fixed')) > 0.75);
  assert.ok(share(rows(['legends-arceus'])) > 0.95);
  // Legends: Arceus legendaries, from the Interactable Pokémon section.
  const dialga = rows(['legends-arceus']).find((r) => r.form === 'dialga' && r.area === 'Temple of Sinnoh')!;
  assert.deepEqual([dialga.minLevel, dialga.maxLevel], [65, 65]);
  // BDSP honey trees (Serebii's honey tree page), and Z-A places parsed under a floor's name.
  assert.ok(rows(['brilliant-diamond', 'shining-pearl']).filter((r) => r.method === 'Honey Tree').every((r) => r.minLevel === 5 && r.maxLevel === 15));
  assert.ok(share(rows(['legends-za', 'mega-dimension'])) > 0.99);
  // Kitakami: the story level, with the post-game one in the notes (not a post-game row).
  const sentret = rows(['the-teal-mask-scarlet']).find((r) => r.form === 'sentret' && r.area === 'Apple Hills' && r.method === 'Fixed')!;
  assert.equal(sentret.minLevel, 14);
  assert.deepEqual(sentret.conditions, ['Lv. 58 after the story']);
  const sv = mapView(GAMES.find((g) => g.slug === 'scarlet-violet')!)!;
  const apple = sv.places.find((p) => p.place.id === 'apple-hills')!;
  assert.ok(apple.rows.some((r) => r.name === 'Sentret' && r.stage === 'story'));
});

test('wandering Pokémon in Scarlet / Violet and the DLCs have a level range', () => {
  const wild = rows(SV).filter((r) => r.method === 'Overworld');
  assert.ok(wild.length > 5000);
  assert.ok(share(wild) > 0.97, `${(share(wild) * 100).toFixed(1)}% filled`);
  // Paldea: PokemonDB's range for that place; Serebii's spawn tables otherwise.
  const lechonk = rows(['scarlet']).find((r) => r.form === 'lechonk' && r.area === 'South Province (Area One)' && r.method === 'Overworld')!;
  assert.deepEqual([lechonk.minLevel, lechonk.maxLevel], [2, 18]);
  // Area Zero's Paradox Pokémon: Serebii's Area Zero spawn tables (829, 830).
  for (const [form, v] of [['great-tusk', 'scarlet'], ['iron-treads', 'violet']]) {
    const r = rows([v]).find((x) => x.form === form && x.area === 'Area Zero' && x.method === 'Overworld')!;
    assert.deepEqual([r.minLevel, r.maxLevel], [52, 60], form);
  }
});

test('a place is spelled one way within a game', () => {
  const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/^the /, '').replace(/[^a-z0-9]/g, '');
  const byGame = new Map<string, Map<string, Set<string>>>();
  for (const { form } of allForms()) for (const [v, list] of Object.entries(form.encounters)) for (const e of list) {
    const m = byGame.get(v) ?? byGame.set(v, new Map()).get(v)!;
    (m.get(norm(e.area)) ?? m.set(norm(e.area), new Set()).get(norm(e.area))!).add(e.area);
  }
  const twice = [...byGame].flatMap(([v, m]) => [...m.values()].filter((s) => s.size > 1).map((s) => `${v}: ${[...s].join(' / ')}`));
  assert.deepEqual(twice, []);
  const areas = new Set(rows(['legends-za']).map((r) => r.area));
  assert.ok(areas.has('Académie Étoile') && !areas.has('Academie Etoilie'));
});

test('older stats, abilities and types are kept', () => {
  assert.deepEqual(getPokemon('pikachu').pastStats?.find((p) => p.generation === 5)?.stats, { def: 30, spd: 40 });
  assert.deepEqual(getPokemon('gengar').pastAbilities, [{ generation: 6, abilities: [{ slug: 'levitate', hidden: false }] }]);
  assert.equal(getPokemon('clefairy').pastAbilities?.[0].generation, 3);
  assert.deepEqual(pastStatLines(getPokemon('gengar').pastStats), ['In Generation I: Special 130']);
  assert.equal(upTo(5), 'Up to Generation V');
});

test('evolution fixes: Phione doesn’t evolve; form conditions are shown', () => {
  const phione = getSpecies().find((s) => s.slug === 'phione')!;
  assert.equal(evolutionChain(phione.evolutionChain)?.evolvesTo.length, 0);
  const names = { item: (s: string) => s, move: (s: string) => s, species: (s: string) => s };
  assert.equal(evoCondition({ trigger: 'level-up', base_form: 'rattata-alola', min_level: 20, time_of_day: 'night' }, names), 'Lv 20, Alolan form, at night');
  assert.equal(evoCondition({ trigger: 'other', min_level: 25 }, names), 'Lv 25 after a battle');
  assert.equal(evoCondition({ trigger: 'use-item', item: 'masterpiece-teacup', required_pokemon_form: 'poltchageist-artisan' }, names), 'masterpiece-teacup, Artisan Form');
});

test('PokemonDB fills older games\' gifts and trades, placed on the maps', () => {
  // Places PokeAPI has no area for.
  assert.ok(rows(['white']).some((r) => r.form === 'pidgey' && r.area === 'White Forest'));
  assert.ok(rows(['x']).some((r) => r.form === 'bisharp' && r.area === 'Snowbelle City' && r.method === 'NPC Trade'));
  // One-offs at places PokeAPI doesn't list them, though it has the Pokémon elsewhere.
  const eevee = rows(['x']).filter((r) => r.form === 'eevee' && r.method === 'NPC Trade');
  assert.ok(eevee.length >= 6, `${eevee.length} weekday trades`);
  assert.ok(rows(['y']).some((r) => r.form === 'tyrunt' && r.area === 'Ambrette Town Area' && r.method === 'Gift'));
  // ...but not twice: Route 12's Snorlax is PokeAPI's Poké Flute row only.
  assert.deepEqual(rows(['blue']).filter((r) => r.form === 'snorlax' && r.area === 'Kanto Route 12 Area').map((r) => r.method), ['Pokeflute']);
});
