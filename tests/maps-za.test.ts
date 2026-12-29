// Run with `npm test`. The Lumiose City map (Legends: Z-A and its Mega Dimension DLC) against the real data/ files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../src/lib/games.ts';
import { mapFor } from '../src/lib/maps/index.ts';
import { mapView, unplacedAreas } from '../src/lib/mapdata.ts';

const game = GAMES.find((x) => x.slug === 'legends-za')!;
const place = (id: string) => mapView(game)!.places.find((p) => p.place.id === id)!;

test('Legends: Z-A has the Lumiose map and every area is placed', () => {
  assert.equal(mapFor('legends-za')!.slug, 'lumiose');
  assert.deepEqual(unplacedAreas(game), []);
});

test('Wild Zones and districts have rows; the Kanto starters are gifts at the Research Lab', () => {
  for (let i = 1; i <= 20; i++) assert.ok(place(`wild-zone-${i}`).rows.length > 0, `Wild Zone ${i}`);
  assert.ok(place('vert-district').rows.length > 0);
  for (const s of ['Bulbasaur', 'Charmander', 'Squirtle']) assert.ok(place('pokemon-research-lab').rows.some((r) => r.name === s), s);
});

test('Mega Dimension rows are DLC, not "only" rows', () => {
  const rows = place('hyperspace-lumiose').rows;
  assert.ok(rows.length > 0 && rows.every((r) => r.only === null));
  assert.ok(place('wild-zone-1').rows.every((r) => r.only === null));
});
