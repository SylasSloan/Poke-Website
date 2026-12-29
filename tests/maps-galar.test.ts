// Run with `npm test`. The Galar map (Sword / Shield, with the Isle of Armor and the Crown Tundra) against the real data/ files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../src/lib/games.ts';
import { mapFor, areaOf } from '../src/lib/maps/index.ts';
import { mapView, isLazy, mapNotes } from '../src/lib/mapdata.ts';

const view = (g = 'sword-shield') => mapView(GAMES.find((x) => x.slug === g)!)!;
const place = (id: string) => view().places.find((p) => p.place.id === id)!;

test('Sword / Shield has the Galar map; Max Raid dens of a zone are one area', () => {
  const map = mapFor('sword-shield')!;
  assert.equal(map.slug, 'galar');
  assert.equal(areaOf(map, 'Bridge Field Max Den C'), 'Bridge Field Max Raid Dens');
  assert.equal(areaOf(map, 'Bridge Field Area'), 'Bridge Field Area');
  const dens = place('bridge-field').rows.filter((r) => r.sub === 'Max Raid dens');
  assert.ok(dens.length > 0 && dens.every((r) => r.method === 'Max Raid'));
  // One row per species, method and stage across the dens, not one per den.
  const keys = dens.map((r) => [r.name, r.stage, r.only].join('|'));
  assert.equal(new Set(keys).size, keys.length);
});

test('Wild Area rows split by the Hall of Fame; version-only rows say so; DLC rows are not "only"', () => {
  const rows = place('bridge-field').rows;
  assert.ok(rows.some((r) => r.stage === 'story') && rows.some((r) => r.stage === 'post'));
  assert.ok(rows.some((r) => r.name === 'Mawile' && r.only === 'Sword'));
  assert.ok(rows.some((r) => r.name === 'Croagunk' && r.only === 'Shield'));
  const ioa = place('fields-of-honor').rows;
  assert.ok(ioa.length > 0 && ioa.some((r) => r.only === null), 'Isle of Armor rows in both games are not version-only');
  assert.ok(place('max-lair').rows.length > 0);
});

test('post-game: Zacian and Leon’s Charmander; Let’s Go gifts are events', () => {
  assert.ok(place('energy-plant').rows.some((r) => r.name === 'Zacian' && r.stage === 'post' && r.only === 'Sword'));
  assert.ok(place('energy-plant').rows.some((r) => r.name === 'Eternatus' && r.stage === 'story'));
  assert.ok(place('postwick').rows.some((r) => r.name === 'Charmander' && r.stage === 'post'));
  assert.deepEqual(place('meetup-spot').stages, ['event']);
});

test('the map notes drop the story stage and collapse every weather', () => {
  assert.equal(mapNotes('Weather: Normal, Overcast, Raining, Thunderstorm, Snowing, Snowstorm, Intense Sun, Sandstorm, Fog · Story: after the Hall of Fame'), 'Any weather');
  assert.equal(mapNotes('Weather: Fog · Story: before the Hall of Fame'), 'Weather: Fog');
  assert.equal(mapNotes('Time: Night'), 'Time: Night');
  assert.ok(place('bridge-field').rows.every((r) => !r.conditions.includes('Story:')));
});

test('only big maps load their panels lazily', () => {
  assert.equal(isLazy(view()), true);
  assert.equal(isLazy(view('emerald')), false);
  assert.equal(isLazy(view('legends-arceus')), false);
});
