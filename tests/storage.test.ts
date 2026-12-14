// Run with `npm test` (Node's built-in test runner; Node strips the types).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  KEY, LEGACY_KEYS, emptySave, fromLegacy, generationFromRegion, load, merge,
  normalize, parseImport, save, serialize, toggleCaught, toggleFavorite, toggleSeen,
} from '../src/lib/storage.ts';

function memoryStore(init: Record<string, string> = {}) {
  const map = new Map(Object.entries(init));
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => { map.set(k, v); },
  };
}

// A realistic v1 save, in the exact shape the old site wrote.
const V1 = {
  [LEGACY_KEYS.progress]: JSON.stringify({
    'generation-i': { seen: [1, 4, 6, 25], caught: [4, 6] },
    'generation-ii': { seen: [152], caught: [155] }, // caught but not seen: must become seen
    'generation-ix': { seen: ['906', 906], caught: [] }, // string ids and duplicates
  }),
  [LEGACY_KEYS.favorites]: JSON.stringify([6, '25', 'x']),
  [LEGACY_KEYS.regions]: JSON.stringify(['generation-i', 'generation-iv', 'nonsense']),
  [LEGACY_KEYS.types]: JSON.stringify(['Fire', 'water', '']),
};

test('generationFromRegion maps v1 region keys', () => {
  assert.equal(generationFromRegion('generation-i'), 1);
  assert.equal(generationFromRegion('Generation-IX'), 9);
  assert.equal(generationFromRegion('kanto'), undefined);
});

test('migrates a full v1 save without losing anything', () => {
  const store = memoryStore(V1);
  const { data, migrated } = load(store);
  assert.equal(migrated, true);
  assert.deepEqual(data.seen, [1, 4, 6, 25, 152, 155, 906]);
  assert.deepEqual(data.caught, [4, 6, 155]);
  assert.deepEqual(data.favorites, [6, 25]);
  assert.deepEqual(data.prefs, { generations: [1, 4], types: ['fire', 'water'] });
  // Written to the new key, and v1 keys kept as a backup.
  assert.deepEqual(JSON.parse(store.map.get(KEY)!), data);
  for (const k of Object.values(LEGACY_KEYS)) assert.equal(store.map.get(k), V1[k]);
});

test('second load reads v2 and does not migrate again', () => {
  const store = memoryStore(V1);
  load(store);
  store.map.set(LEGACY_KEYS.favorites, '[1,2,3]'); // later v1 changes are ignored
  const { data, migrated } = load(store);
  assert.equal(migrated, false);
  assert.deepEqual(data.favorites, [6, 25]);
});

test('one corrupt v1 key does not lose the others', () => {
  const data = fromLegacy({ progress: '{not json', favorites: '[7]' });
  assert.deepEqual(data.seen, []);
  assert.deepEqual(data.favorites, [7]);
});

test('empty storage gives an empty save and writes nothing', () => {
  const store = memoryStore();
  const { data, migrated } = load(store);
  assert.equal(migrated, false);
  assert.deepEqual(data, emptySave());
  assert.equal(store.map.size, 0);
});

test('a failed write is not reported as migrated', () => {
  const store = memoryStore(V1);
  store.setItem = () => { throw new Error('QuotaExceededError'); };
  const { data, migrated } = load(store);
  assert.equal(migrated, false);
  assert.deepEqual(data.caught, [4, 6, 155]);
  assert.equal(save(store, data), false);
});

test('toggles keep caught a subset of seen', () => {
  let d = emptySave();
  d = toggleCaught(d, 10);
  assert.deepEqual([d.seen, d.caught], [[10], [10]]);
  d = toggleCaught(d, 10); // uncatch keeps seen
  assert.deepEqual([d.seen, d.caught], [[10], []]);
  d = toggleCaught(d, 10);
  d = toggleSeen(d, 10); // unsee also uncatches
  assert.deepEqual([d.seen, d.caught], [[], []]);
  d = toggleFavorite(toggleFavorite(d, 3), 1);
  assert.deepEqual(d.favorites, [1, 3]);
  assert.deepEqual(toggleFavorite(d, 3).favorites, [1]);
});

test('imports a v2 export', () => {
  const exported = serialize({ ...emptySave(), seen: [1], caught: [2], favorites: [3], prefs: { status: 'caught' } });
  const d = parseImport(exported);
  assert.deepEqual(d, { version: 2, seen: [1, 2], caught: [2], favorites: [3], prefs: { status: 'caught' } });
});

test('imports a v1 export (the raw pokemonProgress object)', () => {
  const d = parseImport(V1[LEGACY_KEYS.progress]);
  assert.deepEqual(d.caught, [4, 6, 155]);
  assert.deepEqual(d.seen, [1, 4, 6, 25, 152, 155, 906]);
});

test('rejects files that are not progress exports', () => {
  assert.throws(() => parseImport('not json'));
  assert.throws(() => parseImport('[1,2,3]'));
  assert.throws(() => parseImport('{"version": 3}'));
  assert.throws(() => parseImport('{"name": "Bulbasaur"}'));
});

test('merge unions progress and keeps the base prefs', () => {
  const a = normalize({ seen: [1], caught: [], favorites: [5], prefs: { status: 'seen' } });
  const b = normalize({ seen: [2], caught: [3], favorites: [5], prefs: { status: 'caught' } });
  assert.deepEqual(merge(a, b), { version: 2, seen: [1, 2, 3], caught: [3], favorites: [5], prefs: { status: 'seen' } });
});

test('normalize drops invalid ids and unknown prefs', () => {
  const d = normalize({ seen: [0, -1, 1.5, 'a', 3], caught: null, favorites: 'x', prefs: { status: 'bogus', types: ['Fire'] } });
  assert.deepEqual(d, { version: 2, seen: [3], caught: [], favorites: [], prefs: { types: ['fire'] } });
});
