// Orre for Colosseum and XD: Gale of Darkness, an original schematic. Orre is
// a desert with no numbered routes: towns and landmarks joined by roads you
// cross on a scooter (drawn as plain grey roads with no tag). West: Snagem
// Hideout, Outskirt Stand and Phenac City; middle: Pyrite Town and Mt.
// Battle; east: Agate Village, Realgam Tower and (XD) Gateon Port, with
// Citadark Isle off the north-east coast. Coordinates are in a 1000 × 650 box.
//
// Most Pokémon here are Shadow Pokémon snagged from trainers ("Snag"); the
// few wild ones are XD's Poké Spots. Post-game rows follow Bulbapedia and
// Serebii.
import type { RegionMap, Route } from './types.ts';

const C = 'colosseum';
const XD = 'xd';

/** A road between places: no encounters of its own, no tag. */
const road = (id: string, points: [number, number][], games?: string[]): Route =>
  ({ kind: 'route', id: `road-${id}`, name: 'Road', label: '', points, areas: [], ...(games ? { games } : {}) });

export const ORRE: RegionMap = {
  slug: 'orre',
  name: 'Orre',
  games: [C, XD],
  width: 1000,
  height: 650,
  land: [
    // The desert, with the sea to the east.
    [[15, 15], [730, 15], [780, 70], [930, 90], [935, 250], [890, 300], [950, 340], [960, 500], [985, 540], [975, 635], [15, 635]],
    // Citadark Isle (XD only).
    { points: [[905, 22], [978, 22], [978, 78], [905, 78]], games: [XD] },
  ],
  places: [
    // ---- Roads
    road('snagem-outskirt', [[110, 162], [110, 250], [138, 250]]),
    road('outskirt-phenac', [[200, 265], [200, 455]]),
    road('outskirt-lab', [[262, 250], [380, 250], [380, 142]], [C]),
    road('outskirt-cipher-lab', [[200, 360], [318, 360]], [XD]),
    road('phenac-pyrite', [[252, 470], [468, 470]]),
    road('pyrite-battle', [[520, 455], [520, 112]]),
    road('pyrite-agate', [[520, 290], [740, 290], [740, 225]]),
    road('agate-gateon', [[798, 210], [860, 210], [860, 135]], [XD]),
    road('agate-key-lair', [[860, 210], [860, 368]], [XD]),
    road('pyrite-realgam', [[572, 470], [760, 470], [760, 528]]),
    road('realgam-hq', [[760, 552], [760, 610], [848, 610]], [XD]),

    // ---- Towns
    { kind: 'town', id: 'outskirt-stand', name: 'Outskirt Stand', x: 200, y: 250, w: 124,
      areas: ['Outskirt Stand Outside', 'Outskirt Stand Inside'],
      subNames: { 'Outskirt Stand Outside': 'Outside', 'Outskirt Stand Inside': 'Inside' } },
    { kind: 'town', id: 'phenac', name: 'Phenac City', x: 200, y: 470, w: 104,
      areas: ['Phenac City East Exit', 'Phenac City South Exit', 'Phenac City West Exit', "Phenac City Mayor's House",
        'Phenac City Prestige Precept Center', 'Phenac City Stadium', 'Phenac City Stadium Outside'],
      subNames: { "Phenac City Mayor's House": 'Mayor’s house', 'Phenac City Stadium Outside': 'Outside the Stadium' } },
    { kind: 'town', id: 'pyrite', name: 'Pyrite Town', x: 520, y: 470, w: 104,
      areas: ['Pyrite Town Entrance', 'Pyrite Town Duel Square', "Pyrite Town Duking's House", 'Pyrite Town Colosseum'],
      subNames: { "Pyrite Town Duking's House": 'Duking’s house' } },
    { kind: 'town', id: 'agate', name: 'Agate Village', x: 740, y: 210, w: 116, areas: [] },
    { kind: 'town', id: 'gateon-port', name: 'Gateon Port', x: 860, y: 120, w: 100, games: [XD],
      areas: ['Gateon Port Across Bridge', 'Gateon Port Lighthouse Top'],
      subNames: { 'Gateon Port Across Bridge': 'Across the bridge', 'Gateon Port Lighthouse Top': 'Top of the lighthouse' } },

    // ---- Landmarks
    { kind: 'spot', id: 'snagem-hideout', name: 'Snagem Hideout', x: 110, y: 150, side: 'above', areas: ['Snagem Hideout 1F', 'Snagem Hideout 2F'] },
    { kind: 'spot', id: 'shadow-lab', name: 'Shadow Pokémon Lab', x: 380, y: 130, side: 'above', games: [C],
      areas: ['Shadow Pokémon Lab B1F', 'Shadow Pokémon Lab B2F'] },
    { kind: 'spot', id: 'cipher-lab', name: 'Cipher Lab', x: 330, y: 360, side: 'right', games: [XD],
      areas: ['Cipher Lab Outside', 'Cipher Lab B1F', 'Cipher Lab B2F'] },
    { kind: 'spot', id: 'mt-battle', name: 'Mt. Battle', x: 520, y: 100, side: 'above',
      areas: ['Mt. Battle 10F', 'Mt. Battle 100F', 'Mt. Battle Lobby'],
      note: 'A tower of 100 trainers. Clearing it earns a reward: Ho-Oh in Colosseum (once every Shadow Pokémon is snagged), a Johto starter in XD.' },
    { kind: 'spot', id: 'pyrite-building', name: 'Pyrite Building', x: 480, y: 520, side: 'left', games: [C], areas: ['Pyrite Bldg 1F', 'Pyrite Bldg 4F'],
      subNames: { 'Pyrite Bldg 1F': '1F', 'Pyrite Bldg 4F': '4F' } },
    { kind: 'spot', id: 'pyrite-cave', name: 'Pyrite Cave', x: 480, y: 560, side: 'left', games: [C],
      areas: ['Pyrite Cave Outside', 'Pyrite Cave B1F', 'Pyrite Cave South Sewers', 'Pyrite Cave B1F Post Sewers', "Pyrite Cave Miror B.'s Hideout"],
      subNames: { 'Pyrite Cave B1F Post Sewers': 'B1F, past the sewers', "Pyrite Cave Miror B.'s Hideout": 'Miror B.’s hideout' } },
    { kind: 'spot', id: 'the-under', name: 'The Under', x: 560, y: 545, side: 'right', games: [C],
      areas: ['The Under Area', 'The Under Subway', 'The Under Tv Studio', 'The Under Deep Colosseum'],
      subNames: { 'The Under Area': 'Town', 'The Under Tv Studio': 'TV studio' } },
    { kind: 'spot', id: 'onbs', name: 'ONBS', x: 560, y: 515, side: 'right', games: [XD], areas: ['ONBS 2F', 'ONBS 3F', 'ONBS 4F', 'ONBS Roof'],
      note: 'The Orre Network Broadcasting System, in Pyrite Town.' },
    { kind: 'spot', id: 'relic-forest', name: 'Relic Forest', x: 700, y: 150, side: 'left', areas: ['Agate Village Relic Forest'],
      note: 'Beside Agate Village, home of the Relic Stone.' },
    { kind: 'spot', id: 'realgam-tower', name: 'Realgam Tower', x: 760, y: 540, side: 'right', areas: ['Realgam Tower Area', 'Realgam Tower Colosseum'],
      subNames: { 'Realgam Tower Area': 'Tower' } },
    { kind: 'spot', id: 'cipher-key-lair', name: 'Cipher Key Lair', x: 860, y: 380, side: 'left', games: [XD],
      areas: ['Cipher Key Lair Outside', 'Cipher Key Lair 1F', 'Cipher Key Lair 2F', 'Cipher Key Lair 3F', 'Cipher Key Lair 4F', 'Cipher Key Lair 5F', 'Cipher Key Lair Roof'] },
    { kind: 'spot', id: 'citadark-isle', name: 'Citadark Isle', x: 940, y: 45, side: 'below', games: [XD],
      areas: ['Citadark Isle Outside', 'Citadark Isle B1F', 'Citadark Isle 1F', 'Citadark Isle 2F', 'Citadark Isle 3F', 'Citadark Isle 6F',
        'Citadark Isle Dome Exterior', 'Citadark Isle Dome B1F', 'Citadark Isle Dome 1F', 'Citadark Isle Dome 2F'],
      note: 'Cipher’s island fortress, reached by boat from Gateon Port.' },
    { kind: 'spot', id: 'hq-lab', name: 'Pokémon HQ Lab', x: 860, y: 610, side: 'above', games: [XD],
      areas: ['Pokémon HQ Lab Area', 'Pokémon HQ Lab Outside'], subNames: { 'Pokémon HQ Lab Area': 'Inside' } },
    { kind: 'spot', id: 'rock-poke-spot', name: 'Rock Poké Spot', x: 270, y: 80, side: 'right', games: [XD], areas: ['Poké Spot Rock'],
      note: 'Wild Pokémon come to a Poké Snack left here.' },
    { kind: 'spot', id: 'oasis-poke-spot', name: 'Oasis Poké Spot', x: 320, y: 580, side: 'right', games: [XD], areas: ['Poké Spot Oasis'],
      note: 'Wild Pokémon come to a Poké Snack left here.' },
    { kind: 'spot', id: 'cave-poke-spot', name: 'Cave Poké Spot', x: 595, y: 380, side: 'right', games: [XD], areas: ['Poké Spot Cave'],
      note: 'Wild Pokémon come to a Poké Snack left here.' },

    // ---- Not on the map
    { kind: 'elsewhere', id: 'card-e-room', name: 'Card e Room (Japan only)', areas: ['Phenac City Card E Room'], games: [C], event: [C],
      note: 'A room in Phenac City whose Shadow Pokémon came on e-Reader cards, sold only in Japan. Not in the games sold elsewhere.' },
  ],
  laterRows: [
    // Ho-Oh: Mt. Battle's reward once every Shadow Pokémon is snagged, after the story.
    { game: C, area: 'Mt. Battle 100F', species: ['ho-oh'], stage: 'post' },
    // Dragonite waits atop the lighthouse once every other Shadow Pokémon is snagged.
    { game: XD, area: 'Gateon Port Lighthouse Top', species: ['dragonite'], stage: 'post' },
    // Hordel gives a Shadow Togepi after the story; the Elekid trade asks for it.
    { game: XD, area: 'Outskirt Stand Inside', stage: 'post' },
  ],
  sources: 'Post-game rows and places: Bulbapedia and Serebii. Shadow Pokémon are snagged from trainers; the Card e Room’s Japan-only e-Reader Pokémon are listed as events.',
};
