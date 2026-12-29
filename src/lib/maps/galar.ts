// Galar for Sword and Shield, an original schematic. Galar runs south to
// north: Postwick and Wedgehurst at the bottom, Motostoke with Turffield to
// the west and Hulbury on the east coast, the Wild Area between Motostoke and
// Hammerlocke, then Stow-on-Side and Ballonlea to the west, Circhester and
// Spikemuth to the east, and Route 10 north to Wyndon. The Wild Area's
// zones keep their rough places (lakes in the middle, the Lake of Outrage in
// the north-west) but sit in tidy rows. Coordinates are in a 1500 × 1250 box, with the
// Crown Tundra (north) and the Isle of Armor (south-east) drawn to the right.
//
// Post-game rows are PokeAPI's own ("Story Progress
// Hall of Fame"), plus Zacian and Zamazenta.
import type { RegionMap, Spot } from './types.ts';

const SW = 'sword-shield';

/** A Wild Area zone: its areas ("Main", "Area 2"...) and its Max Raid dens as one area. */
const zone = (name: string, x: number, y: number, parts: string[] = ['Area'], dens = true, more: Partial<Spot> = {}): Spot => ({
  kind: 'spot', id: name.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-'), name: name.replace(/'/g, '’'), x, y,
  areas: [...parts.map((p) => `${name} ${p}`), ...(dens ? [`${name} Max Raid Dens`] : [])],
  subNames: {
    ...Object.fromEntries(parts.filter((p) => p !== 'Area').map((p) => [`${name} ${p}`, p === 'Main' ? 'Main area' : p])),
    ...(dens ? { [`${name} Max Raid Dens`]: 'Max Raid dens' } : {}),
  },
  ...more,
});
/** A place in the Isle of Armor or the Crown Tundra (Sword / Shield's DLC). */
const ioa = (name: string, x: number, y: number, parts?: string[], dens = true) =>
  zone(name, x, y, parts, dens, { note: 'The Isle of Armor (DLC).' });
const ct = (name: string, x: number, y: number, parts?: string[], dens = true) =>
  zone(name, x, y, parts, dens, { note: 'The Crown Tundra (DLC).' });

export const GALAR: RegionMap = {
  slug: 'galar',
  name: 'Galar',
  games: [SW],
  width: 1500,
  wide: true,
  height: 1250,
  land: [
    [[60, 70], [420, 40], [700, 50], [980, 140], [1085, 300], [1085, 520], [970, 580], [990, 720], [1010, 1000], [910, 1110],
      [720, 1240], [420, 1240], [210, 1160], [80, 1060], [55, 800], [100, 600], [55, 400]],
    // The Wild Area, drawn as its own field.
    [[285, 440], [835, 440], [835, 845], [285, 845]],
    // The Crown Tundra and the Isle of Armor.
    [[1130, 40], [1480, 40], [1480, 640], [1130, 640]],
    [[1130, 770], [1480, 770], [1480, 1230], [1130, 1230]],
  ],
  labels: [
    { text: 'Wild Area', x: 560, y: 474 },
    { text: 'Crown Tundra', x: 1305, y: 74 },
    { text: 'Isle of Armor', x: 1305, y: 804 },
  ],
  // Max Raid dens A–L of a zone are one area: a species is one row there.
  areaAlias: [[/ Max Den [A-Z]$/, ' Max Raid Dens']],
  places: [
    // ---- Towns
    { kind: 'town', id: 'postwick', name: 'Postwick', x: 560, y: 1205, areas: ['Postwick Area', "Postwick Leon's Room"],
      subNames: { "Postwick Leon's Room": 'Leon’s room' }, note: 'Your first Pokémon is a gift from Leon.' },
    { kind: 'town', id: 'wedgehurst', name: 'Wedgehurst', x: 560, y: 1110, w: 120, areas: ['Wedgehurst Area'] },
    { kind: 'town', id: 'motostoke', name: 'Motostoke', x: 560, y: 885, w: 120,
      areas: ['Motostoke Main', 'Motostoke Gym', 'Motostoke Pokémon Center'],
      subNames: { 'Motostoke Main': 'In town', 'Motostoke Gym': 'Gym', 'Motostoke Pokémon Center': 'Pokémon Center' } },
    { kind: 'town', id: 'turffield', name: 'Turffield', x: 170, y: 990, areas: ['Turffield Area', 'Turffield Gym'], subNames: { 'Turffield Gym': 'Gym' } },
    { kind: 'town', id: 'hulbury', name: 'Hulbury', x: 900, y: 990, areas: ['Hulbury Area'] },
    { kind: 'town', id: 'hammerlocke', name: 'Hammerlocke', x: 560, y: 395, w: 130, areas: ['Hammerlocke Area'] },
    { kind: 'town', id: 'stow-on-side', name: 'Stow-on-Side', x: 200, y: 395, w: 122, areas: ['Stow on Side Area'] },
    { kind: 'town', id: 'ballonlea', name: 'Ballonlea', x: 200, y: 250, areas: ['Ballonlea Gym'], subNames: { 'Ballonlea Gym': 'Gym' } },
    { kind: 'town', id: 'circhester', name: 'Circhester', x: 880, y: 260, w: 116, areas: ['Circhester Area'] },
    { kind: 'town', id: 'spikemuth', name: 'Spikemuth', x: 1010, y: 455, w: 110, areas: ['Spikemuth Area'] },
    { kind: 'town', id: 'wyndon', name: 'Wyndon', x: 560, y: 95, areas: ['Wyndon Area', 'Galar Battle Tower Area'],
      subNames: { 'Galar Battle Tower Area': 'Battle Tower' } },

    // ---- Routes
    { kind: 'route', id: 'route-1', name: 'Route 1', points: [[560, 1125], [560, 1190]], areas: ['Galar Route 1 Area'] },
    { kind: 'route', id: 'route-2', name: 'Route 2', points: [[500, 1110], [330, 1110], [330, 1185]],
      areas: ['Galar Route 2 Main', 'Galar Route 2 Lakeside', 'Galar Route 2 Lake'],
      subNames: { 'Galar Route 2 Main': 'Main', 'Galar Route 2 Lakeside': 'Lakeside', 'Galar Route 2 Lake': 'On the lake' } },
    { kind: 'route', id: 'route-3', name: 'Route 3', points: [[500, 885], [335, 885]], areas: ['Galar Route 3 East', 'Galar Route 3 West'],
      subNames: { 'Galar Route 3 East': 'East', 'Galar Route 3 West': 'West' } },
    { kind: 'route', id: 'route-4', name: 'Route 4', points: [[285, 885], [170, 885], [170, 975]], areas: ['Galar Route 4 Area'] },
    { kind: 'route', id: 'route-5', name: 'Route 5', points: [[170, 1005], [170, 1045], [900, 1045], [900, 1005]], areas: ['Galar Route 5 Area'] },
    { kind: 'route', id: 'route-6', name: 'Route 6', points: [[495, 395], [261, 395]], areas: ['Galar Route 6 Area'] },
    { kind: 'route', id: 'route-7', name: 'Route 7', points: [[625, 395], [770, 395]], areas: ['Galar Route 7 Area'] },
    { kind: 'route', id: 'route-8', name: 'Route 8', points: [[770, 395], [880, 395], [880, 275]],
      areas: ['Galar Route 8 Main', 'Galar Route 8 Steamdrift Way'],
      subNames: { 'Galar Route 8 Main': 'Main', 'Galar Route 8 Steamdrift Way': 'Steamdrift Way' } },
    { kind: 'route', id: 'route-9', name: 'Route 9', points: [[938, 260], [1010, 260], [1010, 440]],
      areas: ['Galar Route 9 Main', 'Galar Route 9 Circhester Bay', 'Galar Route 9 Outer Spikemuth'],
      subNames: { 'Galar Route 9 Main': 'Main', 'Galar Route 9 Circhester Bay': 'Circhester Bay', 'Galar Route 9 Outer Spikemuth': 'Outer Spikemuth' } },
    { kind: 'route', id: 'route-10', name: 'Route 10', points: [[560, 380], [560, 110]], areas: ['Galar Route 10 Main', 'Galar Route 10 Near Station'],
      subNames: { 'Galar Route 10 Main': 'Main', 'Galar Route 10 Near Station': 'Near the station' } },
    { kind: 'route', id: 'road-stow-ballonlea', name: 'Road', label: '', points: [[200, 380], [200, 265]], areas: [] },

    // ---- Landmarks
    { kind: 'spot', id: 'slumbering-weald', name: 'Slumbering Weald', x: 650, y: 1205, areas: ['Slumbering Weald Main', 'Slumbering Weald Deep'],
      subNames: { 'Slumbering Weald Main': 'Main', 'Slumbering Weald Deep': 'Deep in the forest' } },
    { kind: 'spot', id: 'galar-mine', name: 'Galar Mine', x: 310, y: 885, side: 'above', areas: ['Galar Mine Area'] },
    { kind: 'spot', id: 'galar-mine-no-2', name: 'Galar Mine No. 2', x: 760, y: 935, areas: ['Galar Mine No 2 Area'] },
    { kind: 'spot', id: 'motostoke-outskirts', name: 'Motostoke Outskirts', x: 480, y: 935, side: 'left', areas: ['Motostoke Outskirts Area'] },
    { kind: 'spot', id: 'glimwood-tangle', name: 'Glimwood Tangle', x: 200, y: 322, areas: ['Glimwood Tangle Area'] },
    { kind: 'spot', id: 'energy-plant', name: 'Energy Plant', x: 690, y: 360, areas: ['Energy Plant Tower Summit'],
      subNames: { 'Energy Plant Tower Summit': 'Top of the tower' } },

    // ---- The Wild Area: north at the top, by Hammerlocke; south by Motostoke.
    zone('Lake of Outrage', 305, 515),
    zone("Giant's Cap", 480, 515, ['Main', 'Area 2', 'Area 3']),
    zone('Hammerlocke Hills', 655, 515),
    zone('Stony Wilderness', 305, 570, ['Main', 'Area 2', 'Area 3']),
    zone('Dusty Bowl', 480, 570),
    zone("Giant's Mirror", 655, 570, ['Main', 'Area 2']),
    zone("Giant's Seat", 305, 625),
    zone('North Lake Miloch', 480, 625),
    zone('Bridge Field', 655, 625),
    zone('Watchtower Ruins', 305, 680),
    zone('South Lake Miloch', 480, 680, ['Main', 'Area 2']),
    zone("Axew's Eye", 655, 680),
    zone('Dappled Grove', 305, 735),
    zone('West Lake Axewell', 480, 735),
    zone('East Lake Axewell', 655, 735),
    zone('Rolling Fields', 305, 790, ['Main', 'Area 2']),
    zone('Motostoke Riverbank', 655, 790),

    // ---- The Crown Tundra
    ct('Freezington', 1150, 115, undefined, false),
    ct('Slippery Slope', 1150, 163),
    ct('Frostpoint Field', 1150, 211),
    ct("Giant's Bed", 1150, 259),
    ct('Old Cemetery', 1150, 307),
    ct('Snowslide Slope', 1150, 355),
    ct('Path to the Peak', 1150, 403),
    ct('Crown Shrine', 1150, 451),
    ct('Tunnel to the Top', 1150, 499, undefined, false),
    ct("Giant's Foot", 1150, 547),
    ct('Frigid Sea', 1320, 115),
    ct('Three Point Pass', 1320, 163),
    ct('Ballimere Lake', 1320, 211),
    ct('Lakeside Cave', 1320, 259, undefined, false),
    ct('Dyna Tree Hill', 1320, 307),
    ct('Roaring Sea Caves', 1320, 355, undefined, false),
    ct('Split Decision Ruins', 1320, 403, undefined, false),
    ct('Max Lair', 1320, 451, undefined, false),
    { kind: 'spot', id: 'regi-ruins', name: 'Regi ruins', x: 1320, y: 499, note: 'The Crown Tundra (DLC).',
      areas: ['Galar Iceberg Ruins Area', 'Galar Iron Ruins Area', 'Galar Rock Peak Ruins Area'],
      subNames: { 'Galar Iceberg Ruins Area': 'Iceberg Ruins', 'Galar Iron Ruins Area': 'Iron Ruins', 'Galar Rock Peak Ruins Area': 'Rock Peak Ruins' } },

    // ---- The Isle of Armor
    ioa('Fields of Honor', 1150, 845),
    ioa('Soothing Wetlands', 1150, 883),
    ioa('Forest of Focus', 1150, 921),
    ioa('Challenge Beach', 1150, 959),
    ioa("Brawlers' Cave", 1150, 997),
    ioa('Challenge Road', 1150, 1035),
    ioa('Courageous Cavern', 1150, 1073),
    ioa('Loop Lagoon', 1150, 1111),
    ioa('Training Lowlands', 1150, 1149),
    ioa('Potbottom Desert', 1150, 1187),
    ioa('Master Dojo', 1320, 845, undefined, false),
    ioa('Warm Up Tunnel', 1320, 883, undefined, false),
    ioa('Workout Sea', 1320, 921),
    ioa('Stepping Stone Sea', 1320, 959, ['Main', 'Area 2']),
    ioa('Insular Sea', 1320, 997),
    ioa('Honeycalm Sea', 1320, 1035),
    ioa('Honeycalm Island', 1320, 1073),
    ioa('Isle of Armor Caves', 1320, 1111, undefined, false),

    // ---- Listed under the map
    { kind: 'elsewhere', id: 'special-dens', name: 'Special Max Raid dens', areas: ['Galar Wild Area Max Dens Area'],
      note: 'Rare raids in any Wild Area den: Gigantamax Pokémon and others.' },
    { kind: 'elsewhere', id: 'roaming', name: 'Roaming Galarian birds',
      areas: ['Roaming Galar Wild Area Area', 'Roaming Isle of Armor Area', 'Roaming Crown Tundra Area'],
      subNames: { 'Roaming Galar Wild Area Area': 'Wild Area', 'Roaming Isle of Armor Area': 'Isle of Armor', 'Roaming Crown Tundra Area': 'Crown Tundra' },
      note: 'Galarian Articuno, Zapdos and Moltres, once the Crown Tundra’s legendary-bird quest begins.' },
    { kind: 'elsewhere', id: 'meetup-spot', name: 'Meetup Spot', areas: ['Meetup Spot Area'], event: [SW],
      note: 'Pikachu or Eevee, for players with Let’s Go save data.' },
  ],
  laterRows: [
    // The heroes' legendaries wait in the Energy Plant after the Champion Cup.
    { game: SW, area: 'Energy Plant Tower Summit', species: ['zacian', 'zamazenta'], stage: 'post' },
  ],
  sources: 'Post-game rows from PokeAPI (Hall of Fame conditions) and Serebii. The Isle of Armor and the Crown Tundra are DLC; their places are approximate.',
};
