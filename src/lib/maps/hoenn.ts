// Hoenn for Ruby / Sapphire, Emerald and Omega Ruby / Alpha Sapphire: an original schematic, laid out
// like the region (west: Littleroot to Rustboro; centre: Mauville and the
// desert; north-east: Fortree to Lilycove; the sea and its islands south and
// east). Coordinates are in a 1200 × 800 box.
//
// Post-game and event places follow Bulbapedia and Serebii. Places only in
// some of the games say so (`games`): ORAS has Sea Mauville where the
// Abandoned Ship was, the Battle Resort where the Battle Frontier was, and
// Mirage spots reached by soaring instead of Mirage Island.
import type { Place, RegionMap } from './types.ts';

const RS = 'ruby-sapphire';
const E = 'emerald';
const ORAS = 'omega-ruby-alpha-sapphire';
const BOTH = [RS, E];
const r = (n: number) => `Hoenn Route ${n} Area`;
const under = (n: number) => `Hoenn Route ${n} Underwater`;

// ORAS's Mirage spots, as PokeAPI names them, by kind ("Cave North of Fallarbor").
const MIRAGE: Record<string, string[]> = {
  Cave: ['North of Fallarbor', 'North of Fortree', 'North of Route 124', 'North of Route 132', 'South East of Route 129',
    'South of Pacifidlog', 'South of Route 107', 'West of Rustburo'],
  Forest: ['East of Mossdeep', 'North of Lilycove', 'North of Route 124', 'South of Route 109', 'South of Route 111',
    'South of Route 132', 'West of Route 105', 'West of Route 114'],
  Island: ['East of Shoal Cave', 'Route 114', 'Route 124', 'Route 132', 'South of Pacifidlog', 'South of Route 134',
    'West of Dewford Town', 'West of Route 104'],
  Mountain: ['East of Mossdeep', 'North East of Route 125', 'North of Lilycove', 'North of Mossdeep', 'South East of Route 129',
    'South of Route 129', 'South of Route 131', 'West of Route 104'],
};
const mirage = (kind: string, plural: string): Place => {
  const areas = MIRAGE[kind].map((w) => `Mirage Spot ${kind} ${w}`);
  // "Route 114" -> "Over Route 114"; PokeAPI's "Rustburo" -> "Rustboro".
  const label = (w: string) => (w.startsWith('Route') ? `Over ${w}` : w).replace('Rustburo', 'Rustboro').replace('North East', 'North-east').replace('South East', 'South-east');
  return {
    kind: 'elsewhere', id: `mirage-${plural.toLowerCase()}`, name: `Mirage ${plural}`, games: [ORAS], areas,
    subNames: Object.fromEntries(MIRAGE[kind].map((w, i) => [areas[i], label(w)])),
    note: 'Found by soaring on Latios or Latias (the Eon Flute, after Primal Groudon / Kyogre); one Mirage spot appears each day.',
  };
};

export const HOENN: RegionMap = {
  slug: 'hoenn',
  name: 'Hoenn',
  games: [RS, E, ORAS],
  width: 1200,
  height: 800,
  view: [0, 85, 1200, 715],
  land: [
    // Mainland: west coast to Lilycove, south to Littleroot and Slateport.
    [[20, 120], [700, 105], [840, 130], [1020, 250], [1025, 345], [905, 350], [905, 485], [560, 490],
      [520, 600], [505, 655], [440, 655], [440, 500], [295, 505], [295, 675], [120, 675], [95, 600], [20, 590]],
    // Dewford island.
    [[135, 700], [215, 695], [220, 770], [140, 772]],
    // Mossdeep island.
    [[1045, 405], [1150, 400], [1160, 470], [1050, 478]],
    // Sootopolis (the crater) and Ever Grande.
    [[920, 500], [1000, 498], [1005, 575], [925, 578]],
    [[1100, 615], [1175, 612], [1180, 700], [1105, 702]],
    // Pacifidlog's rafts.
    [[660, 665], [720, 665], [720, 700], [660, 700]],
  ],
  places: [
    // ---- Towns and cities
    { kind: 'town', id: 'littleroot', name: 'Littleroot Town', x: 222, y: 642, areas: ['Littleroot Town Area'] },
    { kind: 'town', id: 'oldale', name: 'Oldale Town', x: 222, y: 560, w: 84, areas: [] },
    { kind: 'town', id: 'petalburg', name: 'Petalburg City', x: 72, y: 560, w: 96, areas: ['Petalburg City Area'] },
    { kind: 'town', id: 'rustboro', name: 'Rustboro City', x: 75, y: 330, areas: ['Rustboro City Area'] },
    { kind: 'town', id: 'dewford', name: 'Dewford Town', x: 178, y: 745, areas: ['Dewford Town Area'] },
    { kind: 'town', id: 'slateport', name: 'Slateport City', x: 480, y: 620, areas: ['Slateport City Area', 'Slateport City Contest Hall'] },
    { kind: 'town', id: 'mauville', name: 'Mauville City', x: 480, y: 440, areas: [] },
    { kind: 'town', id: 'verdanturf', name: 'Verdanturf Town', x: 320, y: 440, w: 96, areas: ['Verdanturf Town Contest Hall'] },
    { kind: 'town', id: 'lavaridge', name: 'Lavaridge Town', x: 360, y: 380, w: 92, areas: ['Lavaridge Town Area'] },
    { kind: 'town', id: 'fallarbor', name: 'Fallarbor Town', x: 250, y: 200, w: 92, areas: ['Fallarbor Town Contest Hall'] },
    { kind: 'town', id: 'fortree', name: 'Fortree City', x: 660, y: 170, areas: ['Fortree City Area'] },
    { kind: 'town', id: 'lilycove', name: 'Lilycove City', x: 975, y: 300, areas: ['Lilycove City Area', 'Lilycove City Contest Hall'] },
    { kind: 'town', id: 'mossdeep', name: 'Mossdeep City', x: 1100, y: 440, areas: ['Mossdeep City Area', "Mossdeep City Steven's House", 'Mossdeep Space Center Area'] },
    { kind: 'town', id: 'sootopolis', name: 'Sootopolis City', x: 962, y: 525, w: 92, areas: ['Sootopolis City Area'] },
    { kind: 'town', id: 'pacifidlog', name: 'Pacifidlog Town', x: 690, y: 682, w: 92, areas: ['Pacifidlog Town Area'] },
    { kind: 'town', id: 'ever-grande', name: 'Ever Grande City', x: 1140, y: 680, w: 92, areas: ['Ever Grande City Area'] },

    // ---- Land routes
    { kind: 'route', id: 'route-101', name: 'Route 101', points: [[222, 627], [222, 575]], areas: [r(101)] },
    { kind: 'route', id: 'route-102', name: 'Route 102', points: [[180, 560], [120, 560]], areas: [r(102)] },
    { kind: 'route', id: 'route-103', name: 'Route 103', points: [[222, 545], [222, 495], [330, 495]], areas: [r(103)] },
    { kind: 'route', id: 'route-104', name: 'Route 104', points: [[42, 560], [35, 560], [35, 345], [40, 335]],
      areas: [r(104), 'Hoenn Route 104 North', 'Hoenn Route 104 South'] },
    { kind: 'route', id: 'route-110', name: 'Route 110', points: [[480, 607], [480, 453]], areas: [r(110)] },
    { kind: 'route', id: 'route-111', name: 'Route 111', points: [[480, 427], [480, 212]], areas: [r(111)] },
    { kind: 'route', id: 'route-112', name: 'Route 112', points: [[480, 340], [400, 340], [380, 366]], areas: [r(112)] },
    { kind: 'route', id: 'route-113', name: 'Route 113', points: [[480, 200], [296, 200]], areas: [r(113)] },
    { kind: 'route', id: 'route-114', name: 'Route 114', points: [[204, 200], [110, 178], [96, 160]], areas: [r(114)] },
    { kind: 'route', id: 'route-115', name: 'Route 115', points: [[75, 317], [75, 190]], areas: [r(115)] },
    { kind: 'route', id: 'route-116', name: 'Route 116', points: [[115, 330], [250, 330], [265, 360]], areas: [r(116)] },
    { kind: 'route', id: 'route-117', name: 'Route 117', points: [[368, 440], [442, 440]], areas: [r(117)] },
    { kind: 'route', id: 'route-118', name: 'Route 118', points: [[518, 440], [640, 440]], areas: [r(118)] },
    { kind: 'route', id: 'route-119', name: 'Route 119', points: [[640, 440], [640, 183]], areas: [r(119)] },
    { kind: 'route', id: 'route-120', name: 'Route 120', points: [[700, 170], [800, 170], [800, 300]], areas: [r(120)] },
    { kind: 'route', id: 'route-121', name: 'Route 121', points: [[800, 300], [935, 300]], areas: [r(121)] },
    { kind: 'route', id: 'route-123', name: 'Route 123', points: [[880, 445], [880, 470], [660, 470], [640, 440]], areas: [r(123)] },

    // ---- Sea routes
    { kind: 'route', id: 'route-105', name: 'Route 105', sea: true, points: [[35, 575], [35, 700]], areas: [r(105)] },
    { kind: 'route', id: 'route-106', name: 'Route 106', sea: true, points: [[35, 700], [45, 735], [136, 742]], areas: [r(106)] },
    { kind: 'route', id: 'route-107', name: 'Route 107', sea: true, points: [[220, 745], [310, 745]], areas: [r(107), under(107)] },
    { kind: 'route', id: 'route-108', name: 'Route 108', sea: true, points: [[310, 745], [420, 745]], areas: [r(108)] },
    { kind: 'route', id: 'route-109', name: 'Route 109', sea: true, points: [[420, 745], [470, 720], [480, 633]], areas: [r(109)] },
    { kind: 'route', id: 'route-122', name: 'Route 122', sea: true, points: [[880, 300], [880, 445]], areas: [r(122)] },
    { kind: 'route', id: 'route-124', name: 'Route 124', sea: true, points: [[1015, 300], [1060, 300], [1085, 427]], areas: [r(124), under(124)] },
    { kind: 'route', id: 'route-125', name: 'Route 125', sea: true, points: [[1120, 427], [1130, 360]], areas: [r(125)] },
    { kind: 'route', id: 'route-126', name: 'Route 126', sea: true, points: [[1060, 450], [1020, 470], [1010, 520]], areas: [r(126), under(126)] },
    { kind: 'route', id: 'route-127', name: 'Route 127', sea: true, points: [[1100, 453], [1095, 590]], areas: [r(127)] },
    { kind: 'route', id: 'route-128', name: 'Route 128', sea: true, points: [[1095, 590], [1000, 625], [985, 640]], areas: [r(128), under(128)] },
    { kind: 'route', id: 'route-129', name: 'Route 129', sea: true, points: [[985, 640], [880, 682]], areas: [r(129), under(129)] },
    { kind: 'route', id: 'route-130', name: 'Route 130', sea: true, points: [[880, 682], [800, 682]], areas: [r(130), under(130)] },
    { kind: 'route', id: 'route-131', name: 'Route 131', sea: true, points: [[800, 682], [736, 682]], areas: [r(131)] },
    { kind: 'route', id: 'route-132', name: 'Route 132', sea: true, points: [[644, 682], [598, 682]], areas: [r(132)] },
    { kind: 'route', id: 'route-133', name: 'Route 133', sea: true, points: [[598, 682], [550, 682]], areas: [r(133)] },
    { kind: 'route', id: 'route-134', name: 'Route 134', sea: true, points: [[550, 682], [500, 682], [484, 635]], areas: [r(134)] },

    // ---- Caves, buildings and landmarks
    { kind: 'spot', id: 'petalburg-woods', name: 'Petalburg Woods', x: 62, y: 410, side: 'right', areas: ['Petalburg Woods Area'] },
    { kind: 'spot', id: 'rusturf-tunnel', name: 'Rusturf Tunnel', x: 270, y: 385, side: 'left', areas: ['Rusturf Tunnel Area'] },
    { kind: 'spot', id: 'granite-cave', name: 'Granite Cave', x: 150, y: 712, side: 'left',
      areas: ['Granite Cave 1F', 'Granite Cave 1fsmall Room', 'Granite Cave B1F', 'Granite Cave B2F'] },
    { kind: 'spot', id: 'island-cave', name: 'Island Cave', x: 60, y: 650, side: 'right', areas: ['Island Cave Area'],
      note: 'Regice. Opened with the Braille puzzle, after you have Wailord and Relicanth.' },
    { kind: 'spot', id: 'abandoned-ship', name: 'Abandoned Ship', x: 365, y: 765, side: 'below', areas: ['Abandoned Ship Area'], games: BOTH },
    { kind: 'spot', id: 'sea-mauville', name: 'Sea Mauville', x: 365, y: 765, side: 'below', areas: ['Sea Mauville Area', 'Sea Mauville Inside'],
      games: [ORAS], note: 'Where the Abandoned Ship is in Ruby / Sapphire and Emerald. Ho-Oh or Lugia and Spiritomb wait inside after Primal Groudon / Kyogre.' },
    { kind: 'spot', id: 'new-mauville', name: 'New Mauville', x: 530, y: 545, side: 'right', areas: ['New Mauville Area', 'New Mauville Entrance'] },
    { kind: 'spot', id: 'altering-cave', name: 'Altering Cave', x: 300, y: 520, side: 'right', areas: ['Hoenn Altering Cave Area'], games: BOTH },
    { kind: 'spot', id: 'meteor-falls', name: 'Meteor Falls', x: 85, y: 150, side: 'right',
      areas: ['Meteor Falls Area', 'Meteor Falls B1F', 'Meteor Falls Back', 'Meteor Falls Backsmall Room'] },
    { kind: 'spot', id: 'desert-underpass', name: 'Desert Underpass', x: 165, y: 240, side: 'right', areas: ['Desert Underpass Area'], post: [E], games: BOTH,
      note: 'Past the Fossil Maniac’s house on Route 114, after the Hall of Fame.' },
    { kind: 'spot', id: 'fiery-path', name: 'Fiery Path', x: 440, y: 290, side: 'left', areas: ['Fiery Path Area'] },
    { kind: 'spot', id: 'jagged-pass', name: 'Jagged Pass', x: 345, y: 312, side: 'left', areas: ['Jagged Pass Area'] },
    { kind: 'spot', id: 'magma-hideout', name: 'Magma Hideout', x: 335, y: 268, side: 'left', areas: ['Magma Hideout Area', 'Team Magma Hideout Area'] },
    { kind: 'spot', id: 'desert-ruins', name: 'Desert Ruins', x: 510, y: 290, side: 'right', areas: ['Desert Ruins Area'],
      note: 'Regirock. Opened with the Braille puzzle, after you have Wailord and Relicanth.' },
    { kind: 'spot', id: 'mirage-tower', name: 'Mirage Tower', x: 510, y: 245, side: 'right', areas: ['Mirage Tower Area'], games: BOTH },
    { kind: 'spot', id: 'weather-institute', name: 'Weather Institute', x: 660, y: 365, side: 'right', areas: ['Hoenn Route 119 Weather Institute'] },
    { kind: 'spot', id: 'ancient-tomb', name: 'Ancient Tomb', x: 760, y: 235, side: 'left', areas: ['Ancient Tomb Area'],
      note: 'Registeel. Opened with the Braille puzzle, after you have Wailord and Relicanth.' },
    { kind: 'spot', id: 'safari-zone', name: 'Safari Zone', x: 880, y: 240, side: 'above',
      areas: ['Hoenn Safari Zone Sw', 'Hoenn Safari Zone Se', 'Hoenn Safari Zone Nwmach Bike Area', 'Hoenn Safari Zone Neacro Bike Area', 'Hoenn Safari Zone Area'],
      subNames: {
        'Hoenn Safari Zone Sw': 'South-west', 'Hoenn Safari Zone Se': 'South-east',
        'Hoenn Safari Zone Nwmach Bike Area': 'North-west (Mach Bike)', 'Hoenn Safari Zone Neacro Bike Area': 'North-east (Acro Bike)',
      } },
    { kind: 'spot', id: 'safari-zone-extension', name: 'Safari Zone extension', x: 930, y: 205, side: 'above', post: [E], games: BOTH,
      areas: ['Hoenn Safari Zone Expansion North', 'Hoenn Safari Zone Expansion South'],
      subNames: { 'Hoenn Safari Zone Expansion North': 'North', 'Hoenn Safari Zone Expansion South': 'South' },
      note: 'Opens after the Hall of Fame (Emerald).' },
    { kind: 'spot', id: 'mt-pyre', name: 'Mt. Pyre', x: 915, y: 395, side: 'right',
      areas: ['Mt. Pyre 1F', 'Mt. Pyre 2F', 'Mt. Pyre 3F', 'Mt. Pyre 4F', 'Mt. Pyre 5F', 'Mt. Pyre 6F', 'Mt. Pyre Outside', 'Mt. Pyre Summit'] },
    { kind: 'spot', id: 'aqua-hideout', name: 'Team Aqua Hideout', x: 1000, y: 262, side: 'right', areas: ['Team Aqua Hideout Area'] },
    { kind: 'spot', id: 'shoal-cave', name: 'Shoal Cave', x: 1140, y: 345, side: 'above',
      areas: ['Shoal Cave High Tide', 'Shoal Cave Low Tide', 'Shoal Cave B1F', 'Shoal Cave B2F', 'Shoal Cave B3F', 'Shoal Cave Area'] },
    { kind: 'spot', id: 'cave-of-origin', name: 'Cave of Origin', x: 962, y: 560, side: 'below',
      areas: ['Cave of Origin Entrance', 'Cave of Origin 1F', 'Cave of Origin B1F', 'Cave of Origin B2F', 'Cave of Origin B3F', 'Cave of Origin B4F', 'Cave of Origin Area'] },
    { kind: 'spot', id: 'seafloor-cavern', name: 'Seafloor Cavern', x: 1025, y: 655, side: 'below', areas: ['Seafloor Cavern Area'] },
    { kind: 'spot', id: 'victory-road', name: 'Victory Road', x: 1150, y: 632, side: 'left',
      areas: ['Hoenn Victory Road 1F', 'Hoenn Victory Road B1F', 'Hoenn Victory Road B2F', 'Hoenn Victory Road Area'] },
    { kind: 'spot', id: 'sky-pillar', name: 'Sky Pillar', x: 775, y: 645, side: 'above', post: [RS, ORAS],
      areas: ['Sky Pillar 1F', 'Sky Pillar 3F', 'Sky Pillar 5F', 'Sky Pillar Apex', 'Sky Pillar Area'],
      note: 'Ruby / Sapphire: opens after the Hall of Fame. Emerald: part of the story. Omega Ruby / Alpha Sapphire: the Delta Episode, after the Hall of Fame (Rayquaza, then Deoxys).' },
    { kind: 'spot', id: 'mirage-island', name: 'Mirage Island', x: 825, y: 715, side: 'below', areas: ['Mirage Island Area'], games: BOTH,
      note: 'Appears on Route 130 only on days its number matches a Pokémon in your party.' },
    { kind: 'spot', id: 'battle-frontier', name: 'Battle Frontier', x: 740, y: 765, side: 'left', areas: ['Hoenn Battle Frontier Area'], post: [E], games: BOTH,
      note: 'Reached by the S.S. Tidal after the Hall of Fame (Emerald).' },
    { kind: 'spot', id: 'artisan-cave', name: 'Artisan Cave', x: 770, y: 765, side: 'right', areas: ['Artisan Cave Area'], post: [E], games: BOTH,
      note: 'Inside the Battle Frontier (Emerald).' },
    { kind: 'spot', id: 'southern-island', name: 'Southern Island', x: 585, y: 765, side: 'left', areas: ['Southern Island Area'], event: BOTH,
      note: 'Ruby / Sapphire and Emerald: reached with the Eon Ticket, an event item. Omega Ruby / Alpha Sapphire: Latias or Latios joins you in the story; the other one needs the Eon Ticket.' },
    { kind: 'spot', id: 'battle-resort', name: 'Battle Resort', x: 740, y: 765, side: 'left', areas: ['Battle Resort Area'], games: [ORAS], post: [ORAS],
      note: 'Where the Battle Frontier is in Emerald. Reached by boat after the Delta Episode.' },
    { kind: 'spot', id: 'scorched-slab', name: 'Scorched Slab', x: 815, y: 195, side: 'right', games: [ORAS],
      areas: ['Scorched Slab 1F', 'Scorched Slab B1F', 'Scorched Slab B2F', 'Scorched Slab B3F'],
      note: 'A cave on Route 120, reached with Dive. Heatran appears after Primal Groudon / Kyogre.' },
    { kind: 'spot', id: 'sealed-chamber', name: 'Sealed Chamber', x: 530, y: 705, side: 'right', games: [ORAS], areas: ['Sealed Chamber Area'],
      note: 'Under Route 134, reached with Dive.' },

    // ---- Not on the map
    { kind: 'elsewhere', id: 'roaming', name: 'Roaming Hoenn', areas: ['Roaming Hoenn Area'], post: BOTH, games: BOTH,
      note: 'Latias or Latios roams the routes after the Hall of Fame (which one depends on the version, or in Emerald on a choice you make on TV).' },
    { kind: 'elsewhere', id: 'terra-cave', games: BOTH, name: 'Terra Cave', areas: ['Terra Cave Area'], post: [E],
      note: 'Groudon. Its entrance moves between routes; the Weather Institute says where. After the Hall of Fame (Emerald).' },
    { kind: 'elsewhere', id: 'marine-cave', games: BOTH, name: 'Marine Cave', areas: ['Marine Cave Area'], post: [E],
      note: 'Kyogre. Its entrance moves between sea routes; the Weather Institute says where. After the Hall of Fame (Emerald).' },
    { kind: 'elsewhere', id: 'birth-island', games: BOTH, name: 'Birth Island', areas: ['Birth Island Area'], event: [E], note: 'Deoxys. Reached with the Aurora Ticket, an event item.' },
    { kind: 'elsewhere', id: 'navel-rock', games: BOTH, name: 'Navel Rock', areas: ['Navel Rock Area'], event: [E], note: 'Ho-Oh and Lugia. Reached with the Mystic Ticket, an event item.' },
    { kind: 'elsewhere', id: 'faraway-island', games: BOTH, name: 'Faraway Island', areas: ['Faraway Island Area'], event: [E], note: 'Mew. Reached with the Old Sea Map, an event item.' },
    { kind: 'elsewhere', id: 'pokemon-center', games: BOTH, name: 'Pokémon Center (other games)', areas: ['Hoenn Pokémon Center Area'], event: BOTH,
      note: 'Received from another game (the Colosseum bonus disc, Pokémon Channel), not found in Hoenn.' },

    // ---- Omega Ruby / Alpha Sapphire: soaring in the sky
    { kind: 'elsewhere', id: 'soaring', name: 'Soaring in the sky', games: [ORAS], areas: ['Soaring in the Sky Area'],
      note: 'Legendary Pokémon met while soaring, each with a Pokémon you must bring (Castform, the lake trio, Dialga or Palkia...).' },
    mirage('Cave', 'caves'), mirage('Forest', 'forests'), mirage('Island', 'islands'), mirage('Mountain', 'mountains'),
    { kind: 'elsewhere', id: 'crescent-isle', name: 'Crescent Isle', games: [ORAS], areas: ['Crescent Isle Area'],
      note: 'Cresselia. A rare Mirage spot south-east of Route 129.' },
    { kind: 'elsewhere', id: 'nameless-cavern', name: 'Nameless Cavern', games: [ORAS], areas: ['Nameless Cavern Area'],
      note: 'Uxie, Mesprit and Azelf, by time of day. A Mirage spot near Sootopolis.' },
    { kind: 'elsewhere', id: 'pathless-plain', name: 'Pathless Plain', games: [ORAS], areas: ['Pathless Plain Area'],
      note: 'Cobalion, Terrakion and Virizion, by day of the week. A Mirage spot near Pacifidlog.' },
    { kind: 'elsewhere', id: 'trackless-forest', name: 'Trackless Forest', games: [ORAS], areas: ['Trackless Forest Area'],
      note: 'Raikou, Entei and Suicune, by the minute of the hour, with Ho-Oh or Lugia in your party. A Mirage spot east of Rustboro.' },
    { kind: 'elsewhere', id: 'gnarled-den', name: 'Gnarled Den', games: [ORAS], areas: ['Gnarled Den Area'],
      note: 'Kyurem, with Reshiram and Zekrom in your party. A Mirage spot behind Mt. Chimney.' },
    { kind: 'elsewhere', id: 'fabled-cave', name: 'Fabled Cave', games: [ORAS], areas: ['Fabled Cave Area'],
      note: 'Reshiram (Omega Ruby) or Zekrom (Alpha Sapphire), with a level 100 Pokémon in your party. A Mirage spot near Mauville.' },
  ],
  laterRows: [
    // Professor Birch gives a Johto starter once you have the National Pokédex.
    { game: E, area: 'Littleroot Town Area', method: 'Gift', stage: 'post' },
    // Steven's Beldum waits in his house after the Hall of Fame.
    { game: RS, area: "Mossdeep City Steven's House", stage: 'post' },
    { game: E, area: "Mossdeep City Steven's House", stage: 'post' },
    // ORAS: Birch's other starters come after the Hall of Fame (Johto), with Zinnia (Sinnoh) and after the Delta Episode (Unova).
    { game: ORAS, area: r(101), method: 'Gift', stage: 'post',
      species: ['chikorita', 'cyndaquil', 'totodile', 'turtwig', 'chimchar', 'piplup', 'snivy', 'tepig', 'oshawott'] },
    { game: ORAS, area: "Mossdeep City Steven's House", stage: 'post' },
    // The Space Center's Kecleon, after the Delta Episode.
    { game: ORAS, area: 'Mossdeep Space Center Area', stage: 'post' },
    // Southern Island: the Eon Pokémon you don't get in the story needs the Eon Ticket.
    { game: ORAS, area: 'Southern Island Area', method: 'Static', stage: 'event' },
  ],
  sources: 'Places after the Hall of Fame and event places: Bulbapedia and Serebii. Omega Ruby / Alpha Sapphire: Serebii (legendaries, soaring, the Delta Episode, the Battle Resort) and PokemonDB (Birch’s starters, Steven’s Beldum, the Space Center).',
};
