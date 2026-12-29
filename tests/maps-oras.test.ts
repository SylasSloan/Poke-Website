// Run with `npm test`. The Hoenn map in Omega Ruby / Alpha Sapphire, against the real data/ files
// (PokeAPI plus the PokemonDB rows from pipeline.extra_locations).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../src/lib/games.ts';
import { mapFor } from '../src/lib/maps/index.ts';
import { mapView } from '../src/lib/mapdata.ts';

const ORAS = 'omega-ruby-alpha-sapphire';
const view = (g: string) => mapView(GAMES.find((x) => x.slug === g)!)!;
const place = (g: string, id: string) => view(g).places.find((p) => p.place.id === id);

test('ORAS uses the Hoenn map', () => {
  assert.equal(mapFor(ORAS)?.slug, 'hoenn');
});

test('sea routes have Pokémon in ORAS (PokemonDB rows), with levels and chances', () => {
  const r105 = place(ORAS, 'route-105')!;
  const tentacool = r105.rows.find((r) => r.name === 'Tentacool' && r.method === 'Surf');
  assert.ok(tentacool, r105.rows.map((r) => `${r.name} ${r.method}`).join());
  assert.equal(tentacool.levels, '20–25');
  assert.equal(tentacool.chance, '65%');
  assert.equal(tentacool.source, 'pokemondb');
  // Version-exclusive DexNav Pokémon: Skrelp in Omega Ruby, Clauncher in Alpha Sapphire.
  assert.equal(r105.rows.find((r) => r.name === 'Skrelp')?.only, 'Omega Ruby');
  assert.equal(r105.rows.find((r) => r.name === 'Clauncher')?.only, 'Alpha Sapphire');
  // Underwater rows land on their route as a sub-area.
  assert.ok(place(ORAS, 'route-107')!.rows.some((r) => r.name === 'Relicanth' && r.sub === 'Underwater'));
});

test('PokeAPI rows win: a horde is not listed twice', () => {
  const zig = place(ORAS, 'route-101')!.rows.filter((r) => r.name === 'Zigzagoon' && r.method === 'Horde');
  assert.equal(zig.length, 1);
  assert.equal(zig[0].source, undefined);
});

test('post-game in ORAS: the Delta Episode, the Battle Resort, Birch’s other starters', () => {
  assert.deepEqual(place(ORAS, 'sky-pillar')!.stages, ['post']);
  assert.deepEqual(place(ORAS, 'battle-resort')!.stages, ['post']);
  const r101 = place(ORAS, 'route-101')!.rows;
  assert.ok(r101.some((r) => r.name === 'Chikorita' && r.stage === 'post'));
  assert.ok(r101.some((r) => r.name === 'Treecko' && r.stage === 'story'));
  assert.ok(r101.some((r) => r.name === 'Wurmple' && r.stage === 'story'));
  // Southern Island: one Eon Pokémon in the story, the other with the Eon Ticket.
  const si = place(ORAS, 'southern-island')!;
  assert.deepEqual(si.stages, ['story', 'event']);
});

test('ORAS-only places are absent in Emerald, and Emerald-only ones in ORAS', () => {
  for (const id of ['sea-mauville', 'battle-resort', 'scorched-slab', 'mirage-caves', 'soaring', 'nameless-cavern']) {
    assert.ok(place(ORAS, id)?.rows.length, `${id} in ORAS`);
    assert.equal(place('emerald', id), undefined, `${id} in Emerald`);
  }
  for (const id of ['battle-frontier', 'abandoned-ship', 'mirage-tower', 'terra-cave', 'artisan-cave']) {
    assert.ok(place('emerald', id), `${id} in Emerald`);
    assert.equal(place(ORAS, id), undefined, `${id} in ORAS`);
  }
});

test('Mirage spots read well', () => {
  const caves = place(ORAS, 'mirage-caves')!;
  const subs = new Set(caves.rows.map((r) => r.sub));
  assert.ok(subs.has('West of Rustboro') && subs.has('South-east of Route 129'), [...subs].join());
});
