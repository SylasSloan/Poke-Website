// Run with `npm test` (Node's built-in test runner; Node strips the types).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  KEY, V2_KEY, LEGACY_KEYS, emptySave, emptyMarks, fromLegacy, fromV2, generationFromRegion, load, merge,
  normalize, parseImport, save, serialize, toggle, toggleFavorite, effective, marksIn, gamesWith, markAll,
  migrationNotice,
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
// A v2 save, as the site wrote it from 2026-12-14 to 2026-12-28.
const V2 = JSON.stringify({ version: 2, seen: [1, 4, 25], caught: [4], favorites: [25], prefs: { status: 'caught', generations: [1] } });

test('generationFromRegion maps v1 region keys', () => {
  assert.equal(generationFromRegion('generation-i'), 1);
  assert.equal(generationFromRegion('Generation-IX'), 9);
  assert.equal(generationFromRegion('kanto'), undefined);
});

test('migrates a full v1 save into the national marks without losing anything', () => {
  const store = memoryStore(V1);
  const { data, migrated } = load(store);
  assert.equal(migrated, 'v1');
  assert.deepEqual(data.national, { seen: [1, 4, 6, 25, 152, 155, 906], caught: [4, 6, 155], shiny: [] });
  assert.deepEqual(data.games, {});
  assert.deepEqual(data.favorites, [6, 25]);
  assert.deepEqual(data.prefs, { generations: [1, 4], types: ['fire', 'water'] });
  // Written to the new key, and v1 keys kept as a backup.
  assert.deepEqual(JSON.parse(store.map.get(KEY)!), data);
  for (const k of Object.values(LEGACY_KEYS)) assert.equal(store.map.get(k), V1[k]);
});

test('migrates a v2 save into the national marks; games start empty; v2 kept', () => {
  const store = memoryStore({ [V2_KEY]: V2, ...V1 }); // v2 wins over v1
  const { data, migrated } = load(store);
  assert.equal(migrated, 'v2');
  assert.deepEqual(data.national, { seen: [1, 4, 25], caught: [4], shiny: [] });
  assert.deepEqual(data.games, {});
  assert.deepEqual(data.favorites, [25]);
  assert.deepEqual(data.prefs, { status: 'caught', generations: [1] });
  assert.equal(store.map.get(V2_KEY), V2);
  assert.match(migrationNotice(migrated, data)!, /1 caught.*National Pokédex/);
});

test('second load reads v3 and does not migrate again', () => {
  const store = memoryStore(V1);
  load(store);
  store.map.set(LEGACY_KEYS.favorites, '[1,2,3]'); // later v1 changes are ignored
  store.map.set(V2_KEY, V2);
  const { data, migrated } = load(store);
  assert.equal(migrated, null);
  assert.deepEqual(data.favorites, [6, 25]);
});

test('one corrupt v1 key does not lose the others', () => {
  const data = fromLegacy({ progress: '{not json', favorites: '[7]' });
  assert.deepEqual(data.national.seen, []);
  assert.deepEqual(data.favorites, [7]);
});

test('empty storage gives an empty save and writes nothing', () => {
  const store = memoryStore();
  const { data, migrated } = load(store);
  assert.equal(migrated, null);
  assert.deepEqual(data, emptySave());
  assert.equal(store.map.size, 0);
});

test('a failed write is not reported as migrated', () => {
  const store = memoryStore(V1);
  store.setItem = () => { throw new Error('QuotaExceededError'); };
  const { data, migrated } = load(store);
  assert.equal(migrated, null);
  assert.deepEqual(data.national.caught, [4, 6, 155]);
  assert.equal(save(store, data), false);
});

test('toggles: shiny implies caught implies seen, per scope', () => {
  let d = emptySave();
  d = toggle(d, 'red-blue', 'caught', 10);
  assert.deepEqual(marksIn(d, 'red-blue'), { seen: [10], caught: [10], shiny: [] });
  assert.deepEqual(d.national, emptyMarks(), 'a game mark leaves the national marks alone');
  d = toggle(d, 'red-blue', 'caught', 10); // uncatch keeps seen
  assert.deepEqual(marksIn(d, 'red-blue'), { seen: [10], caught: [], shiny: [] });
  d = toggle(d, 'red-blue', 'shiny', 10); // shiny catches
  assert.deepEqual(marksIn(d, 'red-blue'), { seen: [10], caught: [10], shiny: [10] });
  d = toggle(d, 'red-blue', 'seen', 10); // unsee clears everything
  assert.deepEqual(d.games, {}, 'an emptied game is dropped');
  d = toggleFavorite(toggleFavorite(d, 3), 1);
  assert.deepEqual(d.favorites, [1, 3]);
  assert.deepEqual(toggleFavorite(d, 3).favorites, [1]);
});

test('effective() is the national marks plus every game; gamesWith() names the games', () => {
  let d = toggle(emptySave(), 'national', 'caught', 1);
  d = toggle(d, 'red-blue', 'caught', 4);
  d = toggle(d, 'emerald', 'caught', 4);
  d = toggle(d, 'emerald', 'seen', 25);
  assert.deepEqual(effective(d), { seen: [1, 4, 25], caught: [1, 4], shiny: [] });
  assert.deepEqual(gamesWith(d, 4), ['emerald', 'red-blue']);
  assert.deepEqual(gamesWith(d, 25, 'seen'), ['emerald']);
});

test('markAll marks a list in one scope', () => {
  const d = markAll(emptySave(), 'x-y', 'caught', [3, 1, 2, 2]);
  assert.deepEqual(marksIn(d, 'x-y'), { seen: [1, 2, 3], caught: [1, 2, 3], shiny: [] });
});

test('imports v3, v2 and v1 exports', () => {
  const v3 = serialize(toggle({ ...emptySave(), favorites: [3], prefs: { status: 'caught' } }, 'yellow', 'caught', 2));
  assert.deepEqual(parseImport(v3), {
    version: 3, national: emptyMarks(), games: { yellow: { seen: [2], caught: [2], shiny: [] } }, favorites: [3], prefs: { status: 'caught' },
  });
  assert.deepEqual(parseImport(V2).national, { seen: [1, 4, 25], caught: [4], shiny: [] });
  const d = parseImport(V1[LEGACY_KEYS.progress]);
  assert.deepEqual(d.national.caught, [4, 6, 155]);
  assert.deepEqual(d.national.seen, [1, 4, 6, 25, 152, 155, 906]);
});

test('rejects files that are not progress exports', () => {
  assert.throws(() => parseImport('not json'));
  assert.throws(() => parseImport('[1,2,3]'));
  assert.throws(() => parseImport('{"version": 4}'));
  assert.throws(() => parseImport('{"name": "Bulbasaur"}'));
});

test('merge unions scope by scope and keeps the base prefs', () => {
  const a = normalize({ national: { seen: [1] }, games: { yellow: { caught: [25] } }, favorites: [5], prefs: { status: 'seen' } });
  const b = normalize({ national: { caught: [3] }, games: { yellow: { caught: [26] }, crystal: { seen: [9] } }, favorites: [5], prefs: { status: 'caught' } });
  assert.deepEqual(merge(a, b), {
    version: 3,
    national: { seen: [1, 3], caught: [3], shiny: [] },
    games: { crystal: { seen: [9], caught: [], shiny: [] }, yellow: { seen: [25, 26], caught: [25, 26], shiny: [] } },
    favorites: [5],
    prefs: { status: 'seen' },
  });
});

test('normalize drops invalid ids, bad game keys and unknown prefs', () => {
  const d = normalize({
    national: { seen: [0, -1, 1.5, 'a', 3], caught: null },
    games: { 'Bad Slug': { seen: [1] }, '__proto__': { seen: [1] }, empty: { seen: [] }, ok: { seen: [2] } },
    favorites: 'x', prefs: { status: 'bogus', types: ['Fire'] },
  });
  assert.deepEqual(d, { version: 3, national: { seen: [3], caught: [], shiny: [] }, games: { ok: { seen: [2], caught: [], shiny: [] } }, favorites: [], prefs: { types: ['fire'] } });
  assert.deepEqual(fromV2(null), emptySave());
});

test('the old "not-caught" status pref reads as "missing"', () => {
  assert.equal(normalize({ prefs: { status: 'not-caught' } }).prefs.status, 'missing');
  assert.equal(normalize({ prefs: { status: 'missing' } }).prefs.status, 'missing');
});
