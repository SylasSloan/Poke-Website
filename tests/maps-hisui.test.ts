// Run with `npm test`. The Hisui map (Legends: Arceus) against the real data/ files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../src/lib/games.ts';
import { mapFor, stageLabels } from '../src/lib/maps/index.ts';
import { mapView } from '../src/lib/mapdata.ts';

const view = () => mapView(GAMES.find((g) => g.slug === 'legends-arceus')!)!;
const place = (id: string) => view().places.find((p) => p.place.id === id)!;
const stageOf = (id: string, name: string) => place(id).rows.filter((r) => r.name === name).map((r) => r.stage);

test('Legends: Arceus has the Hisui map, with "After the credits" for its post-game', () => {
  const map = mapFor('legends-arceus')!;
  assert.equal(map.slug, 'hisui');
  assert.equal(stageLabels(map).post, 'After the credits');
  assert.equal(stageLabels(mapFor('emerald')!).post, 'After the Hall of Fame');
  assert.equal(map.labels?.length, 5);
});

test('a field landmark lists its Pokémon in the main story', () => {
  const rows = place('horseshoe-plains').rows;
  assert.ok(rows.some((r) => r.name === 'Bidoof' && r.stage === 'story'), rows.map((r) => r.name).join());
  assert.ok(rows.every((r) => r.href.includes('?game=legends-arceus')));
  assert.ok(place('jubilife-village').rows.some((r) => r.name === 'Rowlet' && r.stage === 'story'));
});

test('legendaries after the credits; Dialga and Palkia end the story; save-data gifts are events', () => {
  assert.deepEqual(stageOf('lake-verity', 'Mesprit'), ['post']);
  assert.deepEqual(stageOf('firespit-island', 'Heatran'), ['post']);
  assert.deepEqual(stageOf('snowpoint-temple', 'Regigigas'), ['post']);
  assert.deepEqual([...new Set(stageOf('moonview-arena', 'Cresselia'))], ['post']);
  assert.deepEqual([...new Set(stageOf('seaside-hollow', 'Manaphy'))], ['post']);
  assert.deepEqual([...new Set(stageOf('bonechill-wastes', 'Tornadus'))], ['post']);
  assert.deepEqual(stageOf('temple-of-sinnoh', 'Arceus'), ['post']);
  assert.deepEqual(stageOf('temple-of-sinnoh', 'Dialga'), ['story']);
  assert.deepEqual(place('turnback-cave').stages, ['post']);
  assert.deepEqual(stageOf('clamberclaw-cliffs', 'Darkrai'), ['event']);
  assert.deepEqual(stageOf('floaro-gardens', 'Shaymin'), ['event']);
});

test('space-time distortions and field-wide Pokémon are listed under the map, by field', () => {
  const stds = place('space-time-distortions');
  assert.equal(stds.place.kind, 'elsewhere');
  assert.ok(stds.rows.some((r) => r.sub === 'Crimson Mirelands' && r.name === 'Cyndaquil' && r.stage === 'post'));
  assert.ok(stds.rows.some((r) => r.stage === 'story'));
  assert.equal(place('across-the-fields').place.kind, 'elsewhere');
});
