// Lumiose City for Legends: Z-A, an original schematic. The whole game is one
// city: five districts round Prism Tower, the Wild Zones fenced off inside
// them, and the Mega Dimension DLC's Hyperspace. No source gives which Wild
// Zone or building is in which district, so the layout is schematic: the
// districts sit round the centre, and the Wild Zones and Hyperspace are
// listed in their own panels beside the city, in order. Wild Zone unlocks
// (Main Mission numbers) are Serebii's. Coordinates are in a 1400 × 900 box.
//
// There is no Hall of Fame, and the data marks nothing post-game.
import type { RegionMap, Spot } from './types.ts';

const ZA = 'legends-za';

const slug = (name: string) => name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const at = (name: string, x: number, y: number, more: Partial<Spot> = {}): Spot =>
  ({ kind: 'spot', id: slug(name), name, x, y, areas: [name], ...more });

/** The Main Mission each Wild Zone opens at (Serebii). */
const OPENS = [3, 5, 5, 5, 5, 5, 10, 10, 10, 10, 15, 15, 15, 20, 20, 25, 25, 30, 30, 39];

const HYPERSPACE = ['Lumiose', 'Desolate Land', 'Primordial Sea', 'Sky Pillar', 'Newmoon Nightmare',
  'Hunting Grounds', 'Sushi Paradise', 'Infernal Arena', 'Disaster Arena', 'Second-Sight Arena'];

// An octagon round the city centre.
const CX = 420, CY = 460, R = 400;
const ring = Array.from({ length: 8 }, (_, i) => {
  const a = Math.PI / 8 + (i * Math.PI) / 4;
  return [Math.round(CX + R * Math.cos(a)), Math.round(CY + R * Math.sin(a))] as [number, number];
});

export const LUMIOSE: RegionMap = {
  slug: 'lumiose',
  name: 'Lumiose City',
  games: [ZA],
  width: 1400,
  height: 900,
  wide: true,
  postLabel: 'After the credits',
  // Mega Dimension is DLC for Z-A, not a version of its own.
  dlcOf: { 'mega-dimension': ZA },
  land: [
    ring,
    // Wild Zones.
    [[860, 40], [1120, 40], [1120, 860], [860, 860]],
    // Hyperspace.
    [[1140, 40], [1385, 40], [1385, 500], [1140, 500]],
  ],
  labels: [
    { text: 'Wild Zones', x: 990, y: 74 },
    { text: 'Hyperspace', x: 1262, y: 74 },
  ],
  places: [
    { kind: 'town', id: 'lumiose-city', name: 'Prism Tower', x: CX, y: CY, w: 140, areas: ['Lumiose City', 'Interactive Map'],
      subNames: { 'Lumiose City': 'Around the city', 'Interactive Map': 'Interactive map' },
      note: 'The middle of the city. Pokémon listed for the whole city or the in-game map.' },

    // ---- The five districts, round the centre (not their real bearings).
    { kind: 'town', id: 'vert-district', name: 'Vert District', x: 420, y: 190, w: 150, areas: ['Vert District'] },
    { kind: 'town', id: 'bleu-district', name: 'Bleu District', x: 680, y: 380, w: 150, areas: ['Bleu District', 'Bleu Sector 6'],
      subNames: { 'Bleu Sector 6': 'Sector 6' } },
    { kind: 'town', id: 'magenta-district', name: 'Magenta District', x: 580, y: 690, w: 160, areas: ['Magenta District', 'Magenta Sector 2'],
      subNames: { 'Magenta Sector 2': 'Sector 2' } },
    { kind: 'town', id: 'rouge-district', name: 'Rouge District', x: 260, y: 690, w: 150, areas: ['Rouge District', 'Rouge Sector 1', 'Rouge Sector 2', 'Rouge Street'],
      subNames: { 'Rouge Sector 1': 'Sector 1', 'Rouge Sector 2': 'Sector 2', 'Rouge Street': 'Rouge Street' } },
    { kind: 'town', id: 'jaune-district', name: 'Jaune District', x: 160, y: 380, w: 150, areas: ['Jaune District', 'Jaune Sector 8'],
      subNames: { 'Jaune Sector 8': 'Sector 8' } },

    // ---- Buildings and streets.
    at('Pokémon Research Lab', 330, 300, { note: 'Gifts here include the Kanto starters and fossil Pokémon.' }),
    at('Hotel Z', 520, 300),
    at('Looker Bureau', 300, 560),
    at('Lumiose Museum', 540, 560),
    at('Lysandre Labs', 600, 470, { side: 'right' }),
    at('Quasartico Inc.', 240, 470, { side: 'left' }),
    at('Old House', 420, 610, { side: 'below' }),
    at('Académie Étoile', 420, 250, { side: 'above', areas: ['Academié Etoile', 'Academie Etoilie'],
      subNames: { 'Academié Etoile': 'Académie Étoile', 'Academie Etoilie': 'Académie Étoile' } }),
    at('North Boulevard', 420, 120, { side: 'above' }),
    at('South Boulevard', 420, 790, { side: 'below' }),
    at('The Sewers', 140, 560, { side: 'left', areas: ['The Sewers - Main Access', 'The Sewers - Canal Access'],
      subNames: { 'The Sewers - Main Access': 'Main Access', 'The Sewers - Canal Access': 'Canal Access' } }),

    // ---- Wild Zones, in order, in two columns.
    ...OPENS.map((mission, i): Spot => at(`Wild Zone ${i + 1}`, i < 10 ? 885 : 1005, 130 + (i % 10) * 72, {
      note: `Opens at Main Mission ${mission}.`,
    })),

    // ---- Hyperspace (the Mega Dimension DLC).
    ...HYPERSPACE.map((name, i): Spot => at(name, 1160, 130 + i * 37, {
      id: 'hyperspace-' + slug(name), areas: [`Hyperspace ${name}`],
      note: 'Hyperspace, in the Mega Dimension DLC. Hyperspace rank conditions are in Notes.',
    })),

    // ---- Listed under the map
    { kind: 'elsewhere', id: 'b1f', name: 'Underground (B1F)', areas: ['B1F'],
      note: 'Serebii lists these under B1F without naming the building.' },
  ],
  sources: 'Areas, Wild Zone unlocks and Hyperspace from Serebii; the district layout is schematic.',
};
