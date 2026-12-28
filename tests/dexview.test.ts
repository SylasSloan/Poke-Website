// Run with `npm test`. Pure helpers behind the dex grid's script.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rangeIds, toMark, parseView, viewSearch } from '../src/lib/dexview.ts';
import { effective, markAll, toggle, emptySave, marksIn } from '../src/lib/storage.ts';

test('rangeIds takes the shown cards between two positions, either way round', () => {
  const ids = [1, 2, 3, 4, 5, 6];
  const shown = [true, true, false, true, true, true];
  assert.deepEqual(rangeIds(ids, shown, 1, 4), [2, 4, 5]);
  assert.deepEqual(rangeIds(ids, shown, 4, 1), [2, 4, 5]);
  assert.deepEqual(rangeIds(ids, shown, 0, 0), [1]);
  assert.deepEqual(rangeIds(ids, shown, -3, 99), [1, 2, 4, 5, 6], 'clamped to the list');
  // A Pokémon in two sections (Sword / Shield's dexes overlap) is marked once.
  assert.deepEqual(rangeIds([7, 8, 7], [true, true, true], 0, 2), [7, 8]);
});

test('toMark leaves out what is already marked, so national bulk marks skip game-only marks', () => {
  assert.deepEqual(toMark([3, 1, 2, 3], [2]), [3, 1]);
  // Caught in Red / Blue: on the national dex it shows (locked) and is not copied into the national marks.
  let d = toggle(emptySave(), 'red-blue', 'caught', 25);
  const add = toMark([1, 25, 26], effective(d).caught);
  assert.deepEqual(add, [1, 26]);
  d = markAll(d, 'national', 'caught', add);
  assert.deepEqual(marksIn(d, 'national').caught, [1, 26]);
  assert.deepEqual(effective(d).caught, [1, 25, 26]);
});

const known = { statuses: ['all', 'seen', 'caught', 'missing', 'favorites'], types: ['fire', 'water'], groups: ['1', '2'] };

test('parseView reads ?q=&status=&types=&dex=, dropping unknown values', () => {
  assert.equal(parseView('', known), null, 'no filters in the URL: saved prefs apply');
  assert.equal(parseView('?form=x&game=y', known), null);
  assert.deepEqual(parseView('?q=%23025&status=caught&types=Fire,grass,water,fire&dex=2,9', known),
    { q: '#025', status: 'caught', types: ['fire', 'water'], groups: ['2'] });
  assert.deepEqual(parseView('?status=bogus', known), { q: '', status: 'all', types: [], groups: [] });
  assert.equal(parseView('?status=not-caught', known)!.status, 'missing');
});

test('viewSearch writes the filters, leaves out defaults and keeps other parameters', () => {
  assert.equal(viewSearch({ q: '', status: 'all', types: [], groups: [] }), '');
  assert.equal(viewSearch({ q: 'mr. mime', status: 'missing', types: ['fire', 'water'], groups: ['1'] }, '?q=old&x=1'),
    '?x=1&q=mr.+mime&status=missing&types=fire,water&dex=1');
  const round = { q: 'a,b & c', status: 'seen', types: ['water'], groups: ['1', '2'] };
  assert.deepEqual(parseView(viewSearch(round), known), round);
});
