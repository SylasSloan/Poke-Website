// Unova for Black / White and Black 2 / White 2: an original schematic, laid
// out like the region (south-east: Nuvema up to Striaton and Nacrene; south:
// Castelia and, in Black 2 / White 2, Aspertia, Floccesy and Virbank in the
// south-west; centre: Nimbasa; west: Driftveil up to Mistralton; north:
// Icirrus, Opelucid and the Pokémon League; east: Lacunosa down to Undella,
// with Black 2 / White 2's Humilau and Lentimas). Coordinates are in a
// 1200 × 800 box. Places only in one game pair carry `games`.
//
// Post-game and event places follow Bulbapedia and Serebii; the encounter
// levels of the data back them up (Black 2 / White 2's west is level 40–65).
import type { Place, RegionMap } from './types.ts';

const BW = 'black-white';
const B2 = 'black-2-white-2';
const BOTH = [BW, B2];
const r = (n: number) => `Unova Route ${n} Area`;

/** Readable labels for Hidden Grotto areas: "Unova Route 3 Hidden Grotto Pond" -> "Hidden Grotto (pond)". */
function grottos(areas: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const a of areas) {
    const m = a.match(/Hidden Grotto ?(.*?)(?: Area)?$/);
    if (m) out[a] = m[1] ? `Hidden Grotto (${m[1].toLowerCase()})` : 'Hidden Grotto';
  }
  return out;
}
/** The same label for several areas (numbered chambers of one cave). */
const all = (areas: string[], label: string) => Object.fromEntries(areas.map((a) => [a, label]));
const range = (from: number, to: number, f: (n: number) => string) => Array.from({ length: to - from + 1 }, (_, i) => f(from + i));

const REVERSAL_INSIDE = range(49, 60, (n) => `Reversal Mountain Unknown Area ${n}`);
const VR_BW = [53, 54, 55, 57, 59, 60, 61, 62, 63, 64, 65, 66].map((n) => `Unova Victory Road Unknown Area ${n}`);
const VR_B2 = range(71, 80, (n) => `Unova Victory Road 2 Unknown Area ${n}`);

const place = <T extends Place>(p: T): T =>
  ({ ...p, subNames: { ...grottos(p.areas), ...p.subNames } });

export const UNOVA: RegionMap = {
  slug: 'unova',
  name: 'Unova',
  games: BOTH,
  width: 1200,
  height: 800,
  land: [
    // Mainland: north coast to the east (Humilau), Undella Bay, the south
    // coast past Nuvema and Castelia, and the south-west (Aspertia).
    [[15, 120], [150, 108], [330, 70], [420, 25], [1190, 22], [1190, 335], [1100, 340], [1095, 470],
      [1060, 480], [1065, 625], [960, 660], [860, 700], [850, 780], [745, 780], [735, 705], [640, 690],
      [520, 690], [440, 700], [385, 700], [360, 690], [270, 700], [280, 790], [15, 790]],
    // Humilau's coast and Seaside Cave, across Route 21.
    [[1145, 345], [1190, 345], [1190, 455], [1120, 455], [1120, 400]],
    // Liberty Garden island.
    [[400, 718], [470, 716], [470, 748], [402, 750]],
    // Route 18's island and the P2 Laboratory.
    [[545, 748], [640, 745], [645, 790], [550, 792]],
    // The Nature Preserve.
    [[30, 40], [118, 36], [122, 82], [34, 86]],
  ],
  places: [
    // ---- Towns and cities
    { kind: 'town', id: 'aspertia', name: 'Aspertia City', x: 70, y: 760, games: [B2], areas: ['Aspertia City Area'] },
    { kind: 'town', id: 'floccesy', name: 'Floccesy Town', x: 70, y: 670, games: [B2], areas: ['Floccesy Town Area'] },
    { kind: 'town', id: 'virbank', name: 'Virbank City', x: 200, y: 760, w: 92, games: [B2], areas: ['Virbank City Area'] },
    { kind: 'town', id: 'castelia', name: 'Castelia City', x: 300, y: 650,
      areas: ['Castelia City Area', 'Castelia City Game Freak HQ 1F'], subNames: { 'Castelia City Game Freak HQ 1F': 'Game Freak building' } },
    { kind: 'town', id: 'nimbasa', name: 'Nimbasa City', x: 420, y: 430, areas: [] },
    { kind: 'town', id: 'driftveil', name: 'Driftveil City', x: 150, y: 430, areas: ['Driftveil City Area'] },
    { kind: 'town', id: 'mistralton', name: 'Mistralton City', x: 150, y: 200, areas: [] },
    { kind: 'town', id: 'icirrus', name: 'Icirrus City', x: 500, y: 140, areas: ['Icirrus City Area'], post: [B2] },
    { kind: 'town', id: 'opelucid', name: 'Opelucid City', x: 730, y: 240, areas: [] },
    { kind: 'town', id: 'pokemon-league', name: 'Pokémon League', x: 620, y: 55, w: 124, areas: [] },
    { kind: 'town', id: 'lacunosa', name: 'Lacunosa Town', x: 1030, y: 240, w: 96, areas: [], post: [BW] },
    { kind: 'town', id: 'undella', name: 'Undella Town', x: 1030, y: 450, areas: ['Undella Town Area'], post: [BW] },
    { kind: 'town', id: 'humilau', name: 'Humilau City', x: 1130, y: 300, games: [B2], areas: ['Humilau City Area'] },
    { kind: 'town', id: 'lentimas', name: 'Lentimas Town', x: 900, y: 610, games: [B2], areas: [] },
    { kind: 'town', id: 'black-city', name: 'Black City / White Forest', x: 790, y: 480, w: 222, areas: ['White Forest'], post: [BW] },
    { kind: 'town', id: 'striaton', name: 'Striaton City', x: 660, y: 590, areas: ['Striaton City Area'], post: [B2] },
    { kind: 'town', id: 'accumula', name: 'Accumula Town', x: 780, y: 650, areas: ['Accumula Town Area'], post: [B2] },
    { kind: 'town', id: 'nuvema', name: 'Nuvema Town', x: 780, y: 740, areas: ['Nuvema Town Area'], post: [B2] },
    { kind: 'town', id: 'nacrene', name: 'Nacrene City', x: 500, y: 590, post: [B2],
      areas: ['Nacrene City Nacrene Museum', 'Nacrene City West Gate'],
      subNames: { 'Nacrene City Nacrene Museum': 'Museum', 'Nacrene City West Gate': 'West gate' },
      note: 'Black 2 / White 2: Nacrene, Pinwheel Forest and the old west of Unova open after the Hall of Fame.' },

    // ---- Land routes
    { kind: 'route', id: 'route-1', name: 'Route 1', points: [[780, 725], [780, 665]], areas: [r(1)], post: [B2] },
    place({ kind: 'route', id: 'route-2', name: 'Route 2', points: [[780, 635], [780, 590], [712, 590]], post: [B2],
      areas: [r(2), 'Unova Route 2 Hidden Grotto'] }),
    place({ kind: 'route', id: 'route-3', name: 'Route 3', points: [[608, 590], [552, 590]], post: [B2],
      areas: [r(3), 'Unova Route 3 Hidden Grotto Dark Grass', 'Unova Route 3 Hidden Grotto Pond'] }),
    { kind: 'route', id: 'route-4', name: 'Route 4', points: [[330, 635], [330, 520], [420, 520], [420, 445]], areas: [r(4)] },
    place({ kind: 'route', id: 'route-5', name: 'Route 5', points: [[368, 430], [202, 430]], areas: [r(5), 'Unova Route 5 Hidden Grotto'] }),
    place({ kind: 'route', id: 'route-6', name: 'Route 6', points: [[150, 415], [150, 290]],
      areas: [r(6), 'Unova Route 6 Weather Institute', 'Unova Route 6 Hidden Grotto Mistralton Cave', 'Unova Route 6 Hidden Grotto Near Pokémon Breeder'],
      subNames: { 'Unova Route 6 Hidden Grotto Mistralton Cave': 'Hidden Grotto (by Mistralton Cave)', 'Unova Route 6 Hidden Grotto Near Pokémon Breeder': 'Hidden Grotto (by the Pokémon Breeder)' } }),
    place({ kind: 'route', id: 'route-7', name: 'Route 7', points: [[202, 200], [330, 200], [330, 140], [372, 140]], areas: [r(7), 'Unova Route 7 Hidden Grotto'] }),
    { kind: 'route', id: 'route-8', name: 'Route 8', points: [[500, 155], [500, 240], [570, 240]], areas: [r(8)], post: [B2] },
    place({ kind: 'route', id: 'route-9', name: 'Route 9', points: [[570, 240], [678, 240]], areas: [r(9), 'Unova Route 9 Hidden Grotto'] }),
    { kind: 'route', id: 'route-10', name: 'Route 10', points: [[730, 225], [730, 102]],
      areas: [r(10), 'Unova Route 10 Victory Road Gate'], subNames: { 'Unova Route 10 Victory Road Gate': 'Badge Check gates' } },
    { kind: 'route', id: 'route-11', name: 'Route 11', points: [[782, 240], [860, 240]], areas: [r(11)], post: [BW] },
    { kind: 'route', id: 'route-12', name: 'Route 12', points: [[900, 240], [982, 240]], areas: [r(12)], post: [BW] },
    place({ kind: 'route', id: 'route-13', name: 'Route 13', points: [[1030, 255], [1030, 435]], post: [BW],
      areas: [r(13), 'Unova Route 13 Hidden Grotto Giant Chasm', 'Unova Route 13 Hidden Grotto Stairs'],
      subNames: { 'Unova Route 13 Hidden Grotto Giant Chasm': 'Hidden Grotto (by Giant Chasm)', 'Unova Route 13 Hidden Grotto Stairs': 'Hidden Grotto (by the stairs)' } }),
    { kind: 'route', id: 'route-14', name: 'Route 14', points: [[901, 476], [978, 456]], areas: [r(14)], post: [BW] },
    { kind: 'route', id: 'route-15', name: 'Route 15', points: [[632, 436], [679, 470]], areas: [r(15)], post: BOTH },
    { kind: 'route', id: 'route-16', name: 'Route 16', points: [[472, 430], [608, 430]], areas: [r(16)] },
    { kind: 'route', id: 'route-19', name: 'Route 19', points: [[70, 745], [70, 685]], games: [B2], areas: [r(19)] },
    { kind: 'route', id: 'route-20', name: 'Route 20', points: [[122, 670], [200, 670], [200, 745]], games: [B2], areas: [r(20)] },
    place({ kind: 'route', id: 'route-22', name: 'Route 22', points: [[1130, 285], [1130, 150], [1042, 150]], games: [B2], areas: [r(22), 'Unova Route 22 Hidden Grotto'] }),
    place({ kind: 'route', id: 'route-23', name: 'Route 23', points: [[1130, 150], [1130, 62], [760, 62], [740, 80]], games: [B2],
      areas: [r(23), 'Unova Route 23 Hidden Grotto'] }),

    // ---- Sea routes
    { kind: 'route', id: 'route-17', name: 'Route 17', sea: true, points: [[765, 704], [690, 712], [652, 735]], areas: [r(17)], post: BOTH },
    place({ kind: 'route', id: 'route-18', name: 'Route 18', sea: true, points: [[652, 735], [628, 770], [584, 770]], post: BOTH,
      areas: [r(18), 'Unova Route 18 Hidden Grotto'], note: 'Black / White: the Larvesta Egg is a gift from a Pokémon Breeder here.' }),
    { kind: 'route', id: 'route-21', name: 'Route 21', sea: true, points: [[1130, 315], [1130, 405]], games: [B2], areas: [r(21)] },

    // ---- Caves, buildings and landmarks
    { kind: 'spot', id: 'nature-preserve', name: 'Nature Preserve', x: 60, y: 60, side: 'right', games: [B2], post: [B2],
      areas: ['Nature Sanctuary Area'], note: 'Reached by air with the Permit, after the Hall of Fame. The shiny Haxorus lives here.' },
    { kind: 'spot', id: 'celestial-tower', name: 'Celestial Tower', x: 250, y: 165, side: 'above',
      areas: ['Celestial Tower 2F', 'Celestial Tower 3F', 'Celestial Tower 4F', 'Celestial Tower 5F'],
      note: 'Black 2 / White 2: Mesprit waits on the top floor after you visit the Cave of Being, after the Hall of Fame.' },
    { kind: 'spot', id: 'twist-mountain', name: 'Twist Mountain', x: 385, y: 140, side: 'above', post: [B2],
      areas: ['Twist Mountain B1F 3F', 'Twist Mountain B4F'], subNames: { 'Twist Mountain B1F 3F': 'B1F–3F' },
      note: 'Black 2 / White 2: Regigigas wakes in B4F when Regirock, Regice and Registeel are in your party.' },
    { kind: 'spot', id: 'dragonspiral-tower', name: 'Dragonspiral Tower', x: 500, y: 70, side: 'left', post: [B2],
      areas: ['Dragonspiral Tower Entrance', 'Dragonspiral Tower Outside', 'Dragonspiral Tower 1F', 'Dragonspiral Tower 2F', 'Dragonspiral Tower 7F'],
      note: 'The legendary dragon on the top floor comes after the Hall of Fame (Black / White, if you did not catch it in N’s Castle; Black 2 / White 2, with the Light or Dark Stone).' },
    { kind: 'spot', id: 'ns-castle', name: 'N’s Castle', x: 620, y: 100, side: 'below', games: [BW], areas: ['Ns Castle Throne Room'] },
    { kind: 'spot', id: 'victory-road', name: 'Victory Road', x: 730, y: 90, side: 'right',
      areas: ['Unova Victory Road Outside', 'Unova Victory Road 1F Unknown Room', 'Unova Victory Road 4F Middle Room', ...VR_BW, 'Trial Chamber Area',
        ...VR_B2, 'Unova Victory Road 7F'],
      subNames: {
        ...all(VR_BW, 'Inside'), ...all(VR_B2, 'Inside'),
        'Unova Victory Road 1F Unknown Room': '1F', 'Unova Victory Road 4F Middle Room': '4F middle room', 'Trial Chamber Area': 'Trial Chamber',
      },
      note: 'Black / White: Terrakion appears in the Trial Chamber after the Hall of Fame.' },
    { kind: 'spot', id: 'moor-of-icirrus', name: 'Moor of Icirrus', x: 450, y: 215, side: 'left', post: [B2], areas: ['Moor of Icirrus Area'] },
    { kind: 'spot', id: 'chargestone-cave', name: 'Chargestone Cave', x: 150, y: 280, side: 'right',
      areas: ['Chargestone Cave 1F', 'Chargestone Cave B1F', 'Chargestone Cave B2F'] },
    { kind: 'spot', id: 'mistralton-cave', name: 'Mistralton Cave', x: 70, y: 330, side: 'above',
      areas: ['Mistralton Cave Area', 'Guidance Chamber Area'], subNames: { 'Guidance Chamber Area': 'Guidance Chamber' },
      note: 'Black / White: Cobalion waits in the Guidance Chamber after the Hall of Fame.' },
    { kind: 'spot', id: 'clay-tunnel', name: 'Clay Tunnel', x: 250, y: 330, side: 'right', games: [B2], post: [B2], areas: ['Clay Tunnel Area'],
      note: 'Opens after the Hall of Fame; it leads on to Twist Mountain and the Underground Ruins.' },
    { kind: 'spot', id: 'underground-ruins', name: 'Underground Ruins', x: 300, y: 370, side: 'right', games: [B2], post: [B2],
      areas: ['Underground Ruins Area', 'Rocky Mountain Room Area', 'Glacier Room Area', 'Iron Room Area'],
      note: 'Regirock, Regice and Registeel, past Clay Tunnel after the Hall of Fame. Regice and Registeel need the Iceberg and Iron Keys.' },
    { kind: 'spot', id: 'cold-storage', name: 'Cold Storage', x: 70, y: 475, side: 'below', games: [BW], areas: ['Cold Storage Area'] },
    { kind: 'spot', id: 'driftveil-drawbridge', name: 'Driftveil Drawbridge', x: 230, y: 455, side: 'right', areas: ['Driftveil Drawbridge Area'] },
    { kind: 'spot', id: 'desert-resort', name: 'Desert Resort', x: 260, y: 500, side: 'left',
      areas: ['Desert Resort Area', 'Desert Resort Entrance'], subNames: { 'Desert Resort Area': 'Desert' } },
    { kind: 'spot', id: 'relic-castle', name: 'Relic Castle', x: 260, y: 540, side: 'left',
      areas: ['Relic Castle A', 'Relic Castle B', 'Relic Castle C', 'Relic Castle D'],
      subNames: { 'Relic Castle A': 'Upper floors', 'Relic Castle B': 'Lower floors', 'Relic Castle C': 'Maze', 'Relic Castle D': 'Volcarona’s room' } },
    { kind: 'spot', id: 'relic-passage', name: 'Relic Passage', x: 240, y: 575, side: 'left', games: [B2],
      areas: ['Relic Passage Castelia Sewers Entrance', 'Relic Passage PWT Entrance', 'Relic Passage Relic Castle Entrance'],
      subNames: {
        'Relic Passage Castelia Sewers Entrance': 'Castelia Sewers side', 'Relic Passage PWT Entrance': 'PWT side',
        'Relic Passage Relic Castle Entrance': 'Relic Castle side',
      } },
    { kind: 'spot', id: 'castelia-sewers', name: 'Castelia Sewers', x: 270, y: 605, side: 'left', games: [B2],
      areas: ['Castelia Sewers Area', 'Castelia Sewers Unknown Area 38'], subNames: all(['Castelia Sewers Area', 'Castelia Sewers Unknown Area 38'], 'Sewers') },
    { kind: 'spot', id: 'floccesy-ranch', name: 'Floccesy Ranch', x: 135, y: 645, side: 'above', games: [B2],
      areas: ['Floccesy Ranch Outer', 'Floccesy Ranch Inner', 'Floccesy Ranch Hidden Grotto'] },
    { kind: 'spot', id: 'virbank-complex', name: 'Virbank Complex', x: 255, y: 715, side: 'right', games: [B2],
      areas: ['Virbank Complex Outer', 'Virbank Complex Inner'] },
    { kind: 'spot', id: 'pokestar-studios', name: 'Pokéstar Studios', x: 300, y: 770, side: 'right', games: [B2], areas: [] },
    { kind: 'spot', id: 'liberty-garden', name: 'Liberty Garden', x: 420, y: 732, side: 'right', games: [BW], event: [BW],
      areas: ['Liberty Garden Lighthouse Basement'], note: 'Victini. Reached with the Liberty Pass, an event item.' },
    place({ kind: 'spot', id: 'pinwheel-forest', name: 'Pinwheel Forest', x: 410, y: 610, side: 'below', post: [B2],
      areas: ['Pinwheel Forest Outside', 'Pinwheel Forest Inside', 'Pinwheel Forest Rumination Field',
        'Pinwheel Forest Hidden Grotto Outer Area', 'Pinwheel Forest Hidden Grotto Inner Area'],
      note: 'Black / White: Virizion waits in the Rumination Field after the Hall of Fame.' }),
    { kind: 'spot', id: 'wellspring-cave', name: 'Wellspring Cave', x: 580, y: 625, side: 'below', post: [B2], areas: ['Wellspring Cave Area'] },
    { kind: 'spot', id: 'dreamyard', name: 'Dreamyard', x: 660, y: 545, side: 'above', post: [B2],
      areas: ['Dreamyard Area', 'Dreamyard B1F'], subNames: { 'Dreamyard Area': 'Ruins' },
      note: 'Black / White: the basement opens after the Hall of Fame (Musharna on Fridays). Black 2 / White 2: all of it is after the Hall of Fame.' },
    { kind: 'spot', id: 'p2-laboratory', name: 'P2 Laboratory', x: 570, y: 770, side: 'left', post: BOTH, areas: ['P2 Laboratory Area'] },
    { kind: 'spot', id: 'lostlorn-forest', name: 'Lostlorn Forest', x: 520, y: 390, side: 'above',
      areas: ['Lostlorn Forest Area', 'Lostlorn Forest Hidden Grotto'],
      note: 'Black / White: Zoroark appears only with the event Entei, Raikou or Suicune in your party.' },
    { kind: 'spot', id: 'marvelous-bridge', name: 'Marvelous Bridge', x: 620, y: 430, side: 'above', post: BOTH, areas: ['Marvelous Bridge Area'] },
    { kind: 'spot', id: 'village-bridge', name: 'Village Bridge', x: 880, y: 250, side: 'below', post: [BW], areas: ['Village Bridge Area'] },
    place({ kind: 'spot', id: 'abundant-shrine', name: 'Abundant Shrine', x: 920, y: 420, side: 'left', post: [BW],
      areas: ['Abundant Shrine Area', 'Abundant Shrine Hidden Grotto Near Youngster', 'Abundant Shrine Hidden Grotto Shrine'],
      subNames: { 'Abundant Shrine Hidden Grotto Near Youngster': 'Hidden Grotto (by the Youngster)', 'Abundant Shrine Hidden Grotto Shrine': 'Hidden Grotto (by the shrine)' } }),
    { kind: 'spot', id: 'challengers-cave', name: 'Challenger’s Cave', x: 990, y: 330, side: 'left', post: [BW],
      areas: ["Challenger's Cave 1F", "Challenger's Cave B1F", "Challenger's Cave B2F"],
      subNames: { "Challenger's Cave 1F": '1F', "Challenger's Cave B1F": 'B1F', "Challenger's Cave B2F": 'B2F' } },
    place({ kind: 'spot', id: 'giant-chasm', name: 'Giant Chasm', x: 1030, y: 150, side: 'left', post: [BW],
      areas: ['Giant Chasm Outside', 'Giant Chasm Area', 'Giant Chasm Forest', 'Giant Chasm Forest Cave', 'Giant Chasm Hidden Grotto'],
      subNames: { 'Giant Chasm Area': 'Cave' },
      note: 'Black 2 / White 2: part of the story, but Kyurem waits here only after the Hall of Fame, once you have Reshiram or Zekrom.' }),
    { kind: 'spot', id: 'undella-bay', name: 'Undella Bay', x: 1110, y: 500, side: 'above', post: [BW], areas: ['Undella Bay Area'] },
    { kind: 'spot', id: 'seaside-cave', name: 'Seaside Cave', x: 1150, y: 420, side: 'below', games: [B2], areas: ['Seaside Cave 1F', 'Seaside Cave B1F'] },
    { kind: 'spot', id: 'strange-house', name: 'Strange House', x: 1000, y: 520, side: 'left', games: [B2], areas: ['Strange House 1F', 'Strange House B1F'] },
    { kind: 'spot', id: 'reversal-mountain', name: 'Reversal Mountain', x: 1000, y: 560, side: 'right', games: [B2],
      areas: ['Reversal Mountain Unknown Area 48', ...REVERSAL_INSIDE, 'Reversal Mountain B1F'],
      subNames: { 'Reversal Mountain Unknown Area 48': 'Outside', ...all(REVERSAL_INSIDE, 'Inside') },
      note: 'Heatran returns to B1F when you bring the Magma Stone, after the Hall of Fame.' },

    // ---- Not on the map
    { kind: 'elsewhere', id: 'roaming', name: 'Roaming Unova', games: [BW], post: [BW], areas: ['Team Flare Secret HQ Area'],
      note: 'Tornadus (Black) or Thundurus (White) roams Unova after the Hall of Fame. (PokeAPI files these encounters under a mislabelled area.)' },
  ],
  laterRows: [
    // Black / White: the legendary dragon you missed in N's Castle, the
    // Swords of Justice and the Dreamyard basement come after the Hall of Fame.
    { game: BW, area: 'Dragonspiral Tower 7F', stage: 'post' },
    { game: BW, area: 'Dreamyard B1F', stage: 'post' },
    { game: BW, area: 'Pinwheel Forest Rumination Field', stage: 'post' },
    { game: BW, area: 'Mistralton Cave Area', species: ['cobalion'], stage: 'post' },
    { game: BW, area: 'Unova Victory Road 4F Middle Room', species: ['terrakion'], stage: 'post' },
    // Event Pokémon unlock these: the Celebi event (Zorua) and the shiny legendary beasts (Zoroark).
    { game: BW, area: 'Castelia City Game Freak HQ 1F', stage: 'event' },
    { game: BW, area: 'Lostlorn Forest Area', species: ['zoroark'], stage: 'event' },
    // Black 2 / White 2: Kyurem and Heatran after the Hall of Fame.
    { game: B2, area: 'Giant Chasm Forest Cave', species: ['kyurem'], stage: 'post' },
    { game: B2, area: 'Reversal Mountain B1F', stage: 'post' },
  ],
  // The lake trio (after visiting the Cave of Being), legendaries you failed
  // to catch the first time, and Black / White's Friday Musharna.
  postConditions: ['Story Progress Juniper Cave of Being', 'Special Encounter Couldnt Capture Before', 'Defeated Ghetsis'],
  sources: 'Places after the Hall of Fame and event places: Bulbapedia and Serebii.',
};
