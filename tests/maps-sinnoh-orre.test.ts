// Run with `npm test`. The Sinnoh (Diamond / Pearl, Platinum) and Orre (Colosseum, XD) maps against the real data/ files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../src/lib/games.ts';
import { mapFor, rowStage, landIn, MAPS } from '../src/lib/maps/index.ts';
import { mapView } from '../src/lib/mapdata.ts';

const game = (slug: string) => GAMES.find((g) => g.slug === slug)!;
const view = (g: string) => mapView(game(g))!;
const place = (g: string, id: string) => view(g).places.find((p) => p.place.id === id);

test('Sinnoh and Orre serve their games', () => {
  assert.equal(mapFor('diamond-pearl')?.slug, 'sinnoh');
  assert.equal(mapFor('platinum')?.slug, 'sinnoh');
  assert.equal(mapFor('brilliant-diamond-shining-pearl')?.slug, 'sinnoh');
  assert.equal(mapFor('colosseum')?.slug, 'orre');
  assert.equal(mapFor('xd')?.slug, 'orre');
});

test('a Sinnoh route lists its Pokémon, with version-only rows and Poké Radar as a condition', () => {
  const rows = place('diamond-pearl', 'route-214')!.rows;
  assert.ok(rows.some((r) => r.name === 'Geodude' && r.stage === 'story'));
  const mightyena = rows.find((r) => r.name === 'Mightyena');
  const houndoom = rows.find((r) => r.name === 'Houndoom');
  assert.equal(mightyena?.only, 'Diamond');
  assert.equal(houndoom?.only, 'Pearl');
  // The Poké Radar is a condition on the row, not a stage.
  assert.equal(mightyena?.stage, 'story');
  assert.match(mightyena!.conditions, /Radar on/);
  // Areas split in two read as sides of the route.
  const r205 = new Set(place('diamond-pearl', 'route-205')!.rows.map((r) => r.sub));
  assert.deepEqual([...r205].sort(), ['East (Eterna side)', 'South (Floaroma side)']);
});

test('the Battle Zone and other post-game Sinnoh places come after the Hall of Fame', () => {
  for (const g of ['diamond-pearl', 'platinum']) {
    for (const id of ['resort-area', 'route-225', 'route-230', 'stark-mountain', 'snowpoint-temple', 'route-224']) {
      assert.deepEqual(place(g, id)!.stages, ['post'], `${g} ${id}`);
    }
    assert.deepEqual(place(g, 'flower-paradise')!.stages, ['event']);
    assert.deepEqual(place(g, 'newmoon-island')!.stages, ['event']);
    assert.deepEqual(place(g, 'hall-of-origin')!.stages, ['event']);
  }
  // Turnback Cave: National Pokédex in Diamond / Pearl, story in Platinum.
  assert.deepEqual(place('diamond-pearl', 'turnback-cave')!.stages, ['post']);
  assert.deepEqual(place('platinum', 'turnback-cave')!.stages, ['story']);
  // Spear Pillar: Dialga / Palkia in the story (Diamond / Pearl), after the Hall of Fame (Platinum).
  assert.deepEqual(place('diamond-pearl', 'spear-pillar')!.stages, ['story']);
  assert.deepEqual(place('platinum', 'spear-pillar')!.stages, ['post']);
  // Rows that need the National Pokédex are post-game: the Trophy Garden's daily Pokémon, Bebe's Eevee.
  const garden = place('diamond-pearl', 'trophy-garden')!.rows;
  assert.ok(garden.some((r) => r.name === 'Kricketune' && r.stage === 'story'));
  assert.ok(garden.some((r) => r.name === 'Chansey' && r.stage === 'post'));
  assert.ok(place('diamond-pearl', 'hearthome')!.rows.some((r) => r.name === 'Eevee' && r.stage === 'post'));
  assert.ok(place('platinum', 'hearthome')!.rows.some((r) => r.name === 'Eevee' && r.stage === 'story'));
  // Roaming: Mesprit in the story, Cresselia (and Platinum's birds) after.
  const roam = place('platinum', 'roaming')!.rows;
  assert.ok(roam.every((r) => (r.name === 'Mesprit') === (r.stage === 'story')), roam.map((r) => `${r.name} ${r.stage}`).join());
});

test('the National Pokédex condition is post-game generically, unless the row says before', () => {
  const map = mapFor('platinum')!;
  const p = map.places.find((x) => x.id === 'route-201')!;
  const row = (conditions: string[]) => ({ area: 'Sinnoh Route 201 Area', method: 'Walk', species: 'starly', conditions });
  assert.equal(rowStage(map, p, 'platinum', row(['Story Progress National Dex'])), 'post');
  assert.equal(rowStage(map, p, 'platinum', row(['Story Progress Before National Dex'])), 'story');
  assert.equal(rowStage(map, p, 'platinum', row(['Radar on'])), 'story');
});

test('Platinum-only places are absent in Diamond / Pearl', () => {
  assert.ok(place('platinum', 'distortion-world')!.rows.some((r) => r.name === 'Giratina'));
  assert.equal(place('diamond-pearl', 'distortion-world'), undefined);
  // Veilstone's Porygon is Platinum's; in Diamond / Pearl the city has nothing.
  assert.ok(place('platinum', 'veilstone')!.rows.some((r) => r.name === 'Porygon'));
  assert.equal(place('diamond-pearl', 'veilstone')!.rows.length, 0);
});

test('Orre places in one game only, and land only XD has', () => {
  assert.ok(place('xd', 'citadark-isle')!.rows.some((r) => r.name === 'Lugia'));
  assert.equal(place('colosseum', 'citadark-isle'), undefined);
  assert.ok(place('colosseum', 'the-under')!.rows.some((r) => r.name === 'Suicune'));
  assert.equal(place('xd', 'the-under'), undefined);
  assert.ok(place('xd', 'rock-poke-spot')!.rows.some((r) => r.name === 'Trapinch' && r.method === 'Poké Spot'));
  // Realgam Tower is in both, and its Colosseum area name is the same in each game.
  assert.ok(place('colosseum', 'realgam-tower')!.rows.some((r) => r.name === 'Metagross'));
  assert.ok(place('xd', 'realgam-tower')!.rows.some((r) => r.name === 'Nosepass'));
  const orre = MAPS.find((m) => m.slug === 'orre')!;
  assert.equal(landIn(orre, 'xd').length, landIn(orre, 'colosseum').length + 1);
});

test('Orre: Shadow Pokémon are snagged; Japan-only e-Reader ones are events; post-game rewards', () => {
  assert.ok(place('colosseum', 'phenac')!.rows.every((r) => r.method === 'Snag' && r.stage === 'story'));
  const card = place('colosseum', 'card-e-room')!;
  assert.deepEqual(card.stages, ['event']);
  assert.deepEqual(card.rows.map((r) => r.name).sort(), ['Mareep', 'Scizor', 'Togepi']);
  assert.ok(card.rows.every((r) => /Japan only/.test(r.conditions)));
  // Nothing Japan-only anywhere else.
  for (const g of ['colosseum', 'xd']) {
    for (const p of view(g).places) if (p.place.id !== 'card-e-room') assert.ok(p.rows.every((r) => !/Japan only/.test(r.conditions)), p.place.id);
  }
  const battle = place('colosseum', 'mt-battle')!.rows;
  assert.equal(battle.find((r) => r.name === 'Ho-Oh')?.stage, 'post');
  assert.equal(battle.find((r) => r.name === 'Entei')?.stage, 'story');
  assert.equal(place('xd', 'gateon-port')!.rows.find((r) => r.name === 'Dragonite')?.stage, 'post');
  assert.deepEqual(place('xd', 'outskirt-stand')!.stages, ['post']);
  assert.deepEqual(place('colosseum', 'outskirt-stand')!.stages, ['story']);
});

test("Orre's roads draw no tag and hold no Pokémon", () => {
  const roads = MAPS.find((m) => m.slug === 'orre')!.places.filter((p) => p.kind === 'route');
  assert.ok(roads.length > 5);
  assert.ok(roads.every((p) => p.kind === 'route' && p.label === '' && p.areas.length === 0));
});
