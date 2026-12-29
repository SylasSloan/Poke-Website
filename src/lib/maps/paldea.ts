// Paldea for Scarlet / Violet, with The Teal Mask (Kitakami) and The Indigo
// Disk (the Terarium), an original schematic. Paldea's provinces keep their
// rough places round the Great Crater: the South Province below Mesagoza, the
// West and East either side, the North across the top with Glaseado
// Mountain. Kitakami and the Terarium are drawn to the right. Places inside
// a province or DLC area are approximate. Coordinates are in a 1600 × 1100
// box.
//
// There is no Hall of Fame: the post-game is everything after the credits.
// The data marks the second Koraidon / Miraidon "Post-game"; 5★ and 6★ Tera
// Raids open after the credits; Pecharunt and the Indigo Disk's Paradox
// Pokémon come after the DLC stories.
import type { RegionMap, Spot, Town } from './types.ts';

const SV = 'scarlet-violet';

const slug = (name: string) => name.toLowerCase().replace(/é/g, 'e').replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const at = (name: string, x: number, y: number, more: Partial<Spot> = {}): Spot =>
  ({ kind: 'spot', id: slug(name), name, x, y, areas: [name], ...more });
const town = (name: string, x: number, y: number, areas: string[], more: Partial<Town> = {}): Town =>
  ({ kind: 'town', id: slug(name), name, x, y, w: Math.max(110, name.length * 9 + 30), areas, ...more });

/** A province area, with its watchtowers and other named spots inside it as sub-areas. */
const area = (province: string, part: string, x: number, y: number, inside: string[] = [], more: Partial<Spot> = {}): Spot => {
  const name = `${province} Province (Area ${part})`;
  return at(name, x, y, {
    areas: [name, ...inside.map((s) => `${name} ${s}`)],
    subNames: Object.fromEntries(inside.map((s) => [`${name} ${s}`, s])),
    ...more,
  });
};

const kitakami = (name: string, x: number, y: number, more: Partial<Spot> = {}) =>
  at(name, x, y, { note: 'Kitakami, in The Teal Mask (DLC).', ...more });
const terarium = (name: string, x: number, y: number, more: Partial<Spot> = {}) =>
  at(name, x, y, { note: 'The Terarium, in The Indigo Disk (DLC).', ...more });

const CRATER = ['Great Crater of Paldea', 'The Great Crater of Paldea Upper Level', 'The Great Crater of Paldea Lower Level',
  'The Great Crater of Paldea Deepest Level', 'The Great Crater of Paldea Hidden Cave'];

export const PALDEA: RegionMap = {
  slug: 'paldea',
  name: 'Paldea',
  games: [SV],
  width: 1600,
  height: 1100,
  wide: true,
  postLabel: 'After the credits',
  land: [
    // Paldea.
    [[150, 60], [520, 40], [880, 70], [975, 260], [985, 600], [930, 900], [760, 1040], [420, 1055], [150, 1010], [40, 800], [30, 380], [70, 160]],
    // Kitakami (The Teal Mask).
    [[1060, 50], [1580, 50], [1580, 555], [1060, 555]],
    // The Terarium (The Indigo Disk).
    [[1060, 600], [1580, 600], [1580, 1070], [1060, 1070]],
  ],
  labels: [
    { text: 'North Province', x: 520, y: 92 },
    { text: 'West Province', x: 165, y: 470 },
    { text: 'East Province', x: 860, y: 430 },
    { text: 'South Province', x: 390, y: 752 },
    { text: 'Kitakami', x: 1320, y: 84 },
    { text: 'Terarium', x: 1320, y: 634 },
  ],
  places: [
    // ---- Paldea: towns
    town('Cabo Poco', 300, 1000, ['Cabo Poco'], { note: 'Where the story starts: the starter Pokémon are gifts here.' }),
    at('Poco Path', 420, 965, { side: 'right' }),
    town('Mesagoza', 520, 650, ['Naranja Academy', 'Uva Academy'],
      { subNames: { 'Naranja Academy': 'Naranja Academy', 'Uva Academy': 'Uva Academy' } }),
    town('Pokémon League', 340, 580, ['Pokémon League', 'The Pokémon League'],
      { subNames: { 'Pokémon League': 'Around the League', 'The Pokémon League': 'Around the League' } }),
    town('Cortondo', 175, 870, ['Cortondo']),
    town('Cascarrafa', 140, 690, ['Cascarrafa']),

    // ---- The Great Crater
    town('Area Zero', 520, 440, ['Area Zero', ...CRATER], {
      w: 150,
      subNames: {
        'Great Crater of Paldea': 'The Great Crater', 'The Great Crater of Paldea Upper Level': 'Upper level',
        'The Great Crater of Paldea Lower Level': 'Lower level', 'The Great Crater of Paldea Deepest Level': 'Deepest level',
        'The Great Crater of Paldea Hidden Cave': 'Hidden cave',
      },
      note: 'The Great Crater of Paldea, at the end of the story.',
    }),

    // ---- South Province
    area('South', 'One', 560, 790, [], { side: 'right' }),
    area('South', 'Two', 300, 820, ['Olive Grove', 'Watchtower'], { side: 'right' }),
    area('South', 'Three', 610, 950, ['Watchtower']),
    area('South', 'Four', 680, 860),
    area('South', 'Five', 790, 790),
    area('South', 'Six', 110, 960, ['Leaking Tower'], { side: 'right' }),
    at('Alfornada Cavern', 230, 930, { side: 'right' }),
    at('Inlet Grotto', 560, 1010, { side: 'right' }),

    // ---- West Province
    area('West', 'One', 160, 610, ['Watchtower'], { side: 'right' }),
    area('West', 'Two', 90, 520, [], { side: 'right' }),
    area('West', 'Three', 110, 370, [], { side: 'right' }),
    at('Asado Desert', 110, 770, { side: 'right' }),
    at('Socarrat Trail', 160, 260, { side: 'right' }),

    // ---- North Province
    at('Casseroya Lake', 260, 170, { areas: ['Casseroya Lake', 'Casseroya Lake Watchtower No. 2'],
      subNames: { 'Casseroya Lake Watchtower No. 2': 'Watchtower No. 2' } }),
    area('North', 'Three', 260, 120, [], { side: 'right' }),
    area('North', 'Two', 520, 140),
    area('North', 'One', 720, 210, ['Watchtower'], { side: 'right' }),
    at('Glaseado Mountain', 560, 240, { areas: ['Glaseado Mountain', 'Glaseado Mountain Watchtower'],
      subNames: { 'Glaseado Mountain Watchtower': 'Watchtower' } }),
    at('Dalizapa Passage', 450, 300, { side: 'left' }),

    // ---- East Province
    at('Tagtree Thicket', 760, 320, { side: 'right' }),
    area('East', 'Three', 760, 480, ['Mine', 'Watchtower'], { side: 'right' }),
    area('East', 'Two', 760, 580, [], { side: 'right' }),
    area('East', 'One', 700, 690, ['Watchtower'], { side: 'right' }),

    // ---- The seas round Paldea
    at('North Paldean Sea', 800, 40, { side: 'right' }),
    at('West Paldean Sea', 30, 230, { side: 'right' }),
    at('East Paldean Sea', 990, 720, { side: 'left' }),
    at('South Paldean Sea', 800, 1040, { side: 'right' }),

    // ---- Kitakami
    kitakami('Mossfell Confluence', 1230, 520, { note: 'Kitakami, in The Teal Mask (DLC): Mossui Town is here.' }),
    kitakami('Loyalty Plaza', 1440, 470),
    kitakami('Kitakami Road', 1290, 440),
    kitakami('Kitakami Hall', 1440, 400),
    kitakami('Reveler’s Road', 1440, 330, { areas: ["Reveler's Road"] }),
    kitakami('Apple Hills', 1440, 260),
    kitakami('Oni Mountain', 1290, 280, { areas: ['Oni Mountain', "Oni's Maw"], subNames: { "Oni's Maw": 'Oni’s Maw' } }),
    kitakami('Crystal Pool', 1290, 210),
    kitakami('Chilling Waterhead', 1290, 140),
    kitakami('Infernal Pass', 1440, 140),
    kitakami('Fellhorn Gorge', 1090, 140),
    kitakami('Dreaded Den', 1090, 210),
    kitakami('Paradise Barrens', 1090, 290),
    kitakami('Timeless Woods', 1090, 380),
    kitakami('Wistful Fields', 1440, 530),

    // ---- The Terarium
    { kind: 'town', id: 'blueberry-academy', name: 'Blueberry Academy', x: 1320, y: 840, w: 180, areas: ['Blueberry Academy League Club'],
      subNames: { 'Blueberry Academy League Club': 'League Club' }, note: 'The Terarium, in The Indigo Disk (DLC).' },
    terarium('Savanna Biome', 1090, 720),
    terarium('Coastal Biome', 1400, 720),
    terarium('Canyon Biome', 1090, 960),
    terarium('Polar Biome', 1400, 960),
    terarium('Torchlit Labyrinth', 1090, 1030),
    terarium('Chargestone Cavern', 1400, 1030),

    // ---- Listed under the map
    { kind: 'elsewhere', id: 'tera-raids', name: 'Tera Raid Battles', areas: ['Tera Raid Battles'],
      note: 'Tera Raid crystals appear all over Paldea, Kitakami and the Terarium. 5★ and 6★ raids open after the credits.' },
    { kind: 'elsewhere', id: 'across-paldea', name: 'All over Paldea', areas: ['Paldea'],
      note: 'Roaming Gimmighoul: its coins are scattered across Paldea.' },
    { kind: 'elsewhere', id: 'across-kitakami', name: 'All over Kitakami', areas: ['Kitakami Wilds'],
      note: 'Pokémon found across the wilds of Kitakami (The Teal Mask).' },
  ],
  // 5★ and 6★ Tera Raids open after the credits.
  postConditions: ['Post-game', 'Raid: 5★', 'Raid: 6★', 'Raid: 5–6★'],
  laterRows: [
    // Pecharunt comes in the epilogue, after both DLC stories.
    { game: SV, area: 'Loyalty Plaza', species: ['pecharunt'], stage: 'post' },
    // The Indigo Disk's Paradox Pokémon, after its story.
    { game: SV, area: 'Area Zero', species: ['gouging-fire', 'raging-bolt', 'iron-boulder', 'iron-crown'], stage: 'post' },
  ],
  sources: 'Areas from PokeAPI, Serebii and PokemonDB; places inside each province or DLC area are approximate.',
};
