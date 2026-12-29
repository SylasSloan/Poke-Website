// Kanto for Red / Blue, Yellow, FireRed / LeafGreen and Let's Go: an
// original schematic, laid out like the region (west: Pallet, Viridian and
// Pewter with Indigo Plateau beyond; north: Mt. Moon to Cerulean; centre:
// Celadon, Saffron and Lavender; south: Vermilion and Fuchsia; the sea
// routes to Cinnabar). FireRed / LeafGreen's Sevii Islands sit east of the
// mainland, in their own part of the box that the other games don't show.
// Coordinates are in a 1490 × 800 box; Kanto alone is the left 1080.
//
// Post-game and event places follow Bulbapedia and Serebii.
import type { RegionMap } from './types.ts';

const RB = 'red-blue';
const Y = 'yellow';
const FRLG = 'firered-leafgreen';
const LG = 'lets-go';
const ALL = [RB, Y, FRLG, LG];
const SEVII = [FRLG];
const r = (n: number) => `Kanto Route ${n} Area`;

// Let's Go: once you've caught Articuno, Zapdos or Moltres and become
// Champion, they can fly over these routes as rare spawns.
const LG_SKY = [1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 22, 23, 24, 25]
  .flatMap((n) => n === 2 ? ['Kanto Route 2 North Towards Pewter City', 'Kanto Route 2 South Towards Viridian City'] : [r(n)])
  .concat(['Kanto Sea Route 19 Area', 'Kanto Sea Route 21 Area']);

const floors = (name: string, list: string[]) => list.map((f) => `${name} ${f}`);
/** An island: a box with its corners cut. */
export const isle = (x0: number, y0: number, x1: number, y1: number, c = 16): [number, number][] =>
  [[x0 + c, y0], [x1 - c, y0], [x1, y0 + c], [x1, y1 - c], [x1 - c, y1], [x0 + c, y1], [x0, y1 - c], [x0, y0 + c]];

export const KANTO: RegionMap = {
  slug: 'kanto',
  name: 'Kanto',
  games: ALL,
  width: 1490,
  height: 800,
  view: [0, 40, 1490, 760],
  views: { [RB]: [0, 40, 1080, 760], [Y]: [0, 40, 1080, 760], [LG]: [0, 40, 1080, 760] },
  land: [
    // Mainland: the west coast by Indigo Plateau to Lavender's coast, south to Fuchsia and Pallet.
    [[40, 60], [1060, 60], [1060, 690], [640, 690], [560, 676], [340, 676], [322, 612], [200, 612], [40, 600]],
    // Cinnabar Island and the Seafoam Islands.
    isle(188, 712, 332, 778),
    isle(420, 752, 470, 786, 8),
    // Sevii Islands (FireRed / LeafGreen): Four, One, Two, Three, Five, Six and Seven Island.
    isle(1110, 64, 1300, 172),
    isle(1330, 64, 1480, 296),
    isle(1110, 206, 1300, 300),
    isle(1330, 330, 1480, 470),
    isle(1110, 336, 1300, 530),
    isle(1330, 504, 1480, 730),
    isle(1110, 566, 1300, 738),
  ],
  places: [
    // ---- Towns and cities
    { kind: 'town', id: 'pallet', name: 'Pallet Town', x: 260, y: 580, areas: ['Pallet Town Area'] },
    { kind: 'town', id: 'viridian', name: 'Viridian City', x: 260, y: 420, areas: ['Viridian City Area'] },
    { kind: 'town', id: 'pewter', name: 'Pewter City', x: 260, y: 200, areas: [] },
    { kind: 'town', id: 'cerulean', name: 'Cerulean City', x: 680, y: 200, areas: ['Cerulean City Area'] },
    { kind: 'town', id: 'saffron', name: 'Saffron City', x: 680, y: 350,
      areas: ['Saffron City Area', 'Saffron City Fighting Dojo', 'Saffron City Silph Co. 7F', 'Saffron City Silph Co.'],
      subNames: { 'Saffron City Silph Co. 7F': 'Silph Co. 7F' } },
    { kind: 'town', id: 'celadon', name: 'Celadon City', x: 480, y: 350, areas: ['Celadon City Area', 'Celadon City Celadon Mansion', 'Celadon City Prize Corner'] },
    { kind: 'town', id: 'vermilion', name: 'Vermilion City', x: 680, y: 500, areas: ['Vermilion City Area'] },
    { kind: 'town', id: 'lavender', name: 'Lavender Town', x: 900, y: 350, areas: ['Lavender Town Area'] },
    { kind: 'town', id: 'fuchsia', name: 'Fuchsia City', x: 600, y: 640, areas: ['Fuchsia City Area'] },
    { kind: 'town', id: 'cinnabar', name: 'Cinnabar Island', x: 260, y: 740, w: 136, areas: ['Cinnabar Island Area', 'Cinnabar Island Cinnabar Lab'] },
    { kind: 'town', id: 'indigo', name: 'Indigo Plateau', x: 110, y: 110, w: 120, areas: ['Indigo Plateau Area'] },

    // ---- Land routes
    { kind: 'route', id: 'route-1', name: 'Route 1', points: [[260, 565], [260, 435]], areas: [r(1)] },
    { kind: 'route', id: 'route-2', name: 'Route 2', points: [[260, 405], [260, 215]],
      areas: ['Kanto Route 2 South Towards Viridian City', 'Kanto Route 2 North Towards Pewter City'],
      subNames: { 'Kanto Route 2 South Towards Viridian City': 'South', 'Kanto Route 2 North Towards Pewter City': 'North' } },
    { kind: 'route', id: 'route-3', name: 'Route 3', points: [[312, 200], [445, 200]], areas: [r(3), 'Kanto Route 3 Pokémon Center'] },
    { kind: 'route', id: 'route-4', name: 'Route 4', points: [[475, 200], [628, 200]], areas: [r(4), 'Kanto Route 4 Pokémon Center'] },
    { kind: 'route', id: 'route-5', name: 'Route 5', points: [[680, 215], [680, 335]], areas: [r(5)] },
    { kind: 'route', id: 'route-6', name: 'Route 6', points: [[680, 365], [680, 485]], areas: [r(6)] },
    { kind: 'route', id: 'route-7', name: 'Route 7', points: [[532, 350], [628, 350]], areas: [r(7)] },
    { kind: 'route', id: 'route-8', name: 'Route 8', points: [[732, 350], [848, 350]], areas: [r(8)] },
    { kind: 'route', id: 'route-9', name: 'Route 9', points: [[732, 200], [900, 200]], areas: [r(9)] },
    { kind: 'route', id: 'route-10', name: 'Route 10', points: [[900, 200], [900, 335]], areas: [r(10)] },
    { kind: 'route', id: 'route-11', name: 'Route 11', points: [[732, 500], [900, 500]], areas: [r(11)] },
    { kind: 'route', id: 'route-12', name: 'Route 12', points: [[900, 365], [900, 590]], areas: [r(12)] },
    { kind: 'route', id: 'route-13', name: 'Route 13', points: [[900, 590], [790, 590]], areas: [r(13)] },
    { kind: 'route', id: 'route-14', name: 'Route 14', points: [[790, 590], [750, 640]], areas: [r(14)] },
    { kind: 'route', id: 'route-15', name: 'Route 15', points: [[750, 640], [652, 640]], areas: [r(15)] },
    { kind: 'route', id: 'route-16', name: 'Route 16', points: [[428, 350], [360, 350]], areas: [r(16)] },
    { kind: 'route', id: 'route-17', name: 'Route 17', points: [[360, 350], [360, 640]], areas: [r(17)] },
    { kind: 'route', id: 'route-18', name: 'Route 18', points: [[360, 640], [548, 640]], areas: [r(18)] },
    { kind: 'route', id: 'route-22', name: 'Route 22', points: [[208, 420], [110, 420]], areas: [r(22)] },
    { kind: 'route', id: 'route-23', name: 'Route 23', points: [[110, 420], [110, 200]], areas: [r(23)] },
    { kind: 'route', id: 'route-24', name: 'Route 24', points: [[680, 185], [680, 90]], areas: [r(24)] },
    { kind: 'route', id: 'route-25', name: 'Route 25', points: [[680, 90], [850, 90]], areas: [r(25)] },

    // ---- Sea routes
    { kind: 'route', id: 'route-19', name: 'Route 19', sea: true, points: [[600, 655], [600, 740]], areas: ['Kanto Sea Route 19 Area'] },
    { kind: 'route', id: 'route-20', name: 'Route 20', sea: true, points: [[600, 740], [328, 740]], areas: ['Kanto Sea Route 20 Area'] },
    { kind: 'route', id: 'route-21', name: 'Route 21', sea: true, points: [[260, 595], [260, 725]], areas: ['Kanto Sea Route 21 Area'] },

    // ---- Caves, buildings and landmarks
    { kind: 'spot', id: 'viridian-forest', name: 'Viridian Forest', x: 290, y: 300, side: 'right', areas: ['Viridian Forest Area'] },
    { kind: 'spot', id: 'mt-moon', name: 'Mt. Moon', x: 460, y: 200, side: 'above', areas: floors('Mt. Moon', ['1F', 'B1F', 'B2F']) },
    { kind: 'spot', id: 'cerulean-cave', name: 'Cerulean Cave', x: 610, y: 140, side: 'left', post: ALL,
      areas: floors('Cerulean Cave', ['1F', '2F', 'B1F']),
      note: 'Mewtwo. Opens after the Hall of Fame (in FireRed / LeafGreen, once you also have the National Pokédex).' },
    { kind: 'spot', id: 'rock-tunnel', name: 'Rock Tunnel', x: 928, y: 292, side: 'right', areas: floors('Rock Tunnel', ['1F', 'B1F', 'B2F']) },
    { kind: 'spot', id: 'power-plant', name: 'Power Plant', x: 940, y: 225, side: 'right', areas: ['Kanto Power Plant Area'] },
    { kind: 'spot', id: 'pokemon-tower', name: 'Pokémon Tower', x: 925, y: 395, side: 'right', areas: floors('Pokémon Tower', ['3F', '4F', '5F', '6F', '7F']) },
    { kind: 'spot', id: 'underground-path', name: 'Underground Path', x: 712, y: 275, side: 'right', areas: ['Kanto Underground Path Area'] },
    { kind: 'spot', id: 'digletts-cave', name: 'Diglett’s Cave', x: 760, y: 530, side: 'below', areas: ["Diglett's Cave Area"] },
    { kind: 'spot', id: 'ss-anne', name: 'S.S. Anne', x: 640, y: 548, side: 'left', areas: ['Vermilion City S.S. Anne Dock', 'S.S. Anne Area'],
      subNames: { 'Vermilion City S.S. Anne Dock': 'Dock', 'S.S. Anne Area': 'Dock' } },
    { kind: 'spot', id: 'safari-zone', name: 'Safari Zone', x: 600, y: 592, side: 'right',
      areas: ['Kanto Safari Zone Middle', 'Kanto Safari Zone Area 1 East', 'Kanto Safari Zone Area 2 North', 'Kanto Safari Zone Area 3 West'],
      subNames: {
        'Kanto Safari Zone Middle': 'Centre', 'Kanto Safari Zone Area 1 East': 'East',
        'Kanto Safari Zone Area 2 North': 'North', 'Kanto Safari Zone Area 3 West': 'West',
      } },
    { kind: 'spot', id: 'seafoam-islands', name: 'Seafoam Islands', x: 445, y: 768, side: 'right', areas: floors('Seafoam Islands', ['1F', 'B1F', 'B2F', 'B3F', 'B4F']) },
    { kind: 'spot', id: 'pokemon-mansion', name: 'Pokémon Mansion', x: 215, y: 700, side: 'left', areas: floors('Pokémon Mansion', ['1F', '2F', '3F', 'B1F']) },
    { kind: 'spot', id: 'victory-road', name: 'Victory Road', x: 110, y: 186, side: 'above',
      areas: [...floors('Kanto Victory Road 2', ['1F', '2F', '3F']), ...floors('Kanto Victory Road 1', ['1F', '2F', '3F'])],
      subNames: Object.fromEntries(['1', '2'].flatMap((n) => ['1F', '2F', '3F'].map((f) => [`Kanto Victory Road ${n} ${f}`, f]))) },

    // ---- Sevii Islands (FireRed / LeafGreen)
    { kind: 'town', id: 'one-island', name: 'One Island', x: 1405, y: 215, w: 92, games: SEVII, areas: ['One Island Area'],
      note: 'Bill takes you to the Sevii Islands after you beat Blaine. One to Three Island are part of the story.' },
    { kind: 'spot', id: 'mt-ember', name: 'Mt. Ember', x: 1350, y: 86, side: 'right', games: SEVII,
      areas: ['Mt. Ember Area', 'Mt. Ember Cave', 'Mt. Ember Inside', 'Mt. Ember Summit'],
      subNames: { 'Mt. Ember Area': 'Outside', 'Mt. Ember Cave': 'Cave', 'Mt. Ember Inside': 'Inside', 'Mt. Ember Summit': 'Summit' } },
    { kind: 'spot', id: 'ruby-path', name: 'Ruby Path', x: 1350, y: 118, side: 'right', games: SEVII, post: SEVII,
      areas: ['Mt. Ember 1F Cave Behind Team Rocket', 'Mt. Ember B1F', 'Mt. Ember B2F', 'Mt. Ember B3F'],
      subNames: { 'Mt. Ember 1F Cave Behind Team Rocket': '1F', 'Mt. Ember B1F': 'B1F', 'Mt. Ember B2F': 'B2F', 'Mt. Ember B3F': 'B3F' },
      note: 'Inside Mt. Ember, past the Team Rocket grunts, on the hunt for the Ruby after the Hall of Fame.' },
    { kind: 'spot', id: 'kindle-road', name: 'Kindle Road', x: 1350, y: 150, side: 'right', games: SEVII, areas: ['Kindle Road Area'] },
    { kind: 'spot', id: 'treasure-beach', name: 'Treasure Beach', x: 1350, y: 262, side: 'right', games: SEVII, areas: ['Treasure Beach Area'] },
    { kind: 'town', id: 'two-island', name: 'Two Island', x: 1205, y: 232, w: 92, games: SEVII, areas: [] },
    { kind: 'spot', id: 'cape-brink', name: 'Cape Brink', x: 1135, y: 272, side: 'right', games: SEVII, areas: ['Cape Brink Area'] },
    { kind: 'town', id: 'three-island', name: 'Three Island', x: 1405, y: 352, w: 100, games: SEVII, areas: [] },
    { kind: 'spot', id: 'three-isle-port', name: 'Three Isle Port', x: 1350, y: 390, side: 'right', games: SEVII, areas: ['Three Isle Port Area'] },
    { kind: 'spot', id: 'bond-bridge', name: 'Bond Bridge', x: 1350, y: 418, side: 'right', games: SEVII, areas: ['Bond Bridge Area'] },
    { kind: 'spot', id: 'berry-forest', name: 'Berry Forest', x: 1350, y: 446, side: 'right', games: SEVII, areas: ['Berry Forest Area'] },
    { kind: 'town', id: 'four-island', name: 'Four Island', x: 1205, y: 145, w: 96, games: SEVII, post: SEVII, areas: ['Four Island Area'],
      note: 'Four to Seven Island open after the Hall of Fame, once you have the National Pokédex (the Rainbow Pass).' },
    { kind: 'spot', id: 'icefall-cave', name: 'Icefall Cave', x: 1135, y: 92, side: 'right', games: SEVII, post: SEVII,
      areas: ['Icefall Cave Entrance', 'Icefall Cave 1F', 'Icefall Cave B1F', 'Icefall Cave Waterfall'] },
    { kind: 'town', id: 'five-island', name: 'Five Island', x: 1205, y: 360, w: 96, games: SEVII, post: SEVII, areas: ['Five Island Area'] },
    { kind: 'spot', id: 'five-isle-meadow', name: 'Five Isle Meadow', x: 1130, y: 396, side: 'right', games: SEVII, post: SEVII, areas: ['Five Isle Meadow Area'] },
    { kind: 'spot', id: 'memorial-pillar', name: 'Memorial Pillar', x: 1130, y: 424, side: 'right', games: SEVII, post: SEVII, areas: ['Memorial Pillar Area'] },
    { kind: 'spot', id: 'water-labyrinth', name: 'Water Labyrinth', x: 1130, y: 452, side: 'right', games: SEVII, post: SEVII, areas: ['Water Labyrinth Area'] },
    { kind: 'spot', id: 'resort-gorgeous', name: 'Resort Gorgeous', x: 1130, y: 480, side: 'right', games: SEVII, post: SEVII, areas: ['Resort Gorgeous Area'] },
    { kind: 'spot', id: 'lost-cave', name: 'Lost Cave', x: 1130, y: 508, side: 'right', games: SEVII, post: SEVII,
      areas: ['Lost Cave Item Rooms', ...Array.from({ length: 10 }, (_, i) => `Lost Cave Room ${i + 1}`)] },
    { kind: 'town', id: 'six-island', name: 'Six Island', x: 1405, y: 526, w: 92, games: SEVII, post: SEVII, areas: [] },
    { kind: 'spot', id: 'water-path', name: 'Water Path', x: 1350, y: 562, side: 'right', games: SEVII, post: SEVII, areas: ['Water Path Area'] },
    { kind: 'spot', id: 'ruin-valley', name: 'Ruin Valley', x: 1350, y: 590, side: 'right', games: SEVII, post: SEVII, areas: ['Ruin Valley Area'] },
    { kind: 'spot', id: 'green-path', name: 'Green Path', x: 1350, y: 618, side: 'right', games: SEVII, post: SEVII, areas: ['Green Path Area'] },
    { kind: 'spot', id: 'outcast-island', name: 'Outcast Island', x: 1350, y: 646, side: 'right', games: SEVII, post: SEVII, areas: ['Outcast Island Area'] },
    { kind: 'spot', id: 'pattern-bush', name: 'Pattern Bush', x: 1350, y: 674, side: 'right', games: SEVII, post: SEVII, areas: ['Pattern Bush Area'] },
    { kind: 'spot', id: 'altering-cave', name: 'Altering Cave', x: 1350, y: 702, side: 'right', games: SEVII, post: SEVII,
      areas: 'ABCDEFGHI'.split('').map((c) => `Kanto Altering Cave ${c}`),
      subNames: Object.fromEntries('ABCDEFGHI'.split('').map((c, i) => [`Kanto Altering Cave ${c}`, i ? `Mystery Gift ${c}` : 'Normal'])),
      note: 'Zubat normally; the other Pokémon came only after a Mystery Gift event changed the cave.' },
    { kind: 'town', id: 'seven-island', name: 'Seven Island', x: 1205, y: 590, w: 100, games: SEVII, post: SEVII, areas: [] },
    { kind: 'spot', id: 'trainer-tower', name: 'Trainer Tower', x: 1130, y: 628, side: 'right', games: SEVII, post: SEVII, areas: ['Trainer Tower Area'] },
    { kind: 'spot', id: 'canyon-entrance', name: 'Canyon Entrance', x: 1130, y: 656, side: 'right', games: SEVII, post: SEVII, areas: ['Canyon Entrance Area'] },
    { kind: 'spot', id: 'sevault-canyon', name: 'Sevault Canyon', x: 1130, y: 684, side: 'right', games: SEVII, post: SEVII, areas: ['Sevault Canyon Area'] },
    { kind: 'spot', id: 'tanoby-ruins', name: 'Tanoby Ruins', x: 1130, y: 712, side: 'right', games: SEVII, post: SEVII,
      areas: ['Tanoby Ruins Area', ...['Monean', 'Liptoo', 'Weepth', 'Dilford', 'Scufib', 'Rixy', 'Viapos'].map((c) => `${c} Chamber Area`)],
      subNames: Object.fromEntries(['Monean', 'Liptoo', 'Weepth', 'Dilford', 'Scufib', 'Rixy', 'Viapos'].map((c) => [`${c} Chamber Area`, `${c} Chamber`])) },

    // ---- Not on the map
    { kind: 'elsewhere', id: 'roaming', name: 'Roaming Kanto', games: SEVII, post: SEVII, areas: ['Roaming Kanto Area'],
      note: 'Raikou, Entei or Suicune (whichever your starter beats) roams Kanto once you have the National Pokédex.' },
    { kind: 'elsewhere', id: 'navel-rock', name: 'Navel Rock', games: SEVII, event: SEVII, areas: ['Navel Rock Area'], note: 'Ho-Oh and Lugia. Reached with the Mystic Ticket, an event item.' },
    { kind: 'elsewhere', id: 'birth-island', name: 'Birth Island', games: SEVII, event: SEVII, areas: ['Birth Island Area'], note: 'Deoxys. Reached with the Aurora Ticket, an event item.' },
    { kind: 'elsewhere', id: 'pokemon-center', name: 'Pokémon Center (other games)', games: SEVII, event: SEVII, areas: ['Kanto Pokémon Center Area'],
      note: 'Received from another game (the Japanese Colosseum bonus disc), not found in Kanto.' },
  ],
  laterRows: [
    ...'BCDEFGHI'.split('').map((c) => ({ game: FRLG, area: `Kanto Altering Cave ${c}`, stage: 'event' as const })),
    ...LG_SKY.map((area) => ({ game: LG, area, method: 'Overworld Flying Special', species: ['articuno', 'zapdos', 'moltres'], stage: 'post' as const })),
  ],
  sources: 'Places after the Hall of Fame and event places: Bulbapedia and Serebii.',
};
