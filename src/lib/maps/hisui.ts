// Hisui for Legends: Arceus, an original schematic. Hisui is ancient Sinnoh:
// five open fields reached from Jubilife Village, each its own map in the
// game. They're drawn as separate pieces of land laid out like Sinnoh: the
// Obsidian Fieldlands in the west, the Coronet Highlands in the middle, the
// Alabaster Icelands in the north, the Crimson Mirelands south of the
// mountain and the Cobalt Coastlands down the east coast. Which landmark is in
// which field is Serebii's; where it sits inside its field is approximate.
// Coordinates are in a 1460 × 920 box.
//
// There is no Hall of Fame: the post-game is everything after the credits,
// marked in the data ("Post-game", the Plate missions, the Forces of Nature
// request) or set here per row.
import type { RegionMap, Spot } from './types.ts';

const LA = 'legends-arceus';

/** A landmark with its own area name (most of them). */
const at = (name: string, x: number, y: number, more: Partial<Spot> = {}): Spot =>
  ({ kind: 'spot', id: name.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), name, x, y, areas: [name], ...more });

const FIELDS = ['Obsidian Fieldlands', 'Crimson Mirelands', 'Cobalt Coastlands', 'Coronet Highlands', 'Alabaster Icelands'];

export const HISUI: RegionMap = {
  slug: 'hisui',
  name: 'Hisui',
  games: [LA],
  width: 1460,
  height: 920,
  postLabel: 'After the credits',
  wide: true,
  land: [
    // Obsidian Fieldlands (west).
    [[30, 250], [560, 250], [560, 650], [420, 650], [400, 668], [30, 668]],
    // Jubilife Village, on the coast south of the Fieldlands.
    [[200, 685], [420, 685], [420, 740], [200, 740]],
    // Ramanas Island, off the south-west.
    [[40, 700], [180, 700], [180, 748], [40, 748]],
    // Alabaster Icelands (north).
    [[300, 22], [1090, 22], [1090, 232], [300, 232]],
    // Coronet Highlands (the mountain in the middle).
    [[590, 252], [1090, 252], [1090, 570], [590, 570]],
    // Crimson Mirelands (south of the mountain).
    [[590, 592], [1090, 592], [1090, 895], [590, 895]],
    // Cobalt Coastlands (the east coast) and Firespit Island off it.
    [[1115, 160], [1445, 160], [1445, 880], [1115, 880]],
    [[1240, 30], [1445, 30], [1445, 132], [1240, 132]],
  ],
  labels: [
    { text: 'Obsidian Fieldlands', x: 295, y: 282 },
    { text: 'Alabaster Icelands', x: 695, y: 52 },
    { text: 'Coronet Highlands', x: 840, y: 284 },
    { text: 'Crimson Mirelands', x: 840, y: 624 },
    { text: 'Cobalt Coastlands', x: 1280, y: 192 },
  ],
  places: [
    { kind: 'town', id: 'jubilife-village', name: 'Jubilife Village', x: 310, y: 712, w: 150, areas: ['Jubilife Village'],
      note: 'The Survey Corps’ base: your first Pokémon is a gift here.' },

    // ---- Obsidian Fieldlands
    at('Obsidian Falls', 60, 320),
    at('Floaro Gardens', 60, 375),
    at('Windswept Run', 60, 445),
    at('Tidewater Dam', 60, 515),
    at('Lake Verity', 60, 590),
    at('The Heartwood', 230, 320),
    at('Grandtree Arena', 230, 375),
    at('Grueling Grove', 230, 430),
    at('Deertrack Path', 230, 485),
    at('Horseshoe Plains', 230, 545),
    at('Aspiration Hill', 230, 615),
    at('Worn Bridge', 400, 330),
    at('Deertrack Heights', 400, 400),
    at('Nature’s Pantry', 400, 460, { areas: ['Nature’s Pantry'] }),
    at('Oreburrow Tunnel', 400, 525),
    at('Sandgem Flats', 400, 600),
    at('Ramanas Island', 60, 724),

    // ---- Alabaster Icelands
    at('Snowpoint Temple', 330, 90),
    at('Lake Acuity', 520, 90),
    at('Glacier Terrace', 710, 90),
    at('Arena’s Approach', 900, 90, { areas: ["Arena's Approach"] }),
    at('Avalugg’s Legacy', 330, 140, { areas: ["Avalugg's Legacy"] }),
    at('Bonechill Wastes', 520, 140, { areas: ['Bonechill Wastes', 'Bonechill Wastelands'], subNames: { 'Bonechill Wastelands': 'Bonechill Wastes' } }),
    at('Whiteout Valley', 710, 140),
    at('Icebound Falls', 900, 140),
    at('Snowfall Hot Spring', 330, 190),
    at('Avalanche Slopes', 520, 190),
    at('Heart’s Crag', 710, 190, { areas: ["Heart's Crag"] }),
    at('Ice Column Chamber', 900, 190),
    at('Snowfields Camp', 520, 220, { side: 'right' }),

    // ---- Coronet Highlands
    at('Celestica Ruins', 612, 320),
    at('Celestica Trail', 612, 365),
    at('Ancient Quarry', 612, 410),
    at('Bolderoll Ravine', 612, 455),
    at('Lonely Spring', 612, 500),
    at('Wayward Wood', 612, 545),
    at('Cloudcap Pass', 782, 320),
    at('Sonorous Path', 782, 365),
    at('Clamberclaw Cliffs', 782, 410),
    at('Stonetooth Rows', 782, 455),
    at('Wayward Cave', 782, 500),
    at('Heavenward Lookout', 782, 545),
    at('Temple of Sinnoh', 952, 320),
    at('Sacred Plaza', 952, 365),
    at('Fabled Spring', 952, 410),
    at('Primeval Grotto', 952, 455),
    at('Moonview Arena', 952, 500, { areas: ['Moonview Arena', 'Moonbreak Arena'], subNames: { 'Moonbreak Arena': 'Moonview Arena' } }),

    // ---- Crimson Mirelands
    at('Golden Lowlands', 612, 665),
    at('Cottonsedge Prairie', 612, 720),
    at('Holm of Trials', 612, 775),
    at('Gapejaw Bog', 612, 830),
    at('Droning Meadow', 782, 665),
    at('Scarlet Bog', 782, 720),
    at('Sludge Mound', 782, 775),
    at('Ursa’s Ring', 782, 830, { areas: ["Ursa's Ring"] }),
    at('Solaceon Ruins', 952, 665),
    at('Shrouded Ruins', 952, 710),
    at('Cloudpool Ridge', 952, 755),
    at('Bolderoll Slope', 952, 800),
    at('Diamond Heath', 952, 845),
    at('Lake Valor', 782, 875, { areas: ['Lake Valor', 'Lake Valor (Story)'], subNames: { 'Lake Valor (Story)': 'During the story' } }),

    // ---- Cobalt Coastlands
    at('Veilstone Cape', 1138, 230),
    at('Aipom Hill', 1138, 295),
    at('Deadwood Haunt', 1138, 360),
    at('Spring Path', 1138, 425),
    at('Turnback Cave', 1138, 490, { post: [LA] }),
    at('Crossing Slope', 1138, 555),
    at('Windbreak Stand', 1138, 620),
    at('Coastlands Camp', 1138, 685),
    at('Ginkgo Landing', 1138, 750),
    at('Tombolo Walk', 1138, 815),
    at('Islespy Shore', 1290, 230),
    at('Bathers’ Lagoon', 1290, 295, { areas: ["Bathers' Lagoon"] }),
    at('Hideaway Bay', 1290, 360),
    at('Lunker’s Lair', 1290, 425, { areas: ["Lunker's Lair"] }),
    at('Seaside Hollow', 1290, 490, { areas: ['Seaside Hollow', 'Seabreak Hollow'], subNames: { 'Seabreak Hollow': 'Seaside Hollow' } }),
    at('Sand’s Reach', 1290, 555, { areas: ["Sand's Reach"] }),
    at('Seagrass Haven', 1290, 620),
    at('Tranquility Cove', 1290, 685),
    at('Castaway Shore', 1290, 750),
    at('Firespit Island', 1265, 82),

    // ---- Listed under the map
    { kind: 'elsewhere', id: 'space-time-distortions', name: 'Space-time distortions',
      areas: [...FIELDS.map((f) => `Space-Time Distortion ${f}`), 'Space-Time Distortion Mount Coronet'],
      subNames: Object.fromEntries([...FIELDS, 'Mount Coronet'].map((f) => [`Space-Time Distortion ${f}`, f])),
      note: 'Distortions open for a few minutes at a time, in any field.' },
    { kind: 'elsewhere', id: 'across-the-fields', name: 'Across a whole field', areas: FIELDS,
      subNames: Object.fromEntries(FIELDS.map((f) => [f, f])),
      note: 'Pokémon that roam a whole field rather than one landmark.' },
  ],
  // After the credits: the Plate missions, the Forces of Nature and the sea's
  // legend requests, and rows PokemonDB marks "Post-game".
  postConditions: [
    'Post-game',
    'Mission: The Plate of the Lakes', 'Mission: The Plate of Moonview Arena',
    'Mission: The Plate of Firespit Island', 'Mission: The Plate of Snowpoint Temple',
    'Request: Incarnate Forces of Hisui', "Request: The Sea's Legend",
  ],
  laterRows: [
    // Serebii's legendary rows carry no condition: the same post-game catches.
    { game: LA, area: 'Moonbreak Arena', species: ['cresselia'], stage: 'post' },
    { game: LA, area: 'Seabreak Hollow', species: ['manaphy', 'phione'], stage: 'post' },
    { game: LA, area: 'Bonechill Wastelands', species: ['tornadus'], stage: 'post' },
    { game: LA, area: 'Cobalt Coastlands', species: ['thundurus'], stage: 'post' },
    { game: LA, area: 'Spring Path', species: ['giratina'], stage: 'post' },
    // Arceus waits for every Plate; Dialga and Palkia end the main story.
    { game: LA, area: 'Temple of Sinnoh', species: ['arceus'], stage: 'post' },
    // Darkrai and Shaymin need save data from Sword / Shield or BDSP.
    { game: LA, area: 'Clamberclaw Cliffs', species: ['darkrai'], stage: 'event' },
    { game: LA, area: 'Floaro Gardens', species: ['shaymin'], stage: 'event' },
  ],
  sources: 'Landmarks by field from Serebii; post-game and event Pokémon from PokemonDB and Serebii.',
};
