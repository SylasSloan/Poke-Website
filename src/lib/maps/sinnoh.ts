// Sinnoh for Diamond / Pearl and Platinum: an original schematic, laid out
// like the region (Mt. Coronet down the middle; west: Twinleaf to Eterna and
// Canalave; north: Snowpoint and Lake Acuity; east: Celestic to Pastoria,
// Sunyshore and the Pokémon League; the Battle Zone island to the north-east).
// Coordinates are in a 1300 × 800 box.
//
// Post-game and event places follow Bulbapedia and Serebii.
import type { RegionMap } from './types.ts';

const DP = 'diamond-pearl';
const PT = 'platinum';
const BOTH = [DP, PT];
const r = (n: number) => `Sinnoh Route ${n} Area`;
const sea = (n: number) => `Sinnoh Sea Route ${n} Area`;

export const SINNOH: RegionMap = {
  slug: 'sinnoh',
  name: 'Sinnoh',
  games: BOTH,
  width: 1300,
  height: 800,
  land: [
    // Mainland: Snowpoint in the north, Twinleaf in the south-west, Sunyshore in the south-east.
    [[290, 12], [700, 12], [760, 110], [850, 196], [1240, 200], [1245, 372], [1150, 382], [1148, 540], [1215, 556],
      [1220, 650], [1000, 668], [570, 668], [552, 778], [392, 778], [392, 718], [300, 700], [200, 700], [25, 700],
      [25, 400], [100, 392], [106, 282], [120, 140], [250, 108]],
    // Iron Island, Newmoon Island.
    [[30, 290], [90, 290], [90, 345], [30, 345]],
    [[25, 140], [70, 140], [70, 182], [25, 182]],
    // The Pokémon League's island.
    [[1140, 395], [1294, 395], [1294, 512], [1140, 512]],
    // The Battle Zone.
    [[905, 18], [1292, 18], [1292, 180], [905, 180]],
  ],
  places: [
    // ---- Towns and cities
    { kind: 'town', id: 'twinleaf', name: 'Twinleaf Town', x: 120, y: 650, w: 96, areas: ['Twinleaf Town Area'] },
    { kind: 'town', id: 'sandgem', name: 'Sandgem Town', x: 270, y: 580, w: 96, areas: [] },
    { kind: 'town', id: 'jubilife', name: 'Jubilife City', x: 270, y: 440, areas: [] },
    { kind: 'town', id: 'canalave', name: 'Canalave City', x: 85, y: 420, w: 96, areas: ['Canalave City Area'] },
    { kind: 'town', id: 'oreburgh', name: 'Oreburgh City', x: 500, y: 440,
      areas: ['Oreburgh City Oreburgh Mining Museum', 'Oreburgh City North West House'],
      subNames: { 'Oreburgh City Oreburgh Mining Museum': 'Mining Museum', 'Oreburgh City North West House': 'North-west house' } },
    { kind: 'town', id: 'floaroma', name: 'Floaroma Town', x: 270, y: 300, w: 96, areas: [] },
    { kind: 'town', id: 'eterna', name: 'Eterna City', x: 500, y: 230,
      areas: ['Eterna City Area', 'Eterna City Eterna Condominiums', 'Eterna City West Gate'],
      subNames: { 'Eterna City Eterna Condominiums': 'Condominiums' } },
    { kind: 'town', id: 'hearthome', name: 'Hearthome City', x: 790, y: 420, w: 108, areas: ['Hearthome City Area', 'Hearthome City West Gate'] },
    { kind: 'town', id: 'solaceon', name: 'Solaceon Town', x: 890, y: 340, w: 100, areas: [] },
    { kind: 'town', id: 'celestic', name: 'Celestic Town', x: 788, y: 230, w: 96, areas: ['Celestic Town Area'] },
    { kind: 'town', id: 'veilstone', name: 'Veilstone City', x: 1052, y: 230, w: 104, areas: ['Veilstone City Area'] },
    { kind: 'town', id: 'pastoria', name: 'Pastoria City', x: 920, y: 580, w: 96, areas: ['Pastoria City Area'] },
    { kind: 'town', id: 'valor-lakefront', name: 'Valor Lakefront', x: 1052, y: 490, w: 126, areas: ['Valor Lakefront Area'] },
    { kind: 'town', id: 'sunyshore', name: 'Sunyshore City', x: 1130, y: 600, w: 108, areas: ['Sunyshore City Area'] },
    { kind: 'town', id: 'snowpoint', name: 'Snowpoint City', x: 380, y: 88, w: 108, areas: ['Snowpoint City North West House'] },
    { kind: 'town', id: 'pokemon-league', name: 'Pokémon League', x: 1218, y: 420, w: 140, areas: ['Sinnoh Pokémon League Area'] },
    // The Battle Zone (after the Hall of Fame).
    { kind: 'town', id: 'fight-area', name: 'Fight Area', x: 960, y: 150, w: 96, areas: [], post: BOTH },
    { kind: 'town', id: 'survival-area', name: 'Survival Area', x: 960, y: 50, w: 114, areas: [], post: BOTH },
    { kind: 'town', id: 'resort-area', name: 'Resort Area', x: 1230, y: 150, w: 96, areas: ['Resort Area Area'], post: BOTH },

    // ---- Land routes
    { kind: 'route', id: 'route-201', name: 'Route 201', points: [[120, 635], [120, 580], [222, 580]], areas: [r(201)] },
    { kind: 'route', id: 'route-202', name: 'Route 202', points: [[270, 565], [270, 455]], areas: [r(202)] },
    { kind: 'route', id: 'route-203', name: 'Route 203', points: [[322, 440], [428, 440]], areas: [r(203)] },
    { kind: 'route', id: 'route-204', name: 'Route 204', points: [[270, 425], [270, 315]],
      areas: ['Sinnoh Route 204 South Towards Jubilife City', 'Sinnoh Route 204 North Towards Floaroma Town'],
      subNames: { 'Sinnoh Route 204 South Towards Jubilife City': 'South (Jubilife side)', 'Sinnoh Route 204 North Towards Floaroma Town': 'North (Floaroma side)' } },
    { kind: 'route', id: 'route-205', name: 'Route 205', points: [[270, 285], [270, 230], [448, 230]],
      areas: ['Sinnoh Route 205 South Towards Floaroma Town', 'Sinnoh Route 205 East Towards Eterna City'],
      subNames: { 'Sinnoh Route 205 South Towards Floaroma Town': 'South (Floaroma side)', 'Sinnoh Route 205 East Towards Eterna City': 'East (Eterna side)' } },
    { kind: 'route', id: 'route-206', name: 'Route 206', points: [[500, 245], [500, 382]], areas: [r(206)] },
    { kind: 'route', id: 'route-207', name: 'Route 207', points: [[500, 425], [500, 405], [596, 405]], areas: [r(207)] },
    { kind: 'route', id: 'route-208', name: 'Route 208', points: [[628, 420], [736, 420]], areas: [r(208)] },
    { kind: 'route', id: 'route-209', name: 'Route 209', points: [[890, 355], [890, 420], [844, 420]], areas: [r(209)] },
    { kind: 'route', id: 'route-210', name: 'Route 210', points: [[836, 230], [890, 230], [890, 325]],
      areas: ['Sinnoh Route 210 South Towards Solaceon Town', 'Sinnoh Route 210 West Towards Celestic Town'],
      subNames: { 'Sinnoh Route 210 South Towards Solaceon Town': 'South (Solaceon side)', 'Sinnoh Route 210 West Towards Celestic Town': 'West (Celestic side)' } },
    { kind: 'route', id: 'route-211', name: 'Route 211', points: [[552, 230], [740, 230]],
      areas: ['Sinnoh Route 211 West Towards Eterna City', 'Sinnoh Route 211 East Towards Celestic Town'],
      subNames: { 'Sinnoh Route 211 West Towards Eterna City': 'West (Eterna side)', 'Sinnoh Route 211 East Towards Celestic Town': 'East (Celestic side)' } },
    { kind: 'route', id: 'route-212', name: 'Route 212', points: [[790, 435], [790, 580], [872, 580]],
      areas: ['Sinnoh Route 212 North Towards Hearthome City', 'Sinnoh Route 212 East Towards Pastoria City'],
      subNames: { 'Sinnoh Route 212 North Towards Hearthome City': 'North (Hearthome side)', 'Sinnoh Route 212 East Towards Pastoria City': 'East (Pastoria side)' } },
    { kind: 'route', id: 'route-213', name: 'Route 213', points: [[1052, 505], [1052, 580], [968, 580]], areas: [r(213)] },
    { kind: 'route', id: 'route-214', name: 'Route 214', points: [[1052, 245], [1052, 475]], areas: [r(214)] },
    { kind: 'route', id: 'route-215', name: 'Route 215', points: [[890, 230], [1000, 230]], areas: [r(215)] },
    { kind: 'route', id: 'route-216', name: 'Route 216', points: [[612, 160], [490, 160]], areas: [r(216)] },
    { kind: 'route', id: 'route-217', name: 'Route 217', points: [[490, 160], [490, 100]], areas: [r(217)] },
    { kind: 'route', id: 'route-219', name: 'Route 219', points: [[270, 595], [270, 680]], areas: [r(219)] },
    { kind: 'route', id: 'route-221', name: 'Route 221', points: [[392, 745], [500, 745]], areas: [r(221)] },
    { kind: 'route', id: 'route-222', name: 'Route 222', points: [[1115, 490], [1130, 490], [1130, 585]], areas: [r(222)] },
    { kind: 'route', id: 'route-224', name: 'Route 224', points: [[1240, 405], [1240, 380], [1240, 250]], areas: [r(224)], post: BOTH },
    // Battle Zone routes.
    { kind: 'route', id: 'route-225', name: 'Route 225', points: [[960, 135], [960, 65]], areas: [r(225)], post: BOTH },
    { kind: 'route', id: 'route-227', name: 'Route 227', points: [[1110, 50], [1240, 50], [1240, 88]], areas: [r(227)], post: BOTH },
    { kind: 'route', id: 'route-228', name: 'Route 228', points: [[1110, 50], [1110, 150]], areas: [r(228)], post: BOTH },
    { kind: 'route', id: 'route-229', name: 'Route 229', points: [[1110, 150], [1182, 150]], areas: [r(229)], post: BOTH },

    // ---- Sea routes
    { kind: 'route', id: 'route-218', name: 'Route 218', sea: true, points: [[218, 440], [133, 440]], areas: [r(218)] },
    { kind: 'route', id: 'route-220', name: 'Route 220', sea: true, points: [[270, 680], [270, 745], [392, 745]], areas: [sea(220)] },
    { kind: 'route', id: 'route-223', name: 'Route 223', sea: true, points: [[1184, 600], [1270, 600], [1270, 435]], areas: [sea(223)] },
    { kind: 'route', id: 'route-226', name: 'Route 226', sea: true, points: [[1017, 50], [1110, 50]], post: BOTH,
      areas: [sea(226), 'Sinnoh Sea Route 226 Island House'],
      subNames: { [sea(226)]: 'Sea and shore', 'Sinnoh Sea Route 226 Island House': 'Island house' } },
    { kind: 'route', id: 'route-230', name: 'Route 230', sea: true, points: [[1008, 150], [1110, 150]], areas: [sea(230)], post: BOTH },

    // ---- Caves, buildings and landmarks
    { kind: 'spot', id: 'lake-verity', name: 'Lake Verity', x: 55, y: 580, side: 'above',
      areas: ['Lake Verity Before Galactic Intervention', 'Lake Verity After Galactic Intervention'],
      subNames: { 'Lake Verity Before Galactic Intervention': 'Before Team Galactic', 'Lake Verity After Galactic Intervention': 'After Team Galactic' } },
    { kind: 'spot', id: 'oreburgh-gate', name: 'Oreburgh Gate', x: 400, y: 468, side: 'below', areas: ['Oreburgh Gate 1F', 'Oreburgh Gate B1F'] },
    { kind: 'spot', id: 'oreburgh-mine', name: 'Oreburgh Mine', x: 525, y: 485, side: 'below', areas: ['Oreburgh Mine 1F', 'Oreburgh Mine B1F'] },
    { kind: 'spot', id: 'ravaged-path', name: 'Ravaged Path', x: 240, y: 395, side: 'left', areas: ['Ravaged Path Area'] },
    { kind: 'spot', id: 'floaroma-meadow', name: 'Floaroma Meadow', x: 195, y: 322, side: 'below', areas: ['Floaroma Meadow Area'] },
    { kind: 'spot', id: 'valley-windworks', name: 'Valley Windworks', x: 240, y: 250, side: 'left', areas: ['Valley Windworks Area'] },
    { kind: 'spot', id: 'fuego-ironworks', name: 'Fuego Ironworks', x: 150, y: 220, side: 'above', areas: ['Fuego Ironworks Area'] },
    { kind: 'spot', id: 'eterna-forest', name: 'Eterna Forest', x: 370, y: 200, side: 'above', areas: ['Eterna Forest Area'] },
    { kind: 'spot', id: 'old-chateau', name: 'Old Chateau', x: 370, y: 258, side: 'below',
      areas: ['Old Chateau Entrance', 'Old Chateau Dining Room', 'Old Chateau 2F', 'Old Chateau 2F Leftmost Room', 'Old Chateau 2F Left Room',
        'Old Chateau 2F Middle Room', 'Old Chateau 2F Right Room', 'Old Chateau 2F Rightmost Room', 'Old Chateau 2F Private Room'] },
    { kind: 'spot', id: 'wayward-cave', name: 'Wayward Cave', x: 470, y: 320, side: 'left', areas: ['Wayward Cave 1F', 'Wayward Cave B1F'] },
    { kind: 'spot', id: 'iron-island', name: 'Iron Island', x: 60, y: 318, side: 'above',
      areas: ['Iron Island Area', 'Iron Island 1F', 'Iron Island B1F Left', 'Iron Island B1F Right', 'Iron Island B2F Left', 'Iron Island B2F Right', 'Iron Island B3F'],
      subNames: { 'Iron Island Area': 'Outside' } },
    { kind: 'spot', id: 'mt-coronet', name: 'Mt. Coronet', x: 612, y: 405, side: 'above',
      areas: ['Mt. Coronet 1F Route 207', 'Mt. Coronet 1F Route 211', 'Mt. Coronet 1F Route 216', 'Mt. Coronet 1F from Exterior', 'Mt. Coronet B1F',
        'Mt. Coronet 2F', 'Mt. Coronet 3F', 'Mt. Coronet 4F', 'Mt. Coronet 4F Small Room', 'Mt. Coronet 5F', 'Mt. Coronet 6F',
        'Mt. Coronet Exterior Snowfall', 'Mt. Coronet Exterior Blizzard'],
      subNames: { 'Mt. Coronet 1F from Exterior': '1F (from outside)', 'Mt. Coronet 4F Small Room': '4F small room', 'Mt. Coronet Exterior Snowfall': 'Outside (snowfall)', 'Mt. Coronet Exterior Blizzard': 'Outside (blizzard)' } },
    { kind: 'spot', id: 'spear-pillar', name: 'Spear Pillar', x: 612, y: 350, side: 'right', areas: ['Spear Pillar Area'],
      note: 'The summit of Mt. Coronet. Diamond / Pearl: Dialga or Palkia, in the story. Platinum: Dialga and Palkia return after the Hall of Fame, with the Adamant and Lustrous Orbs.' },
    { kind: 'spot', id: 'hall-of-origin', name: 'Hall of Origin', x: 612, y: 305, side: 'right', areas: ['Sinnoh Hall of Origin 1 Area'], event: BOTH,
      note: 'Arceus. Above the Spear Pillar, reached with the Azure Flute, an event item.' },
    { kind: 'spot', id: 'lake-acuity', name: 'Lake Acuity', x: 590, y: 50, side: 'right', areas: ['Lake Acuity Area', 'Lake Acuity Cavern'],
      subNames: { 'Lake Acuity Area': 'Lake' } },
    { kind: 'spot', id: 'acuity-lakefront', name: 'Acuity Lakefront', x: 490, y: 88, side: 'right', areas: ['Acuity Lakefront Area'] },
    { kind: 'spot', id: 'snowpoint-temple', name: 'Snowpoint Temple', x: 380, y: 40, side: 'right', post: BOTH,
      areas: ['Snowpoint Temple 1F', 'Snowpoint Temple B1F', 'Snowpoint Temple B2F', 'Snowpoint Temple B3F', 'Snowpoint Temple B4F', 'Snowpoint Temple B5F'],
      note: 'Opens after the Hall of Fame. Regigigas sleeps at the bottom.' },
    { kind: 'spot', id: 'lost-tower', name: 'Lost Tower', x: 918, y: 375, side: 'right', areas: ['Lost Tower 1F', 'Lost Tower 2F', 'Lost Tower 3F', 'Lost Tower 4F', 'Lost Tower 5F'] },
    { kind: 'spot', id: 'solaceon-ruins', name: 'Solaceon Ruins', x: 865, y: 378, side: 'left',
      areas: ['Solaceon Ruins 1F', 'Solaceon Ruins 2F', 'Solaceon Ruins B1F A', 'Solaceon Ruins B1F B', 'Solaceon Ruins B1F C', 'Solaceon Ruins B2F A',
        'Solaceon Ruins B2F B', 'Solaceon Ruins B2F C', 'Solaceon Ruins B3F A', 'Solaceon Ruins B3F B', 'Solaceon Ruins B3F C', 'Solaceon Ruins B3F D',
        'Solaceon Ruins B3F E', 'Solaceon Ruins B4F A', 'Solaceon Ruins B4F B', 'Solaceon Ruins B4F C', 'Solaceon Ruins B4F D', 'Solaceon Ruins B5F'] },
    { kind: 'spot', id: 'trophy-garden', name: 'Trophy Garden', x: 765, y: 510, side: 'left', areas: ['Trophy Garden Area'],
      note: 'Behind the Pokémon Mansion. The daily Pokémon the owner mentions come with the National Pokédex.' },
    { kind: 'spot', id: 'great-marsh', name: 'Great Marsh', x: 920, y: 625, side: 'below',
      areas: ['Great Marsh Area 1', 'Great Marsh Area 2', 'Great Marsh Area 3', 'Great Marsh Area 4', 'Great Marsh Area 5', 'Great Marsh Area 6'],
      note: 'The Safari Zone. Its daily Pokémon (seen through the binoculars) change with the National Pokédex.' },
    { kind: 'spot', id: 'ruin-maniac-cave', name: 'Ruin Maniac Cave', x: 1037, y: 290, side: 'left',
      areas: ['Ruin Maniac Cave 0 9 Different Unown Caught', 'Ruin Maniac Cave 10 25 Different Unown Caught', 'Maniac Tunnel 26 Plus Different Unown Caught'],
      subNames: {
        'Ruin Maniac Cave 0 9 Different Unown Caught': 'Under 10 Unown caught', 'Ruin Maniac Cave 10 25 Different Unown Caught': '10 to 25 Unown caught',
        'Maniac Tunnel 26 Plus Different Unown Caught': 'Maniac Tunnel (26 Unown caught)',
      } },
    { kind: 'spot', id: 'lake-valor', name: 'Lake Valor', x: 990, y: 440, side: 'left', areas: ['Lake Valor Area', 'Lake Valor Cavern'],
      subNames: { 'Lake Valor Area': 'Lake' } },
    { kind: 'spot', id: 'sendoff-spring', name: 'Sendoff Spring', x: 1100, y: 300, side: 'right', areas: ['Sendoff Spring Area'], post: [DP],
      note: 'Off Route 214 by the Spring Path. Diamond / Pearl: opens with the National Pokédex. Platinum: part of the story.' },
    { kind: 'spot', id: 'turnback-cave', name: 'Turnback Cave', x: 1100, y: 350, side: 'right', post: [DP],
      areas: ['Turnback Cave Before Pillar 1', 'Turnback Cave Pillar 1', 'Turnback Cave Between Pillars 1 and 2', 'Turnback Cave Pillar 2',
        'Turnback Cave Between Pillars 2 and 3', 'Turnback Cave Pillar 3', 'Turnback Cave After Pillar 3'],
      note: 'Beyond Sendoff Spring. Diamond / Pearl: opens with the National Pokédex.' },
    { kind: 'spot', id: 'victory-road', name: 'Victory Road', x: 1215, y: 470, side: 'below',
      areas: ['Sinnoh Victory Road 1F', 'Sinnoh Victory Road 2F', 'Sinnoh Victory Road B1F', 'Sinnoh Victory Road Inside', 'Sinnoh Victory Road Inside B1F', 'Sinnoh Victory Road Inside Exit'],
      subNames: { 'Sinnoh Victory Road Inside': 'Back', 'Sinnoh Victory Road Inside B1F': 'Back, B1F', 'Sinnoh Victory Road Inside Exit': 'Back, exit' } },
    { kind: 'spot', id: 'flower-paradise', name: 'Flower Paradise', x: 1240, y: 236, side: 'left', areas: ['Flower Paradise Area'], event: BOTH,
      note: 'Shaymin. Beyond Route 224, reached with Oak’s Letter, an event item.' },
    { kind: 'spot', id: 'newmoon-island', name: 'Newmoon Island', x: 45, y: 160, side: 'right', areas: ['Newmoon Island Area'], event: BOTH,
      note: 'Darkrai. Reached from Canalave with the Member Card, an event item.' },
    { kind: 'spot', id: 'stark-mountain', name: 'Stark Mountain', x: 1240, y: 95, side: 'below', post: BOTH,
      areas: ['Stark Mountain Area', 'Stark Mountain Entrance', 'Stark Mountain Inside', 'Stark Mountain Heatran Chamber'],
      subNames: { 'Stark Mountain Area': 'Outside', 'Stark Mountain Heatran Chamber': 'Heatran’s chamber' },
      note: 'In the Battle Zone, after the Hall of Fame. Heatran waits in its chamber once you have the National Pokédex.' },

    // ---- Not on the map
    { kind: 'elsewhere', id: 'roaming', name: 'Roaming Sinnoh', areas: ['Roaming Sinnoh Area'],
      note: 'Mesprit roams after Team Galactic leaves Mt. Coronet. Cresselia roams after you meet it on Fullmoon Island, which opens with the National Pokédex; in Platinum, so do Articuno, Zapdos and Moltres once Professor Oak mentions them.' },
    { kind: 'elsewhere', id: 'distortion-world', name: 'Distortion World', areas: ['Distortion World Area'], games: [PT],
      note: 'Giratina (Origin Forme), reached through Sendoff Spring in the story (Platinum only).' },
    { kind: 'elsewhere', id: 'pokemon-ranger', name: 'Pokémon Ranger (other games)', areas: ['Sinnoh Poké Mart Area'], event: BOTH,
      note: 'The Manaphy Egg, sent from Pokémon Ranger, not found in Sinnoh.' },
  ],
  laterRows: [
    // Cresselia: Fullmoon Island opens with the National Pokédex.
    { game: DP, area: 'Roaming Sinnoh Area', species: ['cresselia'], stage: 'post' },
    { game: PT, area: 'Roaming Sinnoh Area', species: ['cresselia', 'articuno', 'zapdos', 'moltres'], stage: 'post' },
  ],
  sources: 'Places after the Hall of Fame and event places: Bulbapedia and Serebii. Poké Radar and dual-slot (GBA cartridge) rows are conditions, shown on each row.',
};

// ---- Brilliant Diamond / Shining Pearl: the same Sinnoh, PokemonDB's area
// names. Places take BDSP's names next to Diamond / Pearl's; stages follow
// Diamond / Pearl's, plus Fullmoon Island, the Grand Underground's caverns,
// and the National Dex parts of Victory Road and the Trophy Garden.
const BD = 'brilliant-diamond-shining-pearl';
const nums = (base: string, ...parts: string[]) => [base, ...parts.map((p) => `${base} ${p}`)];
const BDSP: Record<string, string[]> = {
  twinleaf: ['Twinleaf Town'], canalave: ['Canalave City'], oreburgh: ['Oreburgh City'], floaroma: ['Floaroma Town'],
  eterna: ['Eterna City'], hearthome: ['Hearthome City'], celestic: ['Celestic Town'], pastoria: ['Pastoria City'],
  sunyshore: ['Sunyshore City'], snowpoint: ['Snowpoint City'], 'pokemon-league': ['Pokémon League'],
  'resort-area': ['Resort Area'], 'valor-lakefront': ['Valor Lakefront'],
  'route-204': ['Route 204 North', 'Route 204 South'], 'route-205': nums('Route 205', 'North', 'South'),
  'route-210': nums('Route 210', 'North', 'South'), 'route-211': nums('Route 211', 'East', 'West'),
  'route-212': nums('Route 212', 'North', 'South'),
  'lake-verity': ['Lake Verity'], 'oreburgh-gate': ['Oreburgh Gate 1F', 'Oreburgh Gate B1F'],
  'oreburgh-mine': ['Oreburgh Mine 1F', 'Oreburgh Mine B1F'], 'ravaged-path': ['Ravaged Path'],
  'floaroma-meadow': ['Floaroma Meadow'], 'valley-windworks': ['Valley Windworks'], 'fuego-ironworks': ['Fuego Ironworks'],
  'eterna-forest': ['Eterna Forest'], 'old-chateau': nums('Old Chateau', '2F Room 2', '2F Room 4'),
  'wayward-cave': ['Wayward Cave 1F', 'Wayward Cave B1F'],
  'iron-island': nums('Iron Island', '1F', 'B1F Left Cave', 'B1F Right Cave', 'B2F Left Cave', 'B2F Right Cave', 'B3F', 'Outside'),
  'mt-coronet': nums('Mt. Coronet', '2F', '3F', '4F', '5F', '6F', '7F', 'B1F', 'Route 207 Entrance', 'Route 211 Entrance', 'Route 216 Entrance', 'Summit', 'Top Cave'),
  'spear-pillar': ['Spear Pillar'], 'lake-acuity': ['Lake Acuity'], 'acuity-lakefront': ['Acuity Lakefront'],
  'snowpoint-temple': nums('Snowpoint Temple', '1F', 'B1F', 'B2F', 'B3F', 'B4F', 'B5F'),
  'lost-tower': ['1F', '2F', '3F', '4F', '5F'].map((f) => `Lost Tower ${f}`),
  'solaceon-ruins': ['Corridor 1/Side Chambers', 'Corridor 2', 'Corridor 3', 'Corridor 4', 'Corridor 5', 'Corridor 6', 'Corridor 7', 'Maniac Tunnel entrance'].map((c) => `Solaceon Ruins ${c}`),
  'ruin-maniac-cave': ['Ruin Maniac Tunnel'], 'trophy-garden': ['Trophy Garden'],
  'great-marsh': nums('Great Marsh', ...[1, 2, 3, 4, 5, 6].map((n) => `Area ${n}`)), 'lake-valor': ['Lake Valor'],
  'sendoff-spring': ['Sendoff Spring'], 'turnback-cave': nums('Turnback Cave', 'Section 1', 'Section 2', 'Section 3'),
  'victory-road': ['Victory Road 1F', 'Victory Road 2F', 'Victory Road B1F', 'Victory Road Nat Dex Area', 'Victory Road Nat Dex Area B1F'],
  'flower-paradise': ['Flower Paradise'], 'newmoon-island': ['Newmoon Island'],
  'stark-mountain': nums('Stark Mountain', 'Entrance', 'Interior', 'Outside'),
};
for (let n = 201; n <= 230; n++) if (![204, 205, 210, 211, 212].includes(n)) BDSP[`route-${n}`] = [`Route ${n}`];
const SUB: Record<string, string> = {
  'Victory Road Nat Dex Area': 'Back (National Dex)', 'Victory Road Nat Dex Area B1F': 'Back B1F (National Dex)',
  'Solaceon Ruins Maniac Tunnel entrance': 'Maniac Tunnel entrance',
};
SINNOH.games.push(BD);
for (const p of SINNOH.places) {
  const add = (BDSP[p.id] ?? []).filter((a) => !p.areas.includes(a));
  p.areas.push(...add);
  for (const a of add) if (SUB[a]) p.subNames = { ...p.subNames, [a]: SUB[a] };
  if (p.games) continue; // Platinum's Distortion World isn't in BDSP
  if (p.post?.includes(DP) || p.id === 'trophy-garden') p.post = [...(p.post ?? []), BD];
  if (p.event?.includes(DP)) p.event = [...p.event, BD];
}
SINNOH.land.push({ points: [[25, 88], [92, 88], [92, 130], [25, 130]], games: [BD] });
SINNOH.places.push(
  { kind: 'spot', id: 'fullmoon-island', name: 'Fullmoon Island', x: 45, y: 110, side: 'right', areas: ['Fullmoon Island'], games: [BD], post: [BD],
    note: 'Cresselia, once you have the National Pokédex.' },
  { kind: 'elsewhere', id: 'grand-underground', name: 'Grand Underground', games: [BD],
    areas: ['Big Bluff Cavern', 'Bogsunk Cavern', 'Dazzling Cave', 'Fountainspring Cave', 'Glacial Cavern', 'Grassland Cave', 'Icy Cave',
      'Riverbank Cave', 'Rocky Cave', 'Sandsear Cave', 'Spacious Cave', 'Stargleam Cavern', 'Still-Water Cavern', 'Sunlit Cavern',
      'Swampy Cave', 'Typhlo Cavern', 'Volcanic Cave', 'Whiteout Cave'],
    note: 'The caverns under Sinnoh, reached with the Explorer Kit. Which Pokémon appear grows with your badges and the National Pokédex.' },
);
SINNOH.laterRows!.push(
  { game: BD, area: 'Victory Road Nat Dex Area', stage: 'post' },
  { game: BD, area: 'Victory Road Nat Dex Area B1F', stage: 'post' },
  // Mew and Jirachi are gifts for players with Let's Go or Sword / Shield save data.
  { game: BD, area: 'Floaroma Town', species: ['mew', 'jirachi'], stage: 'event' },
);
SINNOH.sources += ' Brilliant Diamond / Shining Pearl: PokemonDB, with Diamond / Pearl’s stages.';
