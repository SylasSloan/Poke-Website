// Kalos for X / Y: an original schematic, laid out like the region (Lumiose
// City in the middle; the south: Vaniville to Santalune; the west coast:
// Camphrier, Ambrette, Cyllage, Geosenge and Shalour; the north: Coumarine
// and Azure Bay; the east: Laverre, Dendemille, Anistar, Couriway and
// Snowbelle; Victory Road between Snowbelle and Santalune). Coordinates are in
// a 1200 × 800 box.
//
// Post-game places follow Bulbapedia and Serebii.
import type { RegionMap } from './types.ts';

const XY = 'x-y';
const r = (n: number) => `Kalos Route ${n} Area`;
const part = (prefix: string, ids: number[]) =>
  Object.fromEntries(ids.map((id, i) => [`${prefix} Unknown Area ${id}`, `Part ${i + 1}`]));
const safari = ['Bug', 'Dark', 'Dragon', 'Electric', 'Fairy', 'Fighting', 'Fire', 'Flying', 'Ghost', 'Grass', 'Ground',
  'Ice', 'Normal', 'Poison', 'Psychic', 'Rock', 'Steel', 'Water'].map((t) => `Friend Safari ${t}`);

export const KALOS: RegionMap = {
  slug: 'kalos',
  name: 'Kalos',
  games: [XY],
  width: 1200,
  height: 800,
  view: [0, 20, 1200, 780],
  land: [
    // The mainland.
    [[40, 95], [200, 84], [420, 96], [560, 86], [780, 90], [1000, 84], [1188, 100], [1192, 300], [1180, 520], [1188, 648], [985, 664], [860, 700], [700, 792], [420, 792], [250, 750], [90, 705], [24, 560], [30, 330]],
    // Kiloude City's corner, reached by train.
    [[1010, 700], [1100, 690], [1188, 700], [1192, 780], [1010, 784]],
  ],
  places: [
    // ---- Towns and cities
    { kind: 'town', id: 'vaniville', name: 'Vaniville Town', x: 520, y: 752, areas: ['Vaniville Town'] },
    { kind: 'town', id: 'aquacorde', name: 'Aquacorde Town', x: 520, y: 680, areas: ['Aquacorde Town Area'],
      note: 'Shauna, Tierno and Trevor bring the Kalos starters here; you pick one.' },
    { kind: 'town', id: 'santalune', name: 'Santalune City', x: 600, y: 560, areas: ['Santalune City'] },
    { kind: 'town', id: 'lumiose', name: 'Lumiose City', x: 600, y: 400, w: 120, areas: ['Lumiose City Area'],
      note: 'Professor Sycamore gives a Kanto starter.' },
    { kind: 'town', id: 'camphrier', name: 'Camphrier Town', x: 380, y: 470, areas: ['Camphrier Town'] },
    { kind: 'town', id: 'ambrette', name: 'Ambrette Town', x: 200, y: 640, areas: ['Ambrette Town Area'] },
    { kind: 'town', id: 'cyllage', name: 'Cyllage City', x: 200, y: 420, areas: ['Cyllage City Area'] },
    { kind: 'town', id: 'geosenge', name: 'Geosenge Town', x: 200, y: 270, areas: ['Geosenge Town'] },
    { kind: 'town', id: 'shalour', name: 'Shalour City', x: 270, y: 150, areas: ['Shalour City Area'] },
    { kind: 'town', id: 'coumarine', name: 'Coumarine City', x: 600, y: 150, areas: ['Coumarine City'] },
    { kind: 'town', id: 'laverre', name: 'Laverre City', x: 780, y: 280, areas: ['Laverre City Area'] },
    { kind: 'town', id: 'dendemille', name: 'Dendemille Town', x: 900, y: 155, w: 112, areas: [] },
    { kind: 'town', id: 'anistar', name: 'Anistar City', x: 1080, y: 155, areas: [] },
    { kind: 'town', id: 'couriway', name: 'Couriway Town', x: 1010, y: 360, areas: ['Couriway Town Area'] },
    { kind: 'town', id: 'snowbelle', name: 'Snowbelle City', x: 1010, y: 600, areas: ['Snowbelle City'] },
    { kind: 'town', id: 'pokemon-village', name: 'Pokémon Village', x: 1112, y: 480, w: 148, areas: ['Pokémon Village Area'] },
    { kind: 'town', id: 'pokemon-league', name: 'Pokémon League', x: 860, y: 545, w: 136, areas: [] },
    { kind: 'town', id: 'kiloude', name: 'Kiloude City', x: 1060, y: 715, areas: [],
      note: 'Reached by the TMV train from Lumiose City after the Hall of Fame.' },

    // ---- Routes
    { kind: 'route', id: 'route-1', name: 'Route 1', points: [[520, 737], [520, 695]], areas: [] },
    { kind: 'route', id: 'route-2', name: 'Route 2', points: [[520, 665], [520, 608]], areas: [r(2)] },
    { kind: 'route', id: 'route-3', name: 'Route 3', points: [[528, 600], [600, 600], [600, 575]], areas: [r(3)] },
    { kind: 'route', id: 'route-4', name: 'Route 4', points: [[600, 545], [600, 415]], areas: [r(4)] },
    { kind: 'route', id: 'route-5', name: 'Route 5', points: [[540, 408], [480, 470], [432, 470]], areas: [r(5)] },
    { kind: 'route', id: 'route-6', name: 'Route 6', points: [[380, 455], [380, 338]], areas: [r(6)] },
    { kind: 'route', id: 'route-7', name: 'Route 7', points: [[380, 485], [380, 540], [338, 556]], areas: [r(7)] },
    // Route 8: from Connecting Cave to the coast, then north to Cyllage and south to Ambrette.
    { kind: 'route', id: 'route-8', name: 'Route 8', points: [[322, 560], [200, 560], [200, 435], [200, 625]], areas: [r(8)] },
    { kind: 'route', id: 'route-9', name: 'Route 9', points: [[252, 640], [332, 640]], areas: [r(9)] },
    { kind: 'route', id: 'route-10', name: 'Route 10', points: [[200, 405], [200, 285]], areas: [r(10)] },
    { kind: 'route', id: 'route-11', name: 'Route 11', points: [[252, 270], [332, 270]], areas: [r(11)] },
    { kind: 'route', id: 'route-12', name: 'Route 12', points: [[322, 150], [548, 150]], areas: [r(12)] },
    { kind: 'route', id: 'route-13', name: 'Route 13', points: [[600, 165], [600, 385]], areas: [r(13)] },
    { kind: 'route', id: 'route-14', name: 'Route 14', points: [[650, 385], [740, 295]], areas: [r(14)] },
    { kind: 'route', id: 'route-15', name: 'Route 15', points: [[832, 280], [900, 280]], areas: [r(15)] },
    { kind: 'route', id: 'route-16', name: 'Route 16', points: [[900, 280], [900, 170]], areas: [r(16)] },
    { kind: 'route', id: 'route-17', name: 'Route 17', points: [[956, 155], [1028, 155]], areas: [r(17)] },
    { kind: 'route', id: 'route-18', name: 'Route 18', points: [[1080, 170], [1080, 300], [1030, 345]], areas: [r(18)] },
    { kind: 'route', id: 'route-19', name: 'Route 19', points: [[1010, 375], [1010, 585]], areas: [r(19)] },
    { kind: 'route', id: 'route-20', name: 'Route 20', points: [[1062, 600], [1112, 600], [1112, 495]], areas: [r(20)] },
    { kind: 'route', id: 'route-21', name: 'Route 21', points: [[958, 600], [868, 610]], areas: [r(21)] },
    { kind: 'route', id: 'route-22', name: 'Route 22', points: [[652, 570], [750, 610], [852, 610]], areas: [r(22)] },

    // ---- Caves, buildings and landmarks
    { kind: 'spot', id: 'santalune-forest', name: 'Santalune Forest', x: 520, y: 600, side: 'left', areas: ['Santalune Forest Area'] },
    { kind: 'spot', id: 'parfum-palace', name: 'Parfum Palace', x: 380, y: 330, side: 'above', areas: ['Parfum Palace Area'] },
    { kind: 'spot', id: 'berry-fields', name: 'Berry Fields', x: 430, y: 515, side: 'right', areas: ['Kalos Berry Fields Area'],
      note: 'The Berry farm on Route 7: Pokémon hide in the Berry trees.' },
    { kind: 'spot', id: 'connecting-cave', name: 'Connecting Cave', x: 330, y: 560, side: 'below', areas: ['Connecting Cave Area'] },
    { kind: 'spot', id: 'glittering-cave', name: 'Glittering Cave', x: 340, y: 640, side: 'right',
      areas: ['Glittering Cave Unknown Area 303', 'Glittering Cave Unknown Area 304'], subNames: part('Glittering Cave', [303, 304]) },
    { kind: 'spot', id: 'team-flare-hq', name: 'Team Flare HQ', x: 150, y: 300, side: 'left', areas: ['Team Flare Secret HQ Area'],
      note: 'Under Geosenge Town. Xerneas (X) or Yveltal (Y) waits at the end.' },
    { kind: 'spot', id: 'reflection-cave', name: 'Reflection Cave', x: 340, y: 270, side: 'right',
      areas: [305, 306, 307, 308].map((n) => `Reflection Cave Unknown Area ${n}`), subNames: part('Reflection Cave', [305, 306, 307, 308]) },
    { kind: 'spot', id: 'tower-of-mastery', name: 'Tower of Mastery', x: 190, y: 105, side: 'left', areas: ['Tower of Mastery Area'],
      note: 'Korrina gives a Lucario.' },
    { kind: 'spot', id: 'azure-bay', name: 'Azure Bay', x: 420, y: 70, side: 'left', areas: ['Azure Bay Area'] },
    { kind: 'spot', id: 'sea-spirits-den', name: "Sea Spirit's Den", x: 470, y: 50, side: 'right', areas: ["Sea Spirit's Den Area"], post: [XY],
      note: 'In Azure Bay. After the Hall of Fame a legendary bird roams Kalos (Articuno with Chespin, Zapdos with Fennekin, Moltres with Froakie); after enough meetings it waits here.' },
    { kind: 'spot', id: 'lost-hotel', name: 'Lost Hotel', x: 900, y: 310, side: 'below', areas: ['Lost Hotel Area'] },
    { kind: 'spot', id: 'frost-cavern', name: 'Frost Cavern', x: 900, y: 100, side: 'right',
      areas: [313, 314, 315, 316, 317].map((n) => `Frost Cavern Unknown Area ${n}`), subNames: part('Frost Cavern', [313, 314, 315, 316, 317]) },
    { kind: 'spot', id: 'terminus-cave', name: 'Terminus Cave', x: 1140, y: 280, side: 'below',
      areas: ['Terminus Cave 1F', 'Terminus Cave B1F Left', 'Terminus Cave B1F Right', 'Terminus Cave B2F', "Terminus Cave Zygarde's Chamber"],
      subNames: { 'Terminus Cave B1F Left': 'B1F, left', 'Terminus Cave B1F Right': 'B1F, right' },
      note: 'Off Route 18. The deepest chamber, with Zygarde, opens after the Hall of Fame.' },
    { kind: 'spot', id: 'unknown-dungeon', name: 'Unknown Dungeon', x: 1160, y: 410, side: 'left', areas: ['Unknown Dungeon Area'], post: [XY],
      note: 'Mewtwo. Behind the Pokémon Village waterfall; open only to Trainers in the Hall of Fame.' },
    { kind: 'spot', id: 'victory-road', name: 'Victory Road', x: 860, y: 610, side: 'below',
      areas: ['Kalos Victory Road Outside', ...[322, 324, 326, 328].map((n) => `Kalos Victory Road Unknown Area ${n}`)],
      subNames: { 'Kalos Victory Road Outside': 'Outside', ...part('Kalos Victory Road', [322, 324, 326, 328]) } },
    { kind: 'spot', id: 'friend-safari', name: 'Friend Safari', x: 1165, y: 757, side: 'left', areas: safari, post: [XY],
      note: 'In Kiloude City, after the Hall of Fame. Each zone is a type; which Pokémon appear depends on your 3DS friends.' },

    // ---- Not on the map
    { kind: 'elsewhere', id: 'roaming', name: 'Roaming Kalos', areas: ['Roaming Kalos Area'], post: [XY],
      note: 'After the Hall of Fame one legendary bird roams Kalos (it depends on your starter). It flees every time until it settles in Sea Spirit’s Den.' },
  ],
  laterRows: [
    // Zygarde's chamber, the deepest part of Terminus Cave, opens after the Hall of Fame.
    { game: XY, area: "Terminus Cave Zygarde's Chamber", stage: 'post' },
  ],
  sources: 'Places after the Hall of Fame: Bulbapedia and Serebii.',
};
