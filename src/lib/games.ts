// The games on the home page: one card per release (paired versions share a
// card), each with its cover Pokémon and the regional dexes it opens.
// Pure data and helpers; no file access, so the unit tests can import it.

export interface Cover {
  /** A data/pokemon/ slug (a form, when the cover shows one). */
  form: string;
  /** The version's colour, behind its cover Pokémon. */
  color: string;
}

export interface Game {
  /** URL slug: /games/<slug>/. */
  slug: string;
  name: string;
  generation: number;
  region: string;
  /** PokeAPI pokedex slugs, in the order the page lists them. */
  dexes: string[];
  /**
   * For a game with no Pokédex of its own (Colosseum, XD): the PokeAPI
   * version whose encounters list what you can get there. The page shows
   * those Pokémon in national order instead of a regional dex.
   */
  encounters?: string;
  /** One per version: [Red, Blue], or one for a single game. */
  covers: Cover[];
}

const c = (form: string, color: string): Cover => ({ form, color });

// Single-player games only (no Champions). Version colours are picked to
// match each game's own branding. Japan-only Red/Green/Blue share Red/Blue's
// Kanto dex, so they get no card. DLC dexes belong to their base game's card.
export const GAMES: Game[] = [
  { slug: 'red-blue', name: 'Red · Blue', generation: 1, region: 'Kanto', dexes: ['kanto'], covers: [c('charizard', '#d8352f'), c('blastoise', '#2f63c4')] },
  { slug: 'yellow', name: 'Yellow', generation: 1, region: 'Kanto', dexes: ['kanto'], covers: [c('pikachu', '#f1c40f')] },
  { slug: 'gold-silver', name: 'Gold · Silver', generation: 2, region: 'Johto', dexes: ['original-johto'], covers: [c('ho-oh', '#c9a227'), c('lugia', '#a7b1bd')] },
  { slug: 'crystal', name: 'Crystal', generation: 2, region: 'Johto', dexes: ['original-johto'], covers: [c('suicune', '#5fb8dc')] },
  { slug: 'ruby-sapphire', name: 'Ruby · Sapphire', generation: 3, region: 'Hoenn', dexes: ['hoenn'], covers: [c('groudon', '#b8233a'), c('kyogre', '#2a52a3')] },
  { slug: 'emerald', name: 'Emerald', generation: 3, region: 'Hoenn', dexes: ['hoenn'], covers: [c('rayquaza', '#2e9a5a')] },
  { slug: 'colosseum', name: 'Colosseum', generation: 3, region: 'Orre', dexes: [], encounters: 'colosseum', covers: [c('espeon', '#b77fc2'), c('umbreon', '#2c3142')] },
  { slug: 'xd', name: 'XD: Gale of Darkness', generation: 3, region: 'Orre', dexes: [], encounters: 'xd', covers: [c('lugia', '#3d2c63')] },
  { slug: 'firered-leafgreen', name: 'FireRed · LeafGreen', generation: 3, region: 'Kanto', dexes: ['kanto'], covers: [c('charizard', '#ec5b2a'), c('venusaur', '#62a845')] },
  { slug: 'diamond-pearl', name: 'Diamond · Pearl', generation: 4, region: 'Sinnoh', dexes: ['original-sinnoh'], covers: [c('dialga', '#7fa6d6'), c('palkia', '#e2a9c0')] },
  { slug: 'platinum', name: 'Platinum', generation: 4, region: 'Sinnoh', dexes: ['extended-sinnoh'], covers: [c('giratina-origin', '#8a8d96')] },
  { slug: 'heartgold-soulsilver', name: 'HeartGold · SoulSilver', generation: 4, region: 'Johto', dexes: ['updated-johto'], covers: [c('ho-oh', '#d4a82a'), c('lugia', '#aeb9c4')] },
  { slug: 'black-white', name: 'Black · White', generation: 5, region: 'Unova', dexes: ['original-unova'], covers: [c('reshiram', '#3a3a3a'), c('zekrom', '#d9d9d9')] },
  { slug: 'black-2-white-2', name: 'Black 2 · White 2', generation: 5, region: 'Unova', dexes: ['updated-unova'], covers: [c('kyurem-black', '#25344f'), c('kyurem-white', '#e3dde6')] },
  { slug: 'x-y', name: 'X · Y', generation: 6, region: 'Kalos', dexes: ['kalos-central', 'kalos-coastal', 'kalos-mountain'], covers: [c('xerneas', '#1f5fae'), c('yveltal', '#c22c3b')] },
  { slug: 'omega-ruby-alpha-sapphire', name: 'Omega Ruby · Alpha Sapphire', generation: 6, region: 'Hoenn', dexes: ['updated-hoenn'], covers: [c('groudon-primal', '#b52e2e'), c('kyogre-primal', '#2b5aa6')] },
  { slug: 'sun-moon', name: 'Sun · Moon', generation: 7, region: 'Alola', dexes: ['original-alola'], covers: [c('solgaleo', '#f08a24'), c('lunala', '#5a4fb0')] },
  { slug: 'ultra-sun-ultra-moon', name: 'Ultra Sun · Ultra Moon', generation: 7, region: 'Alola', dexes: ['updated-alola'], covers: [c('necrozma-dusk', '#e3621e'), c('necrozma-dawn', '#3a3f9a')] },
  { slug: 'lets-go', name: 'Let’s Go, Pikachu! · Let’s Go, Eevee!', generation: 7, region: 'Kanto', dexes: ['letsgo-kanto'], covers: [c('pikachu-starter', '#f3cf3a'), c('eevee-starter', '#b77b48')] },
  { slug: 'sword-shield', name: 'Sword · Shield', generation: 8, region: 'Galar', dexes: ['galar', 'isle-of-armor', 'crown-tundra'], covers: [c('zacian-crowned', '#2a8fd6'), c('zamazenta-crowned', '#c43a66')] },
  { slug: 'brilliant-diamond-shining-pearl', name: 'Brilliant Diamond · Shining Pearl', generation: 8, region: 'Sinnoh', dexes: ['original-sinnoh'], covers: [c('dialga', '#4a7fc8'), c('palkia', '#d98fb0')] },
  { slug: 'legends-arceus', name: 'Legends: Arceus', generation: 8, region: 'Hisui', dexes: ['hisui'], covers: [c('arceus', '#c8b07a')] },
  { slug: 'scarlet-violet', name: 'Scarlet · Violet', generation: 9, region: 'Paldea', dexes: ['paldea', 'kitakami', 'blueberry'], covers: [c('koraidon', '#d6453d'), c('miraidon', '#7a4fb0')] },
  { slug: 'legends-za', name: 'Legends: Z-A', generation: 9, region: 'Kalos', dexes: ['lumiose-city', 'hyperspace'], covers: [c('zygarde-50', '#2f9a6a')] },
];

/** Readable section titles for each dex (PokeAPI's names are terse). */
export const DEX_TITLE: Record<string, string> = {
  kanto: 'Kanto', 'original-johto': 'Johto', hoenn: 'Hoenn', 'original-sinnoh': 'Sinnoh',
  'extended-sinnoh': 'Sinnoh', 'updated-johto': 'Johto', 'original-unova': 'Unova', 'updated-unova': 'Unova',
  'kalos-central': 'Central Kalos', 'kalos-coastal': 'Coastal Kalos', 'kalos-mountain': 'Mountain Kalos',
  'updated-hoenn': 'Hoenn', 'original-alola': 'Alola', 'updated-alola': 'Alola', 'letsgo-kanto': 'Kanto',
  galar: 'Galar', 'isle-of-armor': 'The Isle of Armor', 'crown-tundra': 'The Crown Tundra', hisui: 'Hisui',
  paldea: 'Paldea', kitakami: 'Kitakami (The Teal Mask)', blueberry: 'Blueberry Academy (The Indigo Disk)',
  'lumiose-city': 'Lumiose City', hyperspace: 'Hyperspace Lumiose (Mega Dimension)',
};

export interface DexEntry<S> { number: number; species: S }
export interface DexSection<S> { dex: string; title: string; entries: DexEntry<S>[] }

/**
 * One section per dex of a game, each in regional order. A species can be in
 * more than one section (Paldea and Kitakami overlap); `ids` counts it once.
 */
export function gameSections<S extends { id: number; dexNumbers: Record<string, number> }>(game: Game, species: S[]) {
  const sections: DexSection<S>[] = game.dexes.map((dex) => ({
    dex,
    title: DEX_TITLE[dex] ?? dex,
    entries: species
      .filter((s) => s.dexNumbers[dex] !== undefined)
      .map((s) => ({ number: s.dexNumbers[dex], species: s }))
      .sort((a, b) => a.number - b.number || a.species.id - b.species.id),
  }));
  const ids = [...new Set(sections.flatMap((s) => s.entries.map((e) => e.species.id)))];
  return { sections, ids };
}

/** How a Pokémon is obtained in an encounter-listed game, by PokeAPI method name. */
// "Shadow Gift": XD's Togepi, given by Hordel (marked by the pipeline).
const SHADOW_METHODS = new Set(['Snag', 'Snag Rematch', 'Shadow Gift']);
/** Encounter condition the pipeline adds to Colosseum's Japan-only e-Reader Shadow Pokémon. */
export const JAPAN_ONLY = 'Japan only (e-Reader)';
const OTHER_LABEL: Record<string, string> = { Gift: 'gifts', 'NPC Trade': 'trades', Pokespot: 'Poké Spots' };

/**
 * Sections for a game listed by encounters (Colosseum, XD): Shadow Pokémon
 * to snag, then everything else (gifts, trades, Poké Spots), each in national
 * order. `methods` maps a species slug to the encounter methods it has there;
 * a species with both kinds is listed in both sections.
 */
export function encounterSections<S extends { id: number; slug: string }>(species: S[], methods: Map<string, Set<string>>) {
  const shadow: DexEntry<S>[] = [], other: DexEntry<S>[] = [];
  const otherKinds = new Set<string>();
  for (const s of species) {
    const m = methods.get(s.slug);
    if (!m) continue;
    if ([...m].some((x) => SHADOW_METHODS.has(x))) shadow.push({ number: s.id, species: s });
    const rest = [...m].filter((x) => !SHADOW_METHODS.has(x));
    if (rest.length) {
      other.push({ number: s.id, species: s });
      for (const x of rest) otherKinds.add(OTHER_LABEL[x] ?? x.toLowerCase());
    }
  }
  const kinds = Object.values(OTHER_LABEL).filter((k) => otherKinds.has(k))
    .concat([...otherKinds].filter((k) => !Object.values(OTHER_LABEL).includes(k)));
  const otherTitle = kinds.length === 0 ? 'Other Pokémon'
    : (kinds.length === 1 ? kinds[0] : `${kinds.slice(0, -1).join(', ')} and ${kinds.at(-1)}`).replace(/^./, (ch) => ch.toUpperCase());
  const byId = (a: DexEntry<S>, b: DexEntry<S>) => a.number - b.number;
  const sections: DexSection<S>[] = [
    { dex: 'shadow', title: 'Shadow Pokémon', entries: shadow.sort(byId) },
    { dex: 'other', title: otherTitle, entries: other.sort(byId) },
  ].filter((x) => x.entries.length > 0);
  const ids = [...new Set(sections.flatMap((x) => x.entries.map((e) => e.species.id)))];
  return { sections, ids };
}

/** "#001": regional numbers use three digits, like the games. */
export const regionalNumber = (n: number) => '#' + String(n).padStart(3, '0');

/**
 * The PokeAPI sprite set (a key of a form's spritesByGen) that shows each
 * game's own sprites. Black 2 / White 2 reuse Black / White's. Colosseum and
 * XD have none (3-D models). A dex uses its set only when it covers most of
 * the dex (see SPRITE_COVERAGE); PokeAPI's later sets are sparse.
 */
export const SPRITE_SET: Record<string, string> = {
  'red-blue': 'red-blue', yellow: 'yellow', 'gold-silver': 'gold', crystal: 'crystal',
  'ruby-sapphire': 'ruby-sapphire', emerald: 'emerald', 'firered-leafgreen': 'firered-leafgreen',
  'diamond-pearl': 'diamond-pearl', platinum: 'platinum', 'heartgold-soulsilver': 'heartgold-soulsilver',
  'black-white': 'black-white', 'black-2-white-2': 'black-white', 'x-y': 'x-y',
  'omega-ruby-alpha-sapphire': 'omega-ruby-alpha-sapphire', 'ultra-sun-ultra-moon': 'ultra-sun-ultra-moon',
  'lets-go': 'lets-go-pikachu-lets-go-eevee', 'sword-shield': 'sword-shield',
  'brilliant-diamond-shining-pearl': 'brilliant-diamond-shining-pearl', 'legends-arceus': 'legends-arceus',
  'scarlet-violet': 'scarlet-violet', 'legends-za': 'legends-za',
};
/** Share of a dex that must have the game's own sprite before the dex uses them. */
export const SPRITE_COVERAGE = 0.9;
/** Sets drawn as pixel art (Generations I–V), scaled without smoothing. */
const PIXEL_GENS = new Set(['1', '2', '3', '4', '5']);

type SpritesByGen = Record<string, Record<string, { normal: string | null; shiny: string | null }>>;

/** A form's sprite in one sprite set, and whether it is pixel art; null if the set has none. */
export function spriteIn(spritesByGen: SpritesByGen, set: string): { src: string; pixel: boolean } | null {
  for (const [gen, sets] of Object.entries(spritesByGen)) {
    const s = sets[set]?.normal;
    if (s) return { src: s, pixel: PIXEL_GENS.has(gen) };
  }
  return null;
}
