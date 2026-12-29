// Run with `npm test`. The Paldea map (Scarlet / Violet, with Kitakami and the Terarium) against the real data/ files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../src/lib/games.ts';
import { mapFor } from '../src/lib/maps/index.ts';
import { mapView, unplacedAreas, isLazy } from '../src/lib/mapdata.ts';

const game = GAMES.find((x) => x.slug === 'scarlet-violet')!;
const place = (id: string) => mapView(game)!.places.find((p) => p.place.id === id)!;

test('Scarlet / Violet has the Paldea map and every area is placed', () => {
  assert.equal(mapFor('scarlet-violet')!.slug, 'paldea');
  assert.deepEqual(unplacedAreas(game), []);
  assert.equal(isLazy(mapView(game)!), true);
});

test('starters at Cabo Poco; version-only rows; watchtowers are sub-areas', () => {
  for (const s of ['Sprigatito', 'Fuecoco', 'Quaxly']) assert.ok(place('cabo-poco').rows.some((r) => r.name === s && r.only === null), s);
  assert.ok(place('asado-desert').rows.some((r) => r.name === 'Great Tusk' && r.only === 'Scarlet'));
  assert.ok(place('asado-desert').rows.some((r) => r.name === 'Iron Treads' && r.only === 'Violet'));
  assert.ok(place('south-province-area-two').rows.some((r) => r.sub === 'Watchtower' && r.name === 'Gimmighoul'));
});

test('DLC rows are not "only" rows; the post-game is after the credits', () => {
  assert.ok(place('dreaded-den').rows.some((r) => r.name === 'Ogerpon' && r.only === null));
  assert.ok(place('loyalty-plaza').rows.some((r) => r.name === 'Pecharunt' && r.stage === 'post'));
  const zero = place('area-zero').rows;
  assert.ok(zero.some((r) => r.name === 'Koraidon' && r.stage === 'post' && r.only === 'Scarlet'));
  assert.ok(zero.some((r) => r.name === 'Terapagos' && r.stage === 'story'));
  assert.ok(zero.some((r) => r.name === 'Raging Bolt' && r.stage === 'post'));
  const raids = place('tera-raids').rows;
  assert.ok(raids.some((r) => r.stage === 'post' && r.conditions.includes('Raid: 6★')));
  assert.ok(raids.some((r) => r.stage === 'story' && r.conditions.includes('Raid: 1★')));
});
