// Run with `npm test`. The Kanto and Johto maps (src/lib/maps/kanto.ts, johto.ts) against the real data/ files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../src/lib/games.ts';
import { mapFor, viewOf, rowStage } from '../src/lib/maps/index.ts';
import { mapView, gameVersions } from '../src/lib/mapdata.ts';

const game = (slug: string) => GAMES.find((g) => g.slug === slug)!;
const view = (g: string) => mapView(game(g))!;
const place = (g: string, id: string) => view(g).places.find((p) => p.place.id === id)!;
const names = (g: string, id: string, stage?: string) =>
  [...new Set(place(g, id).rows.filter((r) => !stage || r.stage === stage).map((r) => r.name))];

test('the Kanto and Johto maps serve their games', () => {
  for (const g of ['red-blue', 'yellow', 'firered-leafgreen', 'lets-go']) assert.equal(mapFor(g)?.slug, 'kanto', g);
  for (const g of ['gold-silver', 'crystal', 'heartgold-soulsilver']) assert.equal(mapFor(g)?.slug, 'johto', g);
  // Let's Go's version group has its own slug.
  assert.deepEqual(gameVersions('lets-go'), ['lets-go-pikachu', 'lets-go-eevee']);
});

test('a known route: its Pokémon and version-only rows', () => {
  assert.deepEqual(names('red-blue', 'route-1').sort(), ['Pidgey', 'Rattata']);
  const r4 = place('red-blue', 'route-4').rows;
  assert.equal(r4.find((r) => r.name === 'Ekans')?.only, 'Red');
  assert.equal(r4.find((r) => r.name === 'Sandshrew')?.only, 'Blue');
  assert.ok(r4.some((r) => r.sub === 'Pokémon Center' && r.name === 'Magikarp'));
  assert.match(r4[0].href, /\?game=red-blue$/);
  // Johto: Route 29's Sentret, both versions.
  assert.ok(place('gold-silver', 'route-29').rows.some((r) => r.name === 'Sentret' && r.stage === 'story'));
});

test('Cerulean Cave comes after the Hall of Fame in every Kanto game', () => {
  for (const g of ['red-blue', 'yellow', 'firered-leafgreen', 'lets-go']) {
    assert.deepEqual(place(g, 'cerulean-cave').stages, ['post'], g);
    assert.ok(names(g, 'cerulean-cave').includes('Mewtwo'), g);
  }
  assert.deepEqual(place('red-blue', 'route-1').stages, ['story']);
  // Let's Go: the legendary birds fly over the routes once you're Champion.
  assert.deepEqual(names('lets-go', 'route-1', 'post').sort(), ['Articuno', 'Moltres', 'Zapdos']);
  assert.ok(!names('lets-go', 'route-1', 'story').includes('Articuno'));
});

test('Sevii Islands are only on the FireRed / LeafGreen map, Four to Seven after the Hall of Fame', () => {
  for (const g of ['red-blue', 'yellow', 'lets-go']) {
    assert.equal(view(g).places.some((p) => p.place.id === 'one-island'), false, g);
    assert.deepEqual(viewOf(mapFor(g)!, g), [0, 40, 1080, 760]);
  }
  assert.ok(names('firered-leafgreen', 'kindle-road').length > 0);
  assert.deepEqual(place('firered-leafgreen', 'kindle-road').stages, ['story']);
  assert.deepEqual(place('firered-leafgreen', 'icefall-cave').stages, ['post']);
  assert.deepEqual(place('firered-leafgreen', 'tanoby-ruins').stages, ['post']);
  assert.ok(place('firered-leafgreen', 'tanoby-ruins').rows.some((r) => r.sub === 'Monean Chamber' && r.name === 'Unown'));
  assert.deepEqual(place('firered-leafgreen', 'ruby-path').stages, ['post']);
  assert.deepEqual(place('firered-leafgreen', 'navel-rock').stages, ['event']);
  assert.deepEqual(place('firered-leafgreen', 'birth-island').stages, ['event']);
  // Altering Cave: Zubat after the Hall of Fame, the rest only through Mystery Gift.
  assert.deepEqual(names('firered-leafgreen', 'altering-cave', 'post'), ['Zubat']);
  assert.ok(names('firered-leafgreen', 'altering-cave', 'event').includes('Smeargle'));
  assert.equal(viewOf(mapFor('firered-leafgreen')!, 'firered-leafgreen')[2], 1490);
});

test('Johto games: Kanto and Mt. Silver after the Hall of Fame, the road to the League before it', () => {
  for (const g of ['gold-silver', 'crystal', 'heartgold-soulsilver']) {
    for (const id of ['route-1', 'route-22', 'vermilion', 'mt-moon', 'route-28', 'mt-silver']) assert.deepEqual(place(g, id).stages, ['post'], `${g} ${id}`);
    for (const id of ['route-27', 'route-26', 'tohjo-falls', 'victory-road', 'route-29']) assert.deepEqual(place(g, id).stages, ['story'], `${g} ${id}`);
  }
  // Cerulean Cave is only in HeartGold / SoulSilver's Kanto.
  assert.equal(view('gold-silver').places.some((p) => p.place.id === 'cerulean-cave'), false);
  assert.deepEqual(place('heartgold-soulsilver', 'cerulean-cave').stages, ['post']);
});

test('Johto legends: by version, and events', () => {
  const lugia = place('gold-silver', 'whirl-islands').rows.filter((r) => r.name === 'Lugia');
  assert.deepEqual(lugia.map((r) => [r.stage, r.only]).sort(), [['post', 'Gold'], ['story', 'Silver']]);
  const hooh = place('heartgold-soulsilver', 'bell-tower').rows.filter((r) => r.name === 'Ho-Oh');
  assert.deepEqual(hooh.map((r) => [r.stage, r.only]).sort(), [['post', 'SoulSilver'], ['story', 'HeartGold']]);
  assert.deepEqual(names('crystal', 'ilex-forest', 'event'), ['Celebi']);
  assert.ok(names('crystal', 'bell-tower', 'story').includes('Suicune'));
  assert.deepEqual(place('heartgold-soulsilver', 'embedded-tower').stages, ['post']);
  assert.deepEqual(place('heartgold-soulsilver', 'sinjoh-ruins').stages, ['event']);
  assert.deepEqual(names('heartgold-soulsilver', 'roaming', 'post').sort(), ['Latias', 'Latios']);
  assert.deepEqual(names('heartgold-soulsilver', 'roaming', 'story').sort(), ['Entei', 'Raikou']);
  // National Park: the Bug-Catching Contest's National Dex rows come later.
  const park = place('heartgold-soulsilver', 'national-park');
  assert.deepEqual(park.stages, ['story', 'post']);
  assert.ok(park.rows.some((r) => r.stage === 'post' && r.name === 'Combee'));
  assert.ok(!park.rows.some((r) => r.stage === 'story' && r.name === 'Combee'));
});

test('rowStage: later rows can be limited to one version', () => {
  const map = mapFor('gold-silver')!;
  const p = map.places.find((x) => x.id === 'whirl-islands')!;
  const row = { area: 'Whirl Islands B2F', method: 'Static', species: 'lugia', conditions: [] };
  assert.equal(rowStage(map, p, 'gold-silver', { ...row, version: 'gold' }), 'post');
  assert.equal(rowStage(map, p, 'gold-silver', { ...row, version: 'silver' }), 'story');
  assert.equal(rowStage(map, p, 'gold-silver', { ...row, conditions: ['Story Progress National Dex'], version: 'silver' }), 'post');
});

test('every place a game shows sits inside that game’s part of the box', () => {
  for (const g of ['red-blue', 'yellow', 'firered-leafgreen', 'lets-go', 'gold-silver', 'crystal', 'heartgold-soulsilver']) {
    const [x0, y0, w, h] = viewOf(mapFor(g)!, g);
    for (const { place: p } of view(g).places) {
      const pts = p.kind === 'route' ? p.points : p.kind === 'elsewhere' ? [] : [[p.x, p.y]];
      for (const [x, y] of pts) assert.ok(x >= x0 && x <= x0 + w && y >= y0 && y <= y0 + h, `${g} ${p.id} ${x},${y}`);
    }
  }
});
