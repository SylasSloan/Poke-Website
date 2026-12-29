// Run with `npm test`. Region maps (src/lib/maps, src/lib/mapdata.ts) against the real data/ files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../src/lib/games.ts';
import { MAPS, mapFor, subArea, midpoint, inGame, areaOf } from '../src/lib/maps/index.ts';
import { mapView, unplacedAreas, gameVersions } from '../src/lib/mapdata.ts';
import { allForms } from '../src/lib/data.ts';

const game = (slug: string) => GAMES.find((g) => g.slug === slug)!;
const place = (g: string, id: string) => mapView(game(g))!.places.find((p) => p.place.id === id)!;

test('every encounter area of a mapped game lands on one place, and no place names a missing area', () => {
  for (const map of MAPS) {
    const ids = map.places.map((p) => p.id);
    assert.equal(new Set(ids).size, ids.length, `${map.slug}: duplicate place ids`);
    const areas = map.places.flatMap((p) => p.areas);
    for (const g of map.games) {
      const here = map.places.filter((p) => inGame(p, g)).flatMap((p) => p.areas);
      assert.equal(new Set(here).size, here.length, `${g}: an area is on two places`);
    }
    const known = new Set<string>();
    for (const slug of map.games) {
      assert.deepEqual(unplacedAreas(game(slug)), [], `${slug}: areas with no place`);
      const versions = gameVersions(slug);
      for (const { form } of allForms()) for (const v of versions) for (const e of form.encounters[v] ?? []) known.add(areaOf(map, e.area));
    }
    assert.deepEqual(areas.filter((a) => !known.has(a)), [], `${map.slug}: areas no game has`);
  }
});

test('shapes stay inside the map', () => {
  for (const map of MAPS) {
    for (const p of map.places) {
      const pts = p.kind === 'route' ? p.points : p.kind === 'elsewhere' ? [] : [[p.x, p.y]];
      for (const [x, y] of pts) assert.ok(x >= 0 && x <= map.width && y >= 0 && y <= map.height, `${p.id} ${x},${y}`);
    }
  }
});

test('stages: story, after the Hall of Fame and events, per game', () => {
  assert.ok(place('emerald', 'route-101').rows.some((r) => r.name === 'Poochyena' && r.stage === 'story'));
  // Sky Pillar: post-game in Ruby / Sapphire, story in Emerald.
  assert.deepEqual(place('ruby-sapphire', 'sky-pillar').stages, ['post']);
  assert.deepEqual(place('emerald', 'sky-pillar').stages, ['story']);
  // Emerald's Johto starters come with the National Pokédex.
  assert.ok(place('emerald', 'littleroot').rows.every((r) => r.stage === 'post'));
  assert.equal(place('ruby-sapphire', 'littleroot').rows.length, 0);
  assert.deepEqual(place('emerald', 'battle-frontier').stages, ['post']);
  assert.deepEqual(place('emerald', 'southern-island').stages, ['event']);
  assert.deepEqual(place('emerald', 'roaming').stages, ['post']);
  assert.ok(place('emerald', 'mossdeep').rows.some((r) => r.name === 'Beldum' && r.stage === 'post'));
  assert.ok(place('emerald', 'mossdeep').rows.every((r) => r.name === 'Beldum' || r.stage === 'story'));
});

test('rows name their versions, floors and links', () => {
  const lotad = place('ruby-sapphire', 'route-102').rows.find((r) => r.name === 'Lotad');
  const seedot = place('ruby-sapphire', 'route-102').rows.find((r) => r.name === 'Seedot');
  assert.equal(lotad?.only, 'Sapphire');
  assert.equal(seedot?.only, 'Ruby');
  assert.ok(place('emerald', 'granite-cave').rows.some((r) => r.sub === 'B1F' && r.name === 'Sableye'));
  assert.match(place('emerald', 'route-101').rows[0].href, /\?game=emerald$/);
  assert.match(place('emerald', 'route-101').rows[0].sprite!, /emerald/);
});

test('mapFor, subArea and midpoint', () => {
  assert.equal(mapFor('emerald')?.slug, 'hoenn');
  assert.equal(mapFor('not-a-game'), undefined);
  assert.deepEqual(GAMES.filter((g) => !mapFor(g.slug)).map((g) => g.slug), [], 'every game has a map');
  const HOENN = MAPS.find((m) => m.slug === 'hoenn')!;
  const cave = HOENN.places.find((p) => p.id === 'granite-cave')!;
  assert.equal(subArea(cave, 'Granite Cave B1F'), 'B1F');
  assert.equal(subArea(cave, 'Granite Cave 1fsmall Room'), '1F small room');
  const r104 = HOENN.places.find((p) => p.id === 'route-104')!;
  assert.equal(subArea(r104, 'Hoenn Route 104 Area'), null);
  assert.deepEqual(midpoint([[0, 0], [10, 0], [10, 10]]), [10, 0]);
});

test('awkward area names get readable labels', () => {
  const subs = new Set(place('emerald', 'safari-zone').rows.map((r) => r.sub));
  assert.deepEqual([...subs].sort(), ['North-east (Acro Bike)', 'North-west (Mach Bike)', 'South-east', 'South-west']);
});
