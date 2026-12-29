// Run with `npm test`. The Unova map (src/lib/maps/unova.ts) for Black / White and Black 2 / White 2.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../src/lib/games.ts';
import { mapFor, rowStage, type Place, type RegionMap } from '../src/lib/maps/index.ts';
import { mapView } from '../src/lib/mapdata.ts';

const BW = 'black-white', B2 = 'black-2-white-2';
const view = (g: string) => mapView(GAMES.find((x) => x.slug === g)!)!;
const place = (g: string, id: string) => view(g).places.find((p) => p.place.id === id);
const stages = (g: string, id: string) => place(g, id)!.stages;

test('both game pairs use the Unova map', () => {
  assert.equal(mapFor(BW)?.slug, 'unova');
  assert.equal(mapFor(B2)?.slug, 'unova');
});

test('Route 5 lists its version exclusives', () => {
  const rows = place(BW, 'route-5')!.rows;
  const only = (name: string) => [...new Set(rows.filter((r) => r.name === name).map((r) => r.only))];
  assert.deepEqual(only('Gothita'), ['Black']);
  assert.deepEqual(only('Solosis'), ['White']);
  assert.ok(rows.some((r) => r.name === 'Minccino' && r.only === null && r.stage === 'story'));
});

test('places limited to one game pair', () => {
  // Black 2 / White 2's new south-west and east.
  for (const id of ['aspertia', 'route-19', 'virbank-complex', 'humilau', 'reversal-mountain', 'route-23']) {
    assert.equal(place(BW, id), undefined, `${id} in Black / White`);
    assert.ok(place(B2, id), `${id} missing in Black 2 / White 2`);
  }
  assert.ok(place(B2, 'aspertia')!.rows.some((r) => r.name === 'Snivy' && r.method === 'Gift'));
  // Black / White only: Liberty Garden (Victini, an event) and Cold Storage.
  assert.equal(place(B2, 'liberty-garden'), undefined);
  assert.equal(place(B2, 'cold-storage'), undefined);
  assert.deepEqual(stages(BW, 'liberty-garden'), ['event']);
  assert.deepEqual(place(BW, 'liberty-garden')!.rows.map((r) => r.name), ['Victini']);
});

test('post-game: the east in Black / White, the west in Black 2 / White 2', () => {
  for (const id of ['route-11', 'route-14', 'undella', 'abundant-shrine', 'challengers-cave', 'route-18']) assert.deepEqual(stages(BW, id), ['post'], id);
  assert.ok(place(BW, 'giant-chasm')!.rows.some((r) => r.name === 'Kyurem' && r.stage === 'post'));
  assert.deepEqual(stages(BW, 'route-1'), ['story']);
  assert.deepEqual(stages(BW, 'striaton'), ['story']);

  for (const id of ['route-1', 'route-2', 'striaton', 'dreamyard', 'clay-tunnel', 'underground-ruins', 'nature-preserve']) assert.deepEqual(stages(B2, id), ['post'], id);
  assert.deepEqual(stages(B2, 'route-14'), ['story']);
  // Giant Chasm is the story's climax in Black 2 / White 2; only Kyurem waits for the Hall of Fame.
  const chasm = place(B2, 'giant-chasm')!.rows;
  assert.ok(chasm.filter((r) => r.name === 'Kyurem').every((r) => r.stage === 'post'));
  assert.ok(chasm.filter((r) => r.name !== 'Kyurem').every((r) => r.stage === 'story'));
});

test('row-level stages: legendaries, the lake trio and events', () => {
  // Black / White: the Swords of Justice and the Friday Musharna after the Hall of Fame.
  assert.ok(place(BW, 'mistralton-cave')!.rows.every((r) => (r.name === 'Cobalion') === (r.stage === 'post')));
  assert.ok(place(BW, 'dreamyard')!.rows.filter((r) => r.name === 'Musharna' && r.method === 'Static').every((r) => r.stage === 'post'));
  assert.ok(place(BW, 'dreamyard')!.rows.some((r) => r.name === 'Pansage' && r.stage === 'story'));
  assert.ok(place(BW, 'lostlorn-forest')!.rows.every((r) => (r.name === 'Zoroark') === (r.stage === 'event')));
  // Black 2 / White 2: Mesprit after the Cave of Being; Terrakion's first chance is in the story, the second after.
  assert.ok(place(B2, 'celestial-tower')!.rows.every((r) => (r.name === 'Mesprit') === (r.stage === 'post')));
  const terrakion = place(B2, 'route-22')!.rows.filter((r) => r.name === 'Terrakion');
  assert.deepEqual(terrakion.map((r) => r.stage).sort(), ['post', 'story']);
  assert.deepEqual(place(B2, 'reversal-mountain')!.rows.filter((r) => r.stage === 'post').map((r) => r.name), ['Heatran']);
});

test('postConditions move a row later, never earlier', () => {
  const map = { postConditions: ['Story Progress Juniper Cave of Being'], laterRows: [] } as unknown as RegionMap;
  const p: Place = { kind: 'elsewhere', id: 'x', name: 'X', areas: ['A'] };
  const row = (conditions: string[]) => ({ area: 'A', method: 'Static', species: 'uxie', conditions });
  assert.equal(rowStage(map, p, B2, row(['Story Progress Juniper Cave of Being'])), 'post');
  assert.equal(rowStage(map, p, B2, row([])), 'story');
  assert.equal(rowStage(map, { ...p, event: [B2] }, B2, row(['Story Progress Juniper Cave of Being'])), 'event');
});

test('numbered chambers show as one sub-area, without repeated rows', () => {
  const rows = place(B2, 'reversal-mountain')!.rows;
  assert.deepEqual([...new Set(rows.map((r) => r.sub))].sort(), ['B1F', 'Inside', 'Outside']);
  const keys = rows.map((r) => JSON.stringify([r.name, r.sub, r.method, r.levels, r.chance, r.only]));
  assert.equal(new Set(keys).size, keys.length);
  assert.equal(rows.filter((r) => r.name === 'Woobat' && r.sub === 'Inside').length, 1);
  const grotto = place(B2, 'route-3')!.rows.map((r) => r.sub);
  assert.ok(grotto.includes('Hidden Grotto (pond)') && grotto.includes('Hidden Grotto (dark grass)'), grotto.join());
});
