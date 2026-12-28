// Run with `npm test`. What a Pokémon page knows about each game whose dex
// lists it (gameContexts in src/lib/data.ts), against the real data/ files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getSpecies, gameContexts } from '../src/lib/data.ts';

const named = (slug: string) => getSpecies().find((s) => s.slug === slug)!;
const ctx = (species: string, game: string) => gameContexts(named(species)).find((g) => g.slug === game);

test('regional number, neighbours, sprite and tabs in Red / Blue', () => {
  const c = ctx('charmander', 'red-blue')!;
  assert.equal(c.label, '#004 in Kanto');
  assert.deepEqual(c.prev, { slug: 'venusaur', name: 'Venusaur', number: '#003', form: null });
  assert.equal(c.next?.slug, 'charmeleon');
  assert.match(c.sprites.charmander, /red-blue/);
  assert.equal(c.pixel, true);
  assert.equal(c.moves, 'red-blue');
  assert.deepEqual(c.versions, ['red', 'blue']);
  assert.equal(ctx('bulbasaur', 'red-blue')!.prev, null);
  assert.equal(ctx('mew', 'red-blue')!.next, null);
});

test('games follow their own order and forms', () => {
  // Johto order: Chikorita is #001, so Bulbasaur sits far from #001.
  assert.equal(ctx('chikorita', 'gold-silver')!.label, '#001 in Johto');
  const r = ctx('rattata', 'sun-moon')!;
  assert.equal(r.form, 'rattata-alola');
  assert.equal(ctx('raticate', 'sun-moon')!.prev?.form, 'rattata-alola');
  // Newer games keep default sprites (their sets are sparse).
  assert.deepEqual(ctx('sprigatito', 'scarlet-violet')!.sprites, {});
});

test('only games whose dex lists the species; Colosseum has no regional number', () => {
  const games = gameContexts(named('sprigatito')).map((g) => g.slug);
  assert.ok(games.includes('scarlet-violet'));
  assert.ok(!games.includes('red-blue'));
  const e = ctx('espeon', 'colosseum')!;
  assert.equal(e.label, null);
  assert.deepEqual(e.versions, ['colosseum']);
});
