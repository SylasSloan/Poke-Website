// Johto and Kanto for Gold / Silver, Crystal and HeartGold / SoulSilver: an
// original schematic, Johto in the west and Kanto in the east as in the
// games. Johto: Cianwood across the sea in the west, Olivine and Ecruteak in
// the north-west, Mahogany, the Lake of Rage and Blackthorn in the
// north-east, Goldenrod, Violet and Azalea in the middle and south, New Bark
// on the south-east coast. Routes 26 and 27 and Victory Road lead east to
// Indigo Plateau; Kanto lies beyond it, drawn like the Kanto map but tighter.
// Coordinates are in a 1760 × 860 box.
//
// Post-game and event places follow Bulbapedia and Serebii.
import type { Place, RegionMap } from './types.ts';
import { isle } from './kanto.ts';

const GS = 'gold-silver';
const C = 'crystal';
const HGSS = 'heartgold-soulsilver';
const ALL = [GS, C, HGSS];
const HG = [HGSS];
const jr = (n: number) => `Johto Route ${n} Area`;
const kr = (n: number) => `Kanto Route ${n} Area`;
const floors = (name: string, list: string[]) => list.map((f) => `${name} ${f}`);

// Kanto comes after the Hall of Fame in every Johto game: the S.S. Aqua and
// the Magnet Train take you there once you're Champion.
const kanto = (p: Place): Place => ({ ...p, post: ALL });

export const JOHTO: RegionMap = {
  slug: 'johto',
  name: 'Johto and Kanto',
  games: ALL,
  width: 1760,
  height: 860,
  view: [0, 50, 1760, 750],
  land: [
    // Johto and Kanto: one coast from Olivine to Lavender.
    [[170, 64], [1750, 64], [1750, 690], [1520, 690], [1460, 700], [1300, 700], [1280, 615], [1160, 615], [1070, 690],
      [1070, 790], [290, 790], [290, 440], [170, 440]],
    // Cianwood's island, with Routes 47 and 48 north of the city.
    isle(10, 372, 190, 676),
    // Whirl Islands.
    isle(202, 504, 238, 536, 8),
    // Cinnabar Island.
    isle(1155, 716, 1305, 776),
    // Seafoam Islands.
    isle(1362, 758, 1412, 790, 8),
  ],
  places: [
    // ---- Johto towns and cities
    { kind: 'town', id: 'new-bark', name: 'New Bark Town', x: 860, y: 740, areas: ['New Bark Town Area'] },
    { kind: 'town', id: 'cherrygrove', name: 'Cherrygrove City', x: 660, y: 740, w: 116, areas: ['Cherrygrove City Area'] },
    { kind: 'town', id: 'violet', name: 'Violet City', x: 560, y: 450,
      areas: ['Violet City Area', 'Violet City Southwest House', 'Violet City Poké Mart', 'Violet City Pokémon Center'] },
    { kind: 'town', id: 'azalea', name: 'Azalea Town', x: 420, y: 700, areas: ['Azalea Town Area'] },
    { kind: 'town', id: 'goldenrod', name: 'Goldenrod City', x: 330, y: 600, w: 112,
      areas: ["Goldenrod City Bill's House", 'Goldenrod City Department Store 5F', 'Goldenrod City Game Corner', 'Goldenrod City North Gate'] },
    { kind: 'town', id: 'ecruteak', name: 'Ecruteak City', x: 440, y: 230, areas: ['Ecruteak City Area'] },
    { kind: 'town', id: 'olivine', name: 'Olivine City', x: 230, y: 400, areas: ['Olivine City Area', 'Olivine City Gym'] },
    { kind: 'town', id: 'cianwood', name: 'Cianwood City', x: 100, y: 640, w: 108,
      areas: ['Cianwood City Area', "Cianwood City Mania's House", "Cianwood City Kirk's House", 'Cianwood City Pokémon Center'] },
    { kind: 'town', id: 'mahogany', name: 'Mahogany Town', x: 660, y: 230, w: 112, areas: [] },
    { kind: 'town', id: 'blackthorn', name: 'Blackthorn City', x: 820, y: 300, w: 112, areas: ['Blackthorn City Area'] },

    // ---- Johto routes
    { kind: 'route', id: 'route-29', name: 'Route 29', points: [[718, 740], [808, 740]], areas: [jr(29)] },
    { kind: 'route', id: 'route-30', name: 'Route 30', points: [[700, 450], [700, 700], [672, 725]], areas: [jr(30)] },
    { kind: 'route', id: 'route-31', name: 'Route 31', points: [[612, 450], [700, 450]], areas: [jr(31)] },
    { kind: 'route', id: 'route-32', name: 'Route 32', points: [[560, 465], [560, 645]], areas: [jr(32)] },
    { kind: 'route', id: 'route-33', name: 'Route 33', points: [[560, 675], [560, 700], [472, 700]], areas: [jr(33)] },
    { kind: 'route', id: 'route-34', name: 'Route 34', points: [[330, 615], [330, 705]], areas: [jr(34)] },
    { kind: 'route', id: 'route-35', name: 'Route 35', points: [[330, 585], [330, 450]], areas: [jr(35)] },
    { kind: 'route', id: 'route-36', name: 'Route 36', points: [[330, 450], [508, 450]], areas: [jr(36)] },
    { kind: 'route', id: 'route-37', name: 'Route 37', points: [[470, 450], [470, 245]], areas: [jr(37)] },
    { kind: 'route', id: 'route-38', name: 'Route 38', points: [[388, 230], [230, 230]], areas: [jr(38)] },
    { kind: 'route', id: 'route-39', name: 'Route 39', points: [[230, 230], [230, 385]], areas: [jr(39)] },
    { kind: 'route', id: 'route-42', name: 'Route 42', points: [[492, 230], [604, 230]], areas: [jr(42)] },
    { kind: 'route', id: 'route-43', name: 'Route 43', points: [[660, 215], [660, 110]], areas: [jr(43)] },
    { kind: 'route', id: 'route-44', name: 'Route 44', points: [[716, 230], [805, 230]], areas: [jr(44)] },
    { kind: 'route', id: 'route-45', name: 'Route 45', points: [[820, 315], [820, 580]], areas: [jr(45)] },
    { kind: 'route', id: 'route-46', name: 'Route 46', points: [[820, 580], [790, 610], [790, 725]], areas: [jr(46)] },
    { kind: 'route', id: 'route-47', name: 'Route 47', games: HG, points: [[100, 625], [100, 520]], areas: [jr(47), 'Johto Route 47 Cave Gate'],
      subNames: { 'Johto Route 47 Cave Gate': 'Cliff Edge Gate' } },
    { kind: 'route', id: 'route-48', name: 'Route 48', games: HG, points: [[100, 520], [100, 418]], areas: [jr(48)] },
    { kind: 'route', id: 'route-40', name: 'Route 40', sea: true, points: [[250, 415], [250, 470]], areas: ['Johto Sea Route 40 Area'] },
    { kind: 'route', id: 'route-41', name: 'Route 41', sea: true, points: [[250, 470], [250, 600], [205, 640], [154, 640]], areas: ['Johto Sea Route 41 Area'] },

    // ---- Johto caves, buildings and landmarks
    { kind: 'spot', id: 'sprout-tower', name: 'Sprout Tower', x: 600, y: 405, side: 'right', areas: floors('Sprout Tower', ['2F', '3F']) },
    { kind: 'spot', id: 'ruins-of-alph', name: 'Ruins of Alph', x: 515, y: 540, side: 'left',
      areas: ['Ruins of Alph Outside', ...floors('Ruins of Alph Interior', ['A', 'B', 'C', 'D'])],
      subNames: Object.fromEntries(['A', 'B', 'C', 'D'].map((c) => [`Ruins of Alph Interior ${c}`, `Chamber ${c}`])) },
    { kind: 'spot', id: 'union-cave', name: 'Union Cave', x: 560, y: 660, side: 'right', areas: floors('Union Cave', ['1F', 'B1F', 'B2F']) },
    { kind: 'spot', id: 'slowpoke-well', name: 'Slowpoke Well', x: 420, y: 745, side: 'below', areas: floors('Slowpoke Well', ['1F', 'B1F']) },
    { kind: 'spot', id: 'ilex-forest', name: 'Ilex Forest', x: 330, y: 722, side: 'below', areas: ['Ilex Forest Area'] },
    { kind: 'spot', id: 'national-park', name: 'National Park', x: 360, y: 482, side: 'right', areas: ['National Park Area'] },
    { kind: 'spot', id: 'burned-tower', name: 'Burned Tower', x: 390, y: 165, side: 'left', areas: floors('Burned Tower', ['1F', 'B1F']) },
    { kind: 'spot', id: 'bell-tower', name: 'Bell Tower', x: 490, y: 165, side: 'right',
      areas: [...floors('Bell Tower', ['1F', '2F', '3F', '4F', '5F', '6F', '7F', '8F', '9F', '10F']), 'Bell Tower Roof'],
      note: 'Ho-Oh waits on the roof: after the Hall of Fame in Silver and SoulSilver (the Rainbow Wing comes from an old man in Pewter City) and in Crystal (once you catch the legendary beasts); part of the story in Gold and HeartGold.' },
    { kind: 'spot', id: 'whirl-islands', name: 'Whirl Islands', x: 220, y: 520, side: 'left', areas: floors('Whirl Islands', ['1F', 'B1F', 'B2F', 'B3F']),
      note: 'Lugia waits at the bottom: after the Hall of Fame in Gold, HeartGold and Crystal (the Silver Wing comes from an old man in Pewter City); part of the story in Silver and SoulSilver.' },
    { kind: 'spot', id: 'mt-mortar', name: 'Mt. Mortar', x: 548, y: 262, side: 'right',
      areas: [...floors('Mt. Mortar', ['1F', 'B1F']), 'Mt. Mortar Lower Cave', 'Mt. Mortar Upper Cave'] },
    { kind: 'spot', id: 'team-rocket-hq', name: 'Team Rocket HQ', x: 710, y: 190, side: 'right', areas: ['Team Rocket HQ Area'] },
    { kind: 'spot', id: 'lake-of-rage', name: 'Lake of Rage', x: 660, y: 96, side: 'right', areas: ['Lake of Rage Area'] },
    { kind: 'spot', id: 'ice-path', name: 'Ice Path', x: 820, y: 230, side: 'above', areas: floors('Ice Path', ['1F', 'B1F', 'B2F', 'B3F']) },
    { kind: 'spot', id: 'dragons-den', name: 'Dragon’s Den', x: 750, y: 350, side: 'left', areas: ["Dragon's Den Area"] },
    { kind: 'spot', id: 'dark-cave', name: 'Dark Cave', x: 752, y: 450, side: 'above',
      areas: ['Dark Cave Violet City Entrance', 'Dark Cave Blackthorn City Entrance'],
      subNames: { 'Dark Cave Violet City Entrance': 'Violet side', 'Dark Cave Blackthorn City Entrance': 'Blackthorn side' } },
    { kind: 'spot', id: 'cliff-cave', name: 'Cliff Cave', x: 120, y: 578, side: 'right', games: HG, areas: ['Johto Route 47 Inside Cave'] },
    { kind: 'spot', id: 'embedded-tower', name: 'Embedded Tower', x: 112, y: 470, side: 'right', games: HG, post: HG,
      areas: ['Embedded Tower Groundon Room', 'Embedded Tower Kyogre Room', 'Embedded Tower Rayquaza Room'],
      subNames: { 'Embedded Tower Groundon Room': 'Groudon’s room', 'Embedded Tower Kyogre Room': 'Kyogre’s room', 'Embedded Tower Rayquaza Room': 'Rayquaza’s room' },
      note: 'Kyogre (HeartGold) or Groudon (SoulSilver) with the orb Mr. Pokémon gives you once you have the National Pokédex; Rayquaza once you have both.' },
    { kind: 'spot', id: 'safari-zone', name: 'Safari Zone', x: 100, y: 402, side: 'above', games: HG,
      areas: ['Safari Zone Gate Area', ...['Plains', 'Meadow', 'Savannah', 'Peak', 'Rocky Beach', 'Wetland', 'Forest', 'Swamp', 'Marshland', 'Wasteland', 'Mountain', 'Desert'].map((a) => `Johto Safari Zone ${a}`)],
      subNames: { 'Safari Zone Gate Area': 'Gate' } },

    // ---- Between Johto and Kanto
    { kind: 'route', id: 'route-27', name: 'Route 27', points: [[912, 740], [1005, 740]], areas: [kr(27)] },
    { kind: 'spot', id: 'tohjo-falls', name: 'Tohjo Falls', x: 1020, y: 740, side: 'below', areas: ['Tohjo Falls Area'] },
    { kind: 'route', id: 'route-26', name: 'Route 26', points: [[1020, 725], [1020, 420]], areas: [kr(26)] },
    { kind: 'spot', id: 'victory-road', name: 'Victory Road', x: 1020, y: 330, side: 'right',
      areas: floors('Kanto Victory Road 1', ['1F', '2F', '3F']),
      subNames: Object.fromEntries(['1F', '2F', '3F'].map((f) => [`Kanto Victory Road 1 ${f}`, f])) },
    { kind: 'town', id: 'indigo', name: 'Indigo Plateau', x: 1020, y: 200, w: 120, areas: [] },
    kanto({ kind: 'route', id: 'route-28', name: 'Route 28', points: [[1020, 420], [940, 420], [940, 185]], areas: [kr(28)] }),
    kanto({ kind: 'spot', id: 'mt-silver', name: 'Mt. Silver', x: 940, y: 170, side: 'above',
      areas: [...floors('Mt. Silver', ['1F', '1F Top', '2F', '3F', '4F', 'Top', 'Outside', 'Mountainside'])],
      note: 'Opens once you have all sixteen badges. Red waits at the top.' }),

    // ---- Kanto (after the Hall of Fame)
    kanto({ kind: 'town', id: 'viridian', name: 'Viridian City', x: 1230, y: 420, areas: ['Viridian City Area'] }),
    kanto({ kind: 'town', id: 'pallet', name: 'Pallet Town', x: 1230, y: 580, areas: ['Pallet Town Area'] }),
    kanto({ kind: 'town', id: 'pewter', name: 'Pewter City', x: 1230, y: 190, areas: ['Pewter City Area', 'Pewter City Pewter Museum of Science'],
      subNames: { 'Pewter City Pewter Museum of Science': 'Museum of Science' } }),
    kanto({ kind: 'town', id: 'cerulean', name: 'Cerulean City', x: 1550, y: 190, areas: ['Cerulean City Area'] }),
    kanto({ kind: 'town', id: 'celadon', name: 'Celadon City', x: 1400, y: 350, w: 96, areas: ['Celadon City Area', 'Celadon City Prize Corner'] }),
    kanto({ kind: 'town', id: 'saffron', name: 'Saffron City', x: 1550, y: 350, w: 96,
      areas: ['Saffron City Magnet Train Station', 'Saffron City Silph Co.'] }),
    kanto({ kind: 'town', id: 'lavender', name: 'Lavender Town', x: 1700, y: 350, w: 100, areas: [] }),
    kanto({ kind: 'town', id: 'vermilion', name: 'Vermilion City', x: 1550, y: 520, areas: ['Vermilion City Area', 'Vermilion City S.S. Anne Dock'],
      subNames: { 'Vermilion City S.S. Anne Dock': 'Harbour' } }),
    kanto({ kind: 'town', id: 'fuchsia', name: 'Fuchsia City', x: 1480, y: 650, areas: ['Fuchsia City Area'] }),
    kanto({ kind: 'town', id: 'cinnabar', name: 'Cinnabar Island', x: 1230, y: 745, w: 136, areas: ['Cinnabar Island Area'] }),

    kanto({ kind: 'route', id: 'route-1', name: 'Route 1', points: [[1230, 565], [1230, 435]], areas: [kr(1)] }),
    kanto({ kind: 'route', id: 'route-2', name: 'Route 2', points: [[1230, 405], [1230, 205]],
      areas: ['Kanto Route 2 South Towards Viridian City', 'Kanto Route 2 North Towards Pewter City'],
      subNames: { 'Kanto Route 2 South Towards Viridian City': 'South', 'Kanto Route 2 North Towards Pewter City': 'North' } }),
    kanto({ kind: 'route', id: 'route-3', name: 'Route 3', points: [[1282, 190], [1382, 190]], areas: [kr(3)] }),
    kanto({ kind: 'route', id: 'route-4', name: 'Route 4', points: [[1410, 190], [1498, 190]], areas: [kr(4)] }),
    kanto({ kind: 'route', id: 'route-5', name: 'Route 5', points: [[1550, 205], [1550, 335]], areas: [kr(5)] }),
    kanto({ kind: 'route', id: 'route-6', name: 'Route 6', points: [[1550, 365], [1550, 505]], areas: [kr(6)] }),
    kanto({ kind: 'route', id: 'route-7', name: 'Route 7', points: [[1448, 350], [1502, 350]], areas: [kr(7)] }),
    kanto({ kind: 'route', id: 'route-8', name: 'Route 8', points: [[1598, 350], [1650, 350]], areas: [kr(8)] }),
    kanto({ kind: 'route', id: 'route-9', name: 'Route 9', points: [[1602, 190], [1700, 190]], areas: [kr(9)] }),
    kanto({ kind: 'route', id: 'route-10', name: 'Route 10', points: [[1700, 190], [1700, 335]], areas: [kr(10)] }),
    kanto({ kind: 'route', id: 'route-11', name: 'Route 11', points: [[1602, 520], [1700, 520]], areas: [kr(11)] }),
    kanto({ kind: 'route', id: 'route-12', name: 'Route 12', points: [[1700, 365], [1700, 600]], areas: [kr(12)] }),
    kanto({ kind: 'route', id: 'route-13', name: 'Route 13', points: [[1700, 600], [1630, 600]], areas: [kr(13)] }),
    kanto({ kind: 'route', id: 'route-14', name: 'Route 14', points: [[1630, 600], [1630, 650]], areas: [kr(14)] }),
    kanto({ kind: 'route', id: 'route-15', name: 'Route 15', points: [[1630, 650], [1532, 650]], areas: [kr(15)] }),
    kanto({ kind: 'route', id: 'route-16', name: 'Route 16', points: [[1352, 350], [1310, 350], [1310, 385]], areas: [kr(16)] }),
    kanto({ kind: 'route', id: 'route-17', name: 'Route 17', points: [[1310, 385], [1310, 650]], areas: [kr(17)] }),
    kanto({ kind: 'route', id: 'route-18', name: 'Route 18', points: [[1310, 650], [1428, 650]], areas: [kr(18)] }),
    kanto({ kind: 'route', id: 'route-22', name: 'Route 22', points: [[1020, 420], [1178, 420]], areas: [kr(22)] }),
    kanto({ kind: 'route', id: 'route-24', name: 'Route 24', points: [[1550, 175], [1550, 100]], areas: [kr(24)] }),
    kanto({ kind: 'route', id: 'route-25', name: 'Route 25', points: [[1550, 100], [1690, 100]], areas: [kr(25)] }),
    kanto({ kind: 'route', id: 'route-19', name: 'Route 19', sea: true, points: [[1480, 665], [1480, 745]], areas: ['Kanto Sea Route 19 Area'] }),
    kanto({ kind: 'route', id: 'route-20', name: 'Route 20', sea: true, points: [[1480, 745], [1290, 745]], areas: ['Kanto Sea Route 20 Area'] }),
    kanto({ kind: 'route', id: 'route-21', name: 'Route 21', sea: true, points: [[1230, 595], [1230, 730]], areas: ['Kanto Sea Route 21 Area'] }),

    kanto({ kind: 'spot', id: 'viridian-forest', name: 'Viridian Forest', x: 1255, y: 300, side: 'right', games: HG, areas: ['Viridian Forest Area'] }),
    kanto({ kind: 'spot', id: 'mt-moon', name: 'Mt. Moon', x: 1396, y: 190, side: 'above', areas: [...floors('Mt. Moon', ['1F', '2F']), 'Mt. Moon Mt. Moon Square'],
      subNames: { 'Mt. Moon Mt. Moon Square': 'Mt. Moon Square' } }),
    kanto({ kind: 'spot', id: 'cerulean-cave', name: 'Cerulean Cave', x: 1490, y: 130, side: 'left', games: HG, areas: floors('Cerulean Cave', ['1F', '2F', 'B1F']),
      note: 'Mewtwo. Opens once you have all sixteen badges (HeartGold / SoulSilver).' }),
    kanto({ kind: 'spot', id: 'power-plant', name: 'Power Plant', x: 1680, y: 150, side: 'left', areas: ['Kanto Power Plant Area'] }),
    kanto({ kind: 'spot', id: 'rock-tunnel', name: 'Rock Tunnel', x: 1672, y: 240, side: 'left', areas: floors('Rock Tunnel', ['1F', 'B1F']) }),
    kanto({ kind: 'spot', id: 'digletts-cave', name: 'Diglett’s Cave', x: 1590, y: 562, side: 'right', areas: ["Diglett's Cave Area"] }),
    kanto({ kind: 'spot', id: 'seafoam-islands', name: 'Seafoam Islands', x: 1385, y: 776, side: 'right', games: HG,
      areas: floors('Seafoam Islands', ['1F', 'B1F', 'B2F', 'B3F', 'B4F']) }),

    // ---- Not on the map
    { kind: 'elsewhere', id: 'roaming', name: 'Roaming Johto', areas: ['Roaming Johto Area'],
      note: 'Raikou and Entei (and Suicune in Gold / Silver) roam once you wake them in the Burned Tower. HeartGold / SoulSilver: Latias or Latios roams Kanto once you have the National Pokédex.' },
    { kind: 'elsewhere', id: 'sinjoh-ruins', name: 'Sinjoh Ruins', games: HG, event: HG, areas: ['Sinjoh Ruins Area'],
      note: 'Dialga, Palkia or Giratina. Reached only with an event Arceus in your party.' },
    { kind: 'elsewhere', id: 'pokemon-ranger', name: 'Pokémon Ranger (other games)', games: HG, event: HG, areas: ['Johto Poké Mart Area'],
      note: 'The Manaphy Egg sent from Pokémon Ranger: Shadows of Almia, collected at a Poké Mart.' },
    { kind: 'elsewhere', id: 'unlisted', name: 'Unlisted places', games: HG, areas: ['Unknown All Bugs Area', 'Unknown All Poliwag Area', 'Unknown All Rattata Area'],
      subNames: { 'Unknown All Bugs Area': 'Bugs', 'Unknown All Poliwag Area': 'Poliwag', 'Unknown All Rattata Area': 'Rattata' },
      note: 'Encounters PokeAPI lists without a place.' },
  ],
  laterRows: [
    // The version whose wing comes from the old man in Pewter City meets its legend after the Hall of Fame.
    { game: GS, version: 'gold', area: 'Whirl Islands B2F', species: ['lugia'], stage: 'post' },
    { game: GS, version: 'silver', area: 'Bell Tower Roof', species: ['ho-oh'], stage: 'post' },
    { game: C, area: 'Whirl Islands B2F', species: ['lugia'], stage: 'post' },
    { game: C, area: 'Bell Tower Roof', species: ['ho-oh'], stage: 'post' },
    { game: HGSS, version: 'heartgold', area: 'Whirl Islands B3F', species: ['lugia'], stage: 'post' },
    { game: HGSS, version: 'soulsilver', area: 'Bell Tower Roof', species: ['ho-oh'], stage: 'post' },
    // Crystal's Celebi needs the GS Ball, an event item (the Virtual Console release gives it after the Hall of Fame).
    { game: C, area: 'Ilex Forest Area', species: ['celebi'], stage: 'event' },
    // HeartGold / SoulSilver: Latias or Latios roams once you have the National Pokédex.
    { game: HGSS, area: 'Roaming Johto Area', species: ['latias', 'latios'], stage: 'post' },
    // Primo's Eggs in Violet City need a password from outside the game.
    { game: HGSS, area: 'Violet City Pokémon Center', stage: 'event' },
  ],
  sources: 'Places after the Hall of Fame and event places: Bulbapedia and Serebii.',
};
