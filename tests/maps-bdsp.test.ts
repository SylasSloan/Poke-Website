// Run with `npm test`. Brilliant Diamond / Shining Pearl on the Sinnoh map, against the real data/ files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../src/lib/games.ts';
import { mapFor } from '../src/lib/maps/index.ts';
import { mapView } from '../src/lib/mapdata.ts';

const view = (g: string) => mapView(GAMES.find((x) => x.slug === g)!)!;
const place = (g: string, id: string) => view(g).places.find((p) => p.place.id === id);
const BD = 'brilliant-diamond-shining-pearl';

test('BDSP shares the Sinnoh map, with its own places', () => {
  assert.equal(mapFor(BD)?.slug, 'sinnoh');
  assert.ok(place(BD, 'grand-underground')!.rows.length > 0);
  assert.ok(place(BD, 'fullmoon-island'));
  assert.equal(place('diamond-pearl', 'fullmoon-island'), undefined);
  assert.equal(place(BD, 'distortion-world'), undefined);
});

test('BDSP stages follow Diamond / Pearl, with its own legendaries', () => {
  const rows = (id: string) => place(BD, id)!.rows;
  assert.ok(rows('route-201').some((r) => r.name === 'Starly' && r.stage === 'story'));
  assert.ok(rows('spear-pillar').some((r) => r.name === 'Dialga' && r.only === 'Brilliant Diamond' && r.stage === 'story'));
  assert.deepEqual(place(BD, 'stark-mountain')!.stages, ['post']);
  assert.deepEqual(place(BD, 'fullmoon-island')!.stages, ['post']);
  assert.deepEqual(place(BD, 'flower-paradise')!.stages, ['event']);
  assert.ok(rows('floaroma').some((r) => r.name === 'Mew' && r.stage === 'event'));
  assert.ok(rows('victory-road').some((r) => r.sub === 'Back (National Dex)' && r.stage === 'post'));
  assert.ok(rows('victory-road').some((r) => r.stage === 'story'));
});
