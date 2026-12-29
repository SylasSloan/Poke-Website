// Run with `npm test`. The Kalos (X / Y) and Alola (Sun / Moon, Ultra Sun / Ultra Moon) maps against the real data/ files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../src/lib/games.ts';
import { mapFor } from '../src/lib/maps/index.ts';
import { mapView } from '../src/lib/mapdata.ts';

const game = (slug: string) => GAMES.find((g) => g.slug === slug)!;
const view = (g: string) => mapView(game(g))!;
const place = (g: string, id: string) => view(g).places.find((p) => p.place.id === id);

test('X / Y, Sun / Moon and Ultra Sun / Ultra Moon have their maps', () => {
  assert.equal(mapFor('x-y')?.slug, 'kalos');
  assert.equal(mapFor('sun-moon')?.slug, 'alola');
  assert.equal(mapFor('ultra-sun-ultra-moon')?.slug, 'alola');
  assert.equal(mapFor('omega-ruby-alpha-sapphire'), undefined);
});

test('Kalos: a route lists its Pokémon with version-only labels', () => {
  const rows = place('x-y', 'route-7')!.rows;
  assert.ok(rows.some((r) => r.name === 'Smeargle' && r.only === null && r.stage === 'story'));
  assert.ok(rows.filter((r) => r.name === 'Swirlix').every((r) => r.only === 'X'));
  assert.ok(rows.filter((r) => r.name === 'Spritzee').every((r) => r.only === 'Y'));
  assert.match(rows[0].href, /\?game=x-y$/);
});

test('Kalos: post-game places and rows', () => {
  assert.deepEqual(place('x-y', 'unknown-dungeon')!.stages, ['post']); // Mewtwo
  assert.deepEqual(place('x-y', 'sea-spirits-den')!.stages, ['post']);
  assert.deepEqual(place('x-y', 'roaming')!.stages, ['post']);
  const safari = place('x-y', 'friend-safari')!;
  assert.deepEqual(safari.stages, ['post']);
  assert.ok(safari.rows.some((r) => r.sub === 'Ghost'));
  // Terminus Cave: the upper floors in the story, Zygarde's chamber after the Hall of Fame.
  const terminus = place('x-y', 'terminus-cave')!.rows;
  assert.ok(terminus.some((r) => r.sub === '1F' && r.stage === 'story'));
  assert.ok(terminus.some((r) => r.name === 'Zygarde' && r.stage === 'post'));
  assert.ok(terminus.filter((r) => r.sub === "Zygarde's Chamber").every((r) => r.stage === 'post'));
  // The Pokémon Village itself is in the story.
  assert.deepEqual(place('x-y', 'pokemon-village')!.stages, ['story']);
});

test('Alola: a route lists its Pokémon; Sun / Moon labels', () => {
  const garden = place('sun-moon', 'malie-garden')!.rows;
  assert.ok(garden.some((r) => r.stage === 'story'));
  const kartana = garden.find((r) => r.name === 'Kartana')!;
  assert.equal(kartana.only, 'Sun');
  assert.equal(kartana.stage, 'post'); // Ultra Beasts come with Looker, after the Hall of Fame
  assert.equal(garden.find((r) => r.name === 'Celesteela')!.only, 'Moon');
  assert.ok(place('ultra-sun-ultra-moon', 'route-1')!.rows.some((r) => r.name === 'Rowlet' && r.method === 'Gift' && r.sub === 'West'));
});

test('Alola: post-game places in each game', () => {
  for (const g of ['sun-moon', 'ultra-sun-ultra-moon']) {
    for (const id of ['poni-plains', 'poni-gauntlet', 'resolution-cave', 'ruins-of-conflict']) {
      assert.deepEqual(place(g, id)!.stages, ['post'], `${g} ${id}`);
    }
    // Solgaleo / Lunala at the Altar are story (Sun / Moon); Cosmog by the lake comes later.
    const altar = place(g, 'altar')!.rows;
    assert.ok(altar.filter((r) => r.name === 'Cosmog').every((r) => r.stage === 'post'), g);
    assert.ok(place(g, 'poke-pelago')!.rows.some((r) => r.sub === 'After the Elite Four' && r.stage === 'post'), g);
    assert.ok(place(g, 'poke-pelago')!.rows.some((r) => r.sub === 'From Poni Island' && r.stage === 'story'), g);
  }
  assert.deepEqual(place('sun-moon', 'aether-paradise')!.stages, ['post']);
  assert.ok(place('sun-moon', 'ten-carat-hill')!.rows.some((r) => r.name === 'Necrozma' && r.stage === 'post'));
  assert.ok(place('ultra-sun-ultra-moon', 'mount-lanakila')!.rows.some((r) => r.name === 'Necrozma' && r.stage === 'post'));
  assert.ok(place('ultra-sun-ultra-moon', 'hauoli')!.rows.some((r) => r.name === 'Magearna' && r.stage === 'event'));
});

test('Alola: Ultra Sun / Ultra Moon places are not on the Sun / Moon map', () => {
  for (const id of ['ultra-space-wilds', 'ultra-space', 'ultra-megalopolis', 'rocket-castle', 'heahea-beach']) {
    assert.ok(place('ultra-sun-ultra-moon', id), id);
    assert.equal(place('sun-moon', id), undefined, id);
  }
  const wilds = place('ultra-sun-ultra-moon', 'ultra-space-wilds')!;
  assert.deepEqual(wilds.stages, ['post']);
  assert.ok(wilds.rows.some((r) => r.name === 'Dialga' && r.only === 'Ultra Sun'));
  assert.ok(place('ultra-sun-ultra-moon', 'ultra-megalopolis')!.rows.some((r) => r.name === 'Poipole' && r.stage === 'story'));
  // And the other way: the Hoenn-named area PokeAPI gives Sun is only on the Sun / Moon map.
  assert.ok(place('sun-moon', 'new-mauville'));
  assert.equal(place('ultra-sun-ultra-moon', 'new-mauville'), undefined);
});
