// Run with `npm test`. The game catalogue (src/lib/games.ts) against the real data/ files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAMES, DEX_TITLE, gameSections, encounterSections, regionalNumber, JAPAN_ONLY, SPRITE_SET, spriteIn } from '../src/lib/games.ts';

const read = (f: string) => JSON.parse(fs.readFileSync(new URL(`../data/${f}`, import.meta.url), 'utf-8'));
const species: { id: number; slug: string; dexNumbers: Record<string, number> }[] = read('species.json');
const dexes = new Set(read('pokedexes.json').map((d: { slug: string }) => d.slug));

test('every game has a unique slug, a known dex and a title for it', () => {
  assert.equal(new Set(GAMES.map((g) => g.slug)).size, GAMES.length);
  for (const g of GAMES) {
    assert.ok(g.dexes.length > 0 || g.encounters, g.slug);
    for (const d of g.dexes) {
      assert.ok(dexes.has(d), `${g.slug}: unknown dex ${d}`);
      assert.ok(DEX_TITLE[d], `${g.slug}: no title for ${d}`);
    }
  }
});

test('every cover is a real form with official artwork', () => {
  for (const g of GAMES) {
    assert.ok(g.covers.length === 1 || g.covers.length === 2, g.slug);
    for (const c of g.covers) {
      const file = new URL(`../data/pokemon/${c.form}.json`, import.meta.url);
      assert.ok(fs.existsSync(file), `${g.slug}: no form ${c.form}`);
      assert.ok(JSON.parse(fs.readFileSync(file, 'utf-8')).art, `${g.slug}: ${c.form} has no art`);
      assert.match(c.color, /^#[0-9a-f]{6}$/i);
    }
  }
});

test('gameSections lists each dex in regional order and counts species once', () => {
  const rb = gameSections(GAMES.find((g) => g.slug === 'red-blue')!, species);
  assert.equal(rb.ids.length, 151);
  assert.deepEqual(rb.sections[0].entries.slice(0, 3).map((e) => e.species.slug), ['bulbasaur', 'ivysaur', 'venusaur']);

  const xy = gameSections(GAMES.find((g) => g.slug === 'x-y')!, species);
  assert.deepEqual(xy.sections.map((s) => s.title), ['Central Kalos', 'Coastal Kalos', 'Mountain Kalos']);
  assert.equal(xy.sections[0].entries[0].number, 1);

  // Paldea and Kitakami share species; the total counts each once.
  const sv = gameSections(GAMES.find((g) => g.slug === 'scarlet-violet')!, species);
  const listed = sv.sections.reduce((n, s) => n + s.entries.length, 0);
  assert.ok(sv.ids.length < listed);
  for (const s of sv.sections) {
    const nums = s.entries.map((e) => e.number);
    assert.deepEqual(nums, [...nums].sort((a, b) => a - b), s.dex);
  }
});

test('regionalNumber pads to three digits', () => {
  assert.equal(regionalNumber(6), '#006');
  assert.equal(regionalNumber(400), '#400');
});

test('single-player games only: no Champions; Colosseum and XD are in', () => {
  const slugs = GAMES.map((g) => g.slug);
  assert.ok(!slugs.includes('champions'));
  assert.ok(slugs.includes('colosseum') && slugs.includes('xd'));
});

// Encounter methods per species for one version, read straight from data/pokemon/
// (Japan-only e-Reader encounters left out, as data.ts does).
function methodsIn(version: string) {
  const m = new Map<string, Set<string>>();
  const dir = new URL('../data/pokemon/', import.meta.url);
  for (const f of fs.readdirSync(dir)) {
    const p = JSON.parse(fs.readFileSync(new URL(f, dir), 'utf-8'));
    for (const e of p.encounters[version] ?? []) {
      if (e.conditions.includes(JAPAN_ONLY)) continue;
      if (!m.has(p.species)) m.set(p.species, new Set());
      m.get(p.species)!.add(e.method);
    }
  }
  return m;
}

test('Colosseum and XD list Shadow Pokémon, then everything else, in national order', () => {
  const col = encounterSections(species, methodsIn('colosseum'));
  assert.deepEqual(col.sections.map((s) => s.title), ['Shadow Pokémon', 'Gifts']);
  // 48 Shadow Pokémon outside Japan: the e-Reader Togepi, Mareep and Scizor are left out.
  assert.equal(col.sections[0].entries.length, 48);
  assert.ok(!col.sections[0].entries.some((e) => ['togepi', 'mareep', 'scizor'].includes(e.species.slug)));
  const gifts = col.sections[1].entries.map((e) => e.species.slug);
  assert.ok(gifts.includes('espeon') && gifts.includes('umbreon'), gifts.join());

  const xd = encounterSections(species, methodsIn('xd'));
  assert.deepEqual(xd.sections.map((s) => s.title), ['Shadow Pokémon', 'Gifts, trades and Poké Spots']);
  assert.ok(xd.sections[1].entries.some((e) => e.species.slug === 'eevee'));
  assert.ok(xd.sections[0].entries.some((e) => e.species.slug === 'lugia'));
  // 83, with Togepi (a Shadow Pokémon Hordel gives you, not snagged).
  assert.equal(xd.sections[0].entries.length, 83);
  assert.ok(xd.sections[0].entries.some((e) => e.species.slug === 'togepi'));
  for (const s of [...col.sections, ...xd.sections]) {
    const nums = s.entries.map((e) => e.number);
    assert.deepEqual(nums, [...nums].sort((a, b) => a - b), s.title);
  }
});

test('spriteIn finds a set and says whether it is pixel art', () => {
  const sprites = {
    '1': { 'red-blue': { normal: 'rb.png', shiny: null } },
    '6': { 'x-y': { normal: 'xy.png', shiny: 'xy-s.png' } },
  };
  assert.deepEqual(spriteIn(sprites, 'red-blue'), { src: 'rb.png', pixel: true });
  assert.deepEqual(spriteIn(sprites, 'x-y'), { src: 'xy.png', pixel: false });
  assert.equal(spriteIn(sprites, 'emerald'), null);
  for (const g of GAMES) if (SPRITE_SET[g.slug]) assert.ok(typeof SPRITE_SET[g.slug] === 'string', g.slug);
});
