// Run with `npm test`. The progress link's encode / decode (src/lib/share.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encodeSave, decodeSave, linkCode } from '../src/lib/share.ts';
import { normalize, emptySave } from '../src/lib/storage.ts';

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

test('a save survives the round trip; prefs stay out of the link', async () => {
  const save = normalize({
    national: { seen: [1, 4, 25], caught: [4], shiny: [4] },
    games: { 'red-blue': { caught: [1, 7] }, 'sword-shield': { seen: [810] } },
    favorites: [25],
    prefs: { status: 'caught', types: ['fire'] },
  });
  const code = await encodeSave(save);
  assert.match(code, /^[A-Za-z0-9_-]+$/, 'base64url: safe in a URL fragment');
  assert.deepEqual(await decodeSave(code), { ...save, prefs: {} });
  assert.deepEqual(await decodeSave(await encodeSave(emptySave())), emptySave());
});

test('a big save still makes a short link', async () => {
  const all = range(1, 1025);
  const save = normalize({ national: { caught: all, shiny: range(1, 151) }, games: { 'red-blue': { caught: range(1, 151) }, 'x-y': { seen: range(1, 457) } } });
  const code = await encodeSave(save);
  assert.ok(code.length < 4000, `${code.length} characters`);
  assert.deepEqual(await decodeSave(code), save);
});

test('a damaged code is refused', async () => {
  const code = await encodeSave(normalize({ national: { caught: range(1, 300) } }));
  await assert.rejects(decodeSave(code.slice(0, code.length / 2)), /damaged/);
  await assert.rejects(decodeSave('not*base64'), /damaged/);
  await assert.rejects(decodeSave(''), /./);
});

test('linkCode reads #p= from a fragment', () => {
  assert.equal(linkCode('#p=abc_-1'), 'abc_-1');
  assert.equal(linkCode('#x=1&p=abc'), 'abc');
  assert.equal(linkCode(''), null);
  assert.equal(linkCode('#p='), null);
  assert.equal(linkCode('#top'), null);
});
