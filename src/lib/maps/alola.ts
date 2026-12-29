// Alola for Sun / Moon and Ultra Sun / Ultra Moon: an original schematic of
// the four islands (Melemele in the north-west, Akala in the south, Ula'ula in
// the east, Poni in the south-west) with Aether Paradise between them.
// Coordinates are in a 1200 × 800 box.
//
// Post-game places and rows follow Bulbapedia and Serebii.
import type { RegionMap } from './types.ts';

const SM = 'sun-moon';
const USUM = 'ultra-sun-ultra-moon';
const BOTH = [SM, USUM];
const a = (s: string) => `Alola ${s}`;

/** Ultra Beasts (and their kin) found in the wild in Sun / Moon: Looker's quest, after the Hall of Fame. */
const SM_LATER: [string, string[]][] = [
  ['Diglett\'s Tunnel Area', ['nihilego']],
  ['Wela Volcano Park Area', ['nihilego']],
  ['Melemele Meadow Area', ['buzzwole']],
  ['Verdant Cavern Trial Site', ['pheromosa']],
  ['Verdant Cavern Trial Site Area', ['pheromosa']],
  ['Lush Jungle All Areas', ['xurkitree']],
  ['Memorial Hill Area', ['xurkitree']],
  ['Haina Desert Area', ['celesteela']],
  ['Malie Garden Area', ['celesteela', 'kartana']],
  ['Alola Route 17 All Areas', ['kartana']],
  ['Ten Carat Hill Farthest Hollow', ['necrozma']],
];

export const ALOLA: RegionMap = {
  slug: 'alola',
  name: 'Alola',
  games: BOTH,
  width: 1200,
  height: 800,
  land: [
    // Melemele.
    [[60, 60], [180, 38], [330, 36], [440, 60], [470, 140], [455, 240], [410, 330], [300, 365], [170, 360], [70, 330], [30, 240], [35, 130]],
    // Aether Paradise.
    [[495, 300], [585, 300], [585, 352], [495, 352]],
    // Akala.
    [[420, 440], [560, 425], [690, 422], [800, 455], [880, 540], [910, 640], [900, 740], [840, 785], [620, 790], [460, 780], [405, 700], [400, 560]],
    // Ula'ula.
    [[740, 60], [860, 38], [1050, 40], [1180, 60], [1192, 200], [1185, 380], [1150, 465], [1040, 478], [930, 470], [820, 420], [760, 330], [728, 200]],
    // Poni and Exeggutor Island.
    [[30, 450], [150, 438], [300, 440], [365, 470], [372, 560], [360, 680], [330, 770], [200, 788], [60, 780], [22, 680], [18, 540]],
    [[365, 392], [392, 386], [404, 404], [390, 422], [364, 420]],
  ],
  places: [
    // ---- Melemele Island
    { kind: 'town', id: 'iki', name: 'Iki Town', x: 180, y: 130, areas: ['Iki Town Area'],
      note: 'Sun / Moon: Professor Kukui gives a starter here.' },
    { kind: 'town', id: 'hauoli', name: "Hau'oli City", x: 220, y: 320, areas: ['Hauoli City Main', 'Hauoli City Shopping District', 'Hauoli City Beachfront'],
      subNames: { 'Hauoli City Main': 'Main', 'Hauoli City Shopping District': 'Shopping District', 'Hauoli City Beachfront': 'Beachfront' } },
    { kind: 'route', id: 'route-1', name: 'Route 1', points: [[180, 145], [180, 305]],
      areas: [a('Route 1 East'), a('Route 1 West'), a('Route 1 South'), a('Route 1 Hauoli Outskirts')],
      subNames: { [a('Route 1 Hauoli Outskirts')]: "Hau'oli Outskirts" },
      note: 'Ultra Sun / Ultra Moon: Professor Kukui gives a starter here.' },
    { kind: 'route', id: 'route-2', name: 'Route 2', points: [[272, 320], [330, 320], [330, 170]],
      areas: [a('Route 2 Main'), a('Route 2 North'), a('Route 2 South')] },
    { kind: 'route', id: 'route-3', name: 'Route 3', points: [[330, 170], [330, 110], [392, 110]],
      areas: [a('Route 3 Main'), a('Route 3 North'), a('Route 3 South')] },
    { kind: 'route', id: 'melemele-sea', name: 'Melemele Sea', label: 'Sea', sea: true, points: [[130, 395], [310, 395]], areas: ['Melemele Sea Area'] },
    { kind: 'spot', id: 'mahalo-trail', name: 'Mahalo Trail', x: 180, y: 70, side: 'right', areas: ['Mahalo Trail Area'],
      note: 'Ultra Sun / Ultra Moon: Solgaleo or Lunala joins you here.' },
    { kind: 'spot', id: 'ruins-of-conflict', name: 'Ruins of Conflict', x: 100, y: 70, side: 'below', areas: ['Ruins of Conflict Area'], post: BOTH,
      note: 'Tapu Koko, after the Hall of Fame.' },
    { kind: 'spot', id: 'ten-carat-hill', name: 'Ten Carat Hill', x: 80, y: 200, side: 'below',
      areas: ['Ten Carat Hill Inside', 'Ten Carat Hill Farthest Hollow'] },
    { kind: 'spot', id: 'trainers-school', name: "Trainers' School", x: 140, y: 262, side: 'left',
      areas: ["Trainers' School Area", a("Route 1 Trainers' School")],
      subNames: { "Trainers' School Area": 'Inside', [a("Route 1 Trainers' School")]: 'Grounds' } },
    { kind: 'spot', id: 'sandy-cave', name: 'Sandy Cave', x: 100, y: 330, side: 'above', areas: ['Sandy Cave Area'], games: [USUM] },
    { kind: 'spot', id: 'berry-fields', name: 'Berry Fields', x: 370, y: 185, side: 'right', areas: ['Alola Berry Fields Area'],
      note: 'On Route 2: Pokémon drop from the Berry trees.' },
    { kind: 'spot', id: 'verdant-cavern', name: 'Verdant Cavern', x: 380, y: 240, side: 'right',
      areas: ['Verdant Cavern Trial Site', 'Verdant Cavern Trial Site Area'],
      subNames: { 'Verdant Cavern Trial Site': 'Trial site', 'Verdant Cavern Trial Site Area': 'Trial site (Pheromosa)' } },
    { kind: 'spot', id: 'hauoli-cemetery', name: "Hau'oli Cemetery", x: 380, y: 300, side: 'right', areas: ['Hauoli Cemetery Area'] },
    { kind: 'spot', id: 'melemele-meadow', name: 'Melemele Meadow', x: 400, y: 110, side: 'right', areas: ['Melemele Meadow Area'] },
    { kind: 'spot', id: 'seaward-cave', name: 'Seaward Cave', x: 420, y: 62, side: 'left', areas: ['Seaward Cave Area'] },
    { kind: 'spot', id: 'kalae-bay', name: "Kala'e Bay", x: 420, y: 160, side: 'right', areas: ['Kalae Bay Area'] },

    // ---- Aether Paradise
    { kind: 'spot', id: 'aether-paradise', name: 'Aether Paradise', x: 540, y: 326, side: 'below', areas: ['Aether Paradise 2F'], post: [SM],
      note: 'Sun / Moon: Gladion gives Type: Null here after the Hall of Fame.' },

    // ---- Akala Island
    { kind: 'town', id: 'heahea', name: 'Heahea City', x: 500, y: 470, areas: ['Heahea City Surf Association'],
      subNames: { 'Heahea City Surf Association': 'Surf Association' } },
    { kind: 'town', id: 'paniola', name: 'Paniola Town', x: 500, y: 575, areas: ['Paniola Town Area'] },
    { kind: 'town', id: 'konikoni', name: 'Konikoni City', x: 760, y: 745, areas: ['Konikoni City Area'] },
    { kind: 'route', id: 'route-4', name: 'Route 4', points: [[500, 485], [500, 560]], areas: [a('Route 4 Area')] },
    { kind: 'route', id: 'route-5', name: 'Route 5', points: [[500, 590], [500, 652]], areas: [a('Route 5 Area')] },
    { kind: 'route', id: 'route-6', name: 'Route 6', points: [[552, 575], [640, 575], [702, 520]], areas: [a('Route 6 North'), a('Route 6 South')] },
    { kind: 'route', id: 'route-7', name: 'Route 7', points: [[710, 528], [710, 602]], areas: [a('Route 7 Area')] },
    { kind: 'route', id: 'route-8', name: 'Route 8', points: [[710, 618], [710, 680], [608, 680]],
      areas: [a('Route 8 Main'), a('Route 8 Fossil Restoration Center')],
      subNames: { [a('Route 8 Fossil Restoration Center')]: 'Fossil Restoration Center' } },
    { kind: 'route', id: 'route-9', name: 'Route 9', points: [[760, 668], [760, 730]], areas: [a('Route 9 Main'), a('Route 9 Police Station')] },
    { kind: 'spot', id: 'heahea-beach', name: 'Heahea Beach', x: 470, y: 512, side: 'left', areas: ['Heahea Beach Area'], games: [USUM],
      note: 'Trade Totem Stickers for Totem-sized Pokémon.' },
    { kind: 'spot', id: 'dividing-peak-tunnel', name: 'Dividing Peak Tunnel', x: 590, y: 445, side: 'right', areas: ['Dividing Peak Tunnel Area'] },
    { kind: 'spot', id: 'paniola-ranch', name: 'Paniola Ranch', x: 580, y: 535, side: 'above', areas: ['Paniola Ranch Area'] },
    { kind: 'spot', id: 'brooklet-hill', name: 'Brooklet Hill', x: 500, y: 660, side: 'left',
      areas: ['Brooklet Hill Main', 'Brooklet Hill North', 'Brooklet Hill South', "Brooklet Hill Totem's Den"] },
    { kind: 'spot', id: 'royal-avenue', name: 'Royal Avenue', x: 710, y: 520, side: 'right', areas: ['Royal Avenue Area'] },
    { kind: 'spot', id: 'hano-beach', name: 'Hano Beach', x: 740, y: 470, side: 'right', areas: ['Hano Beach Area'] },
    { kind: 'spot', id: 'wela-volcano-park', name: 'Wela Volcano Park', x: 710, y: 610, side: 'left', areas: ['Wela Volcano Park Area'] },
    { kind: 'spot', id: 'lush-jungle', name: 'Lush Jungle', x: 600, y: 680, side: 'below',
      areas: ['Lush Jungle North', 'Lush Jungle South', 'Lush Jungle West', 'Lush Jungle East Cave', 'Lush Jungle All Areas'] },
    { kind: 'spot', id: 'digletts-tunnel', name: "Diglett's Tunnel", x: 760, y: 660, side: 'right', areas: ["Diglett's Tunnel Area"] },
    { kind: 'spot', id: 'memorial-hill', name: 'Memorial Hill', x: 850, y: 712, side: 'above', areas: ['Memorial Hill Area'] },
    { kind: 'spot', id: 'akala-outskirts', name: 'Akala Outskirts', x: 850, y: 748, side: 'right', areas: ['Akala Outskirts Area'] },
    { kind: 'spot', id: 'ruins-of-life', name: 'Ruins of Life', x: 880, y: 640, side: 'above', areas: ['Ruins of Life Area'], post: BOTH,
      note: 'Tapu Lele, after the Hall of Fame.' },

    // ---- Ula'ula Island
    { kind: 'town', id: 'malie', name: 'Malie City', x: 850, y: 230, areas: ['Malie City Main', 'Malie City Outer Cape'],
      subNames: { 'Malie City Main': 'Main', 'Malie City Outer Cape': 'Outer Cape' } },
    { kind: 'town', id: 'tapu-village', name: 'Tapu Village', x: 1100, y: 395, w: 120, areas: ['Tapu Village Area'] },
    { kind: 'town', id: 'po-town', name: 'Po Town', x: 1090, y: 110, w: 90, areas: [] },
    { kind: 'town', id: 'pokemon-league', name: 'Pokémon League', x: 950, y: 110, w: 136, areas: [] },
    { kind: 'route', id: 'route-10', name: 'Route 10', points: [[850, 215], [850, 130]], areas: [a('Route 10 Area')] },
    { kind: 'route', id: 'route-11', name: 'Route 11', points: [[902, 230], [970, 230]], areas: [a('Route 11 Area')] },
    { kind: 'route', id: 'route-12', name: 'Route 12', points: [[970, 230], [1060, 230]], areas: [a('Route 12 Area')] },
    { kind: 'route', id: 'route-13', name: 'Route 13', points: [[1060, 230], [1100, 300], [1100, 380]], areas: [a('Route 13 Area')] },
    { kind: 'route', id: 'route-14', name: 'Route 14', points: [[1100, 410], [1100, 452]], areas: [a('Route 14 Area')] },
    { kind: 'route', id: 'route-15', name: 'Route 15', points: [[1152, 395], [1170, 395], [1170, 300]],
      areas: [a('Route 15 Main'), a('Route 15 Aether House')] },
    { kind: 'route', id: 'route-16', name: 'Route 16', points: [[1170, 300], [1170, 200]],
      areas: [a('Route 16 Main'), a('Route 16 East'), a('Route 16 West')] },
    { kind: 'route', id: 'route-17', name: 'Route 17', points: [[1170, 170], [1170, 110], [1135, 110]],
      areas: [a('Route 17 West'), a('Route 17 Northeast'), a('Route 17 All Areas')] },
    { kind: 'spot', id: 'malie-garden', name: 'Malie Garden', x: 870, y: 290, side: 'left', areas: ['Malie Garden Area'] },
    { kind: 'spot', id: 'mount-hokulani', name: 'Mount Hokulani', x: 850, y: 120, side: 'left',
      areas: ['Mount Hokulani Main', 'Mount Hokulani East', 'Mount Hokulani West'] },
    { kind: 'spot', id: 'mount-lanakila', name: 'Mount Lanakila', x: 950, y: 160, side: 'below',
      areas: ['Mount Lanakila Base', 'Mount Lanakila Outside', 'Mount Lanakila Cave', 'Mount Lanakila Crater'] },
    { kind: 'spot', id: 'blush-mountain', name: 'Blush Mountain', x: 1010, y: 265, side: 'below', areas: ['Blush Mountain Area'] },
    { kind: 'spot', id: 'haina-desert', name: 'Haina Desert', x: 1000, y: 330, side: 'left', areas: ['Haina Desert Area'] },
    { kind: 'spot', id: 'thrifty-megamart', name: 'Thrifty Megamart', x: 1100, y: 460, side: 'left', areas: ['Thrifty Megamart Abandoned Site'],
      subNames: { 'Thrifty Megamart Abandoned Site': 'Abandoned site' } },
    { kind: 'spot', id: 'ulaula-meadow', name: "Ula'ula Meadow", x: 1170, y: 185, side: 'left', areas: ['Ulaula Meadow Area'] },
    { kind: 'spot', id: 'ruins-of-abundance', name: 'Ruins of Abundance', x: 1120, y: 150, side: 'left', areas: ['Ruins of Abundance Area'], post: BOTH,
      note: 'Tapu Bulu, after the Hall of Fame.' },
    { kind: 'spot', id: 'secluded-shore', name: 'Secluded Shore', x: 960, y: 425, side: 'left', areas: ['Secluded Shore Area'] },
    { kind: 'spot', id: 'ulaula-beach', name: "Ula'ula Beach", x: 1000, y: 385, side: 'left', areas: ['Ulaula Beach Area'], games: [USUM] },

    // ---- Poni Island
    { kind: 'town', id: 'seafolk', name: 'Seafolk Village', x: 290, y: 470, w: 144, areas: ['Seafolk Village Main', 'Seafolk Village Huntail Boat'],
      subNames: { 'Seafolk Village Main': 'Main', 'Seafolk Village Huntail Boat': 'Huntail boat' } },
    { kind: 'spot', id: 'exeggutor-island', name: 'Exeggutor Island', x: 380, y: 405, side: 'right', areas: ['Exeggutor Island Area'] },
    { kind: 'spot', id: 'poni-wilds', name: 'Poni Wilds', x: 340, y: 525, side: 'left', areas: ['Poni Wilds Area'] },
    { kind: 'spot', id: 'ancient-poni-path', name: 'Ancient Poni Path', x: 340, y: 580, side: 'left', areas: ['Ancient Poni Path Area'] },
    { kind: 'spot', id: 'poni-breaker-coast', name: 'Poni Breaker Coast', x: 340, y: 630, side: 'left', areas: ['Poni Breaker Coast Area'] },
    { kind: 'spot', id: 'ruins-of-hope', name: 'Ruins of Hope', x: 330, y: 690, side: 'left', areas: ['Ruins of Hope Area'], post: BOTH,
      note: 'Tapu Fini, after the Hall of Fame.' },
    { kind: 'spot', id: 'vast-poni-canyon', name: 'Vast Poni Canyon', x: 170, y: 630, side: 'below',
      areas: ['Vast Poni Canyon Outside', 'Vast Poni Canyon Inside', 'Vast Poni Canyon Northwest'] },
    { kind: 'spot', id: 'altar', name: 'Altar of the Sunne / Moone', x: 190, y: 530, side: 'below',
      areas: ['Altar of the Sunne Area', 'Altar of the Moone Area', 'Lake of the Sunne Area', 'Lake of the Moone Area'],
      subNames: {
        'Altar of the Sunne Area': 'Altar of the Sunne', 'Altar of the Moone Area': 'Altar of the Moone',
        'Lake of the Sunne Area': 'Lake of the Sunne', 'Lake of the Moone Area': 'Lake of the Moone',
      },
      note: 'At the top of Vast Poni Canyon. Sun / Moon: Solgaleo or Lunala in the story. After the Hall of Fame, a Cosmog of your own by the lake below.' },
    { kind: 'spot', id: 'poni-grove', name: 'Poni Grove', x: 160, y: 470, side: 'below', areas: ['Poni Grove Area'], post: BOTH },
    { kind: 'spot', id: 'poni-plains', name: 'Poni Plains', x: 60, y: 580, side: 'below',
      areas: ['Poni Plains North', 'Poni Plains West', 'Poni Plains Center', 'Poni Plains East'], post: BOTH },
    { kind: 'spot', id: 'poni-gauntlet', name: 'Poni Gauntlet', x: 60, y: 470, side: 'below', areas: ['Poni Gauntlet Area'], post: BOTH,
      note: 'The way to the Battle Tree, after the Hall of Fame.' },
    { kind: 'spot', id: 'poni-coast', name: 'Poni Coast', x: 35, y: 680, side: 'right', areas: ['Poni Coast Area'], post: BOTH },
    { kind: 'spot', id: 'poni-meadow', name: 'Poni Meadow', x: 100, y: 720, side: 'right', areas: ['Poni Meadow Area'], post: BOTH },
    { kind: 'spot', id: 'resolution-cave', name: 'Resolution Cave', x: 60, y: 760, side: 'right', areas: ['Resolution Cave Area'], post: BOTH },

    // ---- Not on the map
    { kind: 'elsewhere', id: 'poke-pelago', name: 'Poké Pelago', areas: ['Poké Pelago Ulaula Island Reached', 'Poké Pelago Poni Island Reached', 'Poké Pelago Elite Four Defeated'],
      subNames: {
        'Poké Pelago Ulaula Island Reached': "From Ula'ula Island", 'Poké Pelago Poni Island Reached': 'From Poni Island',
        'Poké Pelago Elite Four Defeated': 'After the Elite Four',
      },
      note: 'Isle Abeens, reached from any Pokémon Center PC: Pokémon wash up as you go further in the story.' },
    { kind: 'elsewhere', id: 'ultra-megalopolis', name: 'Ultra Megalopolis', areas: ['Ultra Megalopolis Area'], games: [USUM],
      note: 'Another world, reached through an Ultra Wormhole. The Ultra Recon Squad give you Poipole.' },
    { kind: 'elsewhere', id: 'ultra-space-wilds', name: 'Ultra Space Wilds', games: [USUM], post: [USUM],
      areas: ['Ultra Space Wilds Cave', 'Ultra Space Wilds Cliff', 'Ultra Space Wilds Crag', 'Ultra Space Wilds Waterfall',
        'Ultra Space Ultra Space Wilds Cave', 'Ultra Space Ultra Space Wilds Cliff', 'Ultra Space Ultra Space Wilds Rocky', 'Ultra Space Ultra Space Wilds Water'],
      subNames: {
        'Ultra Space Wilds Cave': 'Cave', 'Ultra Space Wilds Cliff': 'Cliff', 'Ultra Space Wilds Crag': 'Crag', 'Ultra Space Wilds Waterfall': 'Waterfall',
        'Ultra Space Ultra Space Wilds Cave': 'Cave (legendaries)', 'Ultra Space Ultra Space Wilds Cliff': 'Cliff (legendaries)',
        'Ultra Space Ultra Space Wilds Rocky': 'Rocky (legendaries)', 'Ultra Space Ultra Space Wilds Water': 'Water (legendaries)',
      },
      note: 'Worlds reached on the Ultra Warp Ride after the Hall of Fame. Which one you reach depends on the wormhole and how far you ride.' },
    { kind: 'elsewhere', id: 'ultra-space', name: 'Ultra Space (Ultra Beast worlds)', games: [USUM], post: [USUM],
      areas: ['Ultra Space Ultra Deep Sea', 'Ultra Space Ultra Jungle', 'Ultra Space Ultra Desert', 'Ultra Space Ultra Plant',
        'Ultra Space Ultra Crater', 'Ultra Space Ultra Forest', 'Ultra Space Ultra Ruin'],
      subNames: {
        'Ultra Space Ultra Deep Sea': 'Ultra Deep Sea', 'Ultra Space Ultra Jungle': 'Ultra Jungle', 'Ultra Space Ultra Desert': 'Ultra Desert',
        'Ultra Space Ultra Plant': 'Ultra Plant', 'Ultra Space Ultra Crater': 'Ultra Crater', 'Ultra Space Ultra Forest': 'Ultra Forest',
        'Ultra Space Ultra Ruin': 'Ultra Ruin',
      },
      note: 'The Ultra Beasts’ own worlds, reached on the Ultra Warp Ride after the Hall of Fame.' },
    { kind: 'elsewhere', id: 'rocket-castle', name: "Team Rocket's Castle", areas: ["Team Rocket's Castle Area"], games: [USUM], post: [USUM],
      note: 'Aether Paradise taken over by Team Rainbow Rocket (Episode RR), after the Hall of Fame.' },
    { kind: 'elsewhere', id: 'new-mauville', name: 'New Mauville (as listed)', areas: ['New Mauville Area'], games: [SM],
      note: 'PokeAPI lists these Sun encounters under New Mauville, a Hoenn place; where they are in Alola is not known here.' },
  ],
  laterRows: [
    ...SM_LATER.flatMap(([area, species]) => [{ game: SM, area, species, stage: 'post' as const }]),
    // Cosmog by the Lake of the Sunne / Moone comes after the Hall of Fame.
    ...BOTH.flatMap((game) => ['Lake of the Sunne Area', 'Lake of the Moone Area'].map((area) => ({ game, area, stage: 'post' as const }))),
    // Poké Pelago's last batch of visitors comes after the Elite Four.
    ...BOTH.map((game) => ({ game, area: 'Poké Pelago Elite Four Defeated', stage: 'post' as const })),
    // Ultra Sun / Ultra Moon: Type: Null from Gladion, and Necrozma on Mount Lanakila, after the Hall of Fame.
    { game: USUM, area: 'Ancient Poni Path Area', species: ['type-null'], stage: 'post' },
    { game: USUM, area: 'Mount Lanakila Crater', species: ['necrozma'], stage: 'post' },
    // Magearna comes from a QR code given out at events.
    { game: USUM, area: 'Hauoli City Main', species: ['magearna'], stage: 'event' },
  ],
  sources: 'Places and Pokémon after the Hall of Fame and event Pokémon: Bulbapedia and Serebii.',
};
