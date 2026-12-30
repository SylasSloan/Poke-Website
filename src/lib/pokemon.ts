// Pure helpers for the Pokémon pages: stat ranges, type defenses, display
// formatting, Mega stones, TM labels, evolution conditions and encounters.
// No file or DOM access here, so everything is unit tested in
// tests/pokemon.test.ts (`npm test`).

export type StatKey = 'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe';
export const STAT_KEYS: StatKey[] = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
export const STAT_LABEL: Record<StatKey, string> = {
  hp: 'HP', atk: 'Attack', def: 'Defense', spa: 'Sp. Atk', spd: 'Sp. Def', spe: 'Speed',
};

const ROMAN_GEN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

/** "In Generation I" for Gen 1, else "Up to Generation V": when an older value applied. */
export const upTo = (gen: number) => (gen === 1 ? 'In Generation I' : `Up to Generation ${ROMAN_GEN[gen] ?? gen}`);

/** Older stats as lines: "Up to Generation V: Defense 30, Sp. Def 40". */
export function pastStatLines(past: { generation: number; stats: Record<string, number | undefined> }[] | undefined): string[] {
  return (past ?? []).map((p) => `${upTo(p.generation)}: ` + Object.entries(p.stats)
    .map(([k, v]) => `${k === 'special' ? 'Special' : STAT_LABEL[k as StatKey]} ${v}`).join(', '));
}

// ---------------------------------------------------------------- stats

/**
 * Lowest and highest possible stat at a level (see design/PLAN.md):
 * min = hindering nature, 0 IV, 0 EV; max = helpful nature, 31 IV, 252 EV.
 * HP ignores nature. A base HP of 1 (Shedinja) is always 1.
 */
export function statRange(base: number, stat: StatKey, level: number): [number, number] {
  const core = (iv: number, ev: number) => Math.floor(((2 * base + iv + Math.floor(ev / 4)) * level) / 100);
  if (stat === 'hp') {
    if (base === 1) return [1, 1];
    return [core(0, 0) + level + 10, core(31, 252) + level + 10];
  }
  return [Math.floor((core(0, 0) + 5) * 0.9), Math.floor((core(31, 252) + 5) * 1.1)];
}

// ---------------------------------------------------------------- types

/** Attacking type -> defending type -> multiplier (types.json `damageTo`). */
export type TypeChart = Record<string, Record<string, number>>;

/** Multiplier each attacking type deals to a Pokémon with these types, in chart order. */
export function typeDefenses(chart: TypeChart, order: readonly string[], defending: string[]): { type: string; mult: number }[] {
  return order.map((atk) => ({
    type: atk,
    mult: defending.reduce((acc, def) => acc * (chart[atk]?.[def] ?? 1), 1),
  }));
}

export function multLabel(mult: number): string {
  if (mult === 1) return '';
  if (mult === 0.25) return '¼';
  if (mult === 0.5) return '½';
  return String(mult);
}

// ---------------------------------------------------------------- formatting

/** Height in decimetres -> "1.7 m (5′07″)". */
export function formatHeight(dm: number): string {
  const totalIn = Math.round((dm * 10) / 2.54);
  const ft = Math.floor(totalIn / 12);
  const inch = totalIn % 12;
  return `${(dm / 10).toFixed(1)} m (${ft}′${String(inch).padStart(2, '0')}″)`;
}

/** Weight in hectograms -> "90.5 kg (199.5 lb)". */
export function formatWeight(hg: number): string {
  return `${(hg / 10).toFixed(1)} kg (${((hg / 10) * 2.20462).toFixed(1)} lb)`;
}

/** PokeAPI gender rate (female eighths, -1 = genderless). */
export function genderText(rate: number): string {
  if (rate < 0) return 'Genderless';
  if (rate === 0) return '100% ♂';
  if (rate === 8) return '100% ♀';
  const f = (rate / 8) * 100;
  const fmt = (n: number) => String(Number(n.toFixed(1)));
  return `${fmt(100 - f)}% ♂ · ${fmt(f)}% ♀`;
}

export function evYieldText(ev: Partial<Record<StatKey, number>>): string {
  const parts = STAT_KEYS.filter((k) => ev[k]).map((k) => `${ev[k]} ${STAT_LABEL[k]}`);
  return parts.length ? parts.join(', ') : '—';
}

const GROWTH: Record<string, string> = {
  'slow-then-very-fast': 'Erratic', 'fast-then-very-slow': 'Fluctuating',
};
export function growthRateName(slug: string): string {
  return GROWTH[slug] ?? titleCase(slug);
}

// In-game names for PokeAPI's egg group slugs.
const EGG: Record<string, string> = {
  ground: 'Field', plant: 'Grass', humanshape: 'Human-Like', indeterminate: 'Amorphous',
  'no-eggs': 'Undiscovered', water1: 'Water 1', water2: 'Water 2', water3: 'Water 3',
};
export function eggGroupName(slug: string): string {
  return EGG[slug] ?? titleCase(slug);
}

// Title case for PokeAPI slugs: "hall-of-fame" -> "Hall of Fame",
// "ss-anne" -> "S.S. Anne", "sos-from-bubbling" -> "SOS from Bubbling".
const SMALL_WORDS = new Set(['a', 'an', 'and', 'as', 'at', 'by', 'for', 'from', 'in', 'of', 'on', 'or', 'the', 'to', 'with']);
const SPECIAL_WORDS: Record<string, string> = { sos: 'SOS', tm: 'TM', hm: 'HM', tr: 'TR', pp: 'PP', hp: 'HP', npc: 'NPC', pwt: 'PWT', ss: 'S.S.' };

export function titleCase(slug: string): string {
  return slug.split('-').map((w, i) => {
    if (!w) return w;
    if (SPECIAL_WORDS[w]) return SPECIAL_WORDS[w];
    if (i > 0 && SMALL_WORDS.has(w)) return w;
    return w[0].toUpperCase() + w.slice(1);
  }).join(' ');
}

// ---------------------------------------------------------------- games

export interface VersionGroup {
  slug: string;
  name: string;
  generation: number;
  order: number;
  versions: string[];
  pokedexes: string[];
}

/** Japan-only releases: their moves match the international games, so they get no move tabs. */
export const SKIPPED_MOVE_GAMES = new Set(['red-green-japan', 'blue-japan']);

/**
 * Display name for every version slug. Version-group names list their
 * versions in order ("Red · Blue"), so they are split to name each version.
 */
export function versionNames(groups: VersionGroup[]): Map<string, string> {
  const out = new Map<string, string>();
  for (const g of groups) {
    const parts = g.name.split(' · ');
    g.versions.forEach((v, i) => {
      let name = parts.length === g.versions.length ? parts[i] : titleCase(v);
      if (v.endsWith('-japan')) name += ' (Japan)';
      out.set(v, name);
    });
  }
  return out;
}

/** "TM01" in most games, "TM001" in games with 100+ TMs; a bare "TM" stays as is. */
export function tmLabel(raw: string, versionGroup: string): { label: string; kind: string; num: number } {
  const m = /^([A-Z]+)(\d+)$/.exec(raw);
  if (!m) return { label: raw, kind: raw, num: Infinity };
  const width = versionGroup === 'scarlet-violet' || versionGroup === 'legends-za' ? 3 : 2;
  const num = Number(m[2]);
  return { label: m[1] + String(num).padStart(width, '0'), kind: m[1], num };
}

const MACHINE_ORDER = ['TM', 'TR', 'HM'];
export function compareMachines(a: { kind: string; num: number }, b: { kind: string; num: number }): number {
  const ka = MACHINE_ORDER.indexOf(a.kind), kb = MACHINE_ORDER.indexOf(b.kind);
  return (ka < 0 ? 9 : ka) - (kb < 0 ? 9 : kb) || a.num - b.num;
}

// ---------------------------------------------------------------- Mega stones

export interface StoneLike { slug: string; name: string; shortEffect: string | null }

function suffix(slug: string): string {
  const m = /-([xyz])$/.exec(slug);
  return m ? m[1] : '';
}

/**
 * The stone a Mega form holds. Most stones say "...into Mega Charizard X." in
 * their effect text; newer ones have no text, so they are matched by name:
 * the same X/Y/Z suffix and the longest shared start with the species slug
 * ("lucario-mega-z" -> "lucarionite-z").
 */
export function megaStoneFor(form: { slug: string; species: string; formName: string | null }, stones: StoneLike[]): StoneLike | null {
  if (form.formName) {
    const byText = stones.find((s) => {
      const m = /into (Mega .+?)\.?$/.exec(s.shortEffect ?? '');
      return m && m[1] === form.formName;
    });
    if (byText) return byText;
  }
  const want = suffix(form.slug);
  const root = form.species.replace(/-/g, '');
  let best: StoneLike | null = null;
  let bestLen = 3;
  for (const s of stones) {
    if (suffix(s.slug) !== want) continue;
    const stem = s.slug.replace(/-[xyz]$/, '').replace(/-/g, '');
    let n = 0;
    while (n < root.length && n < stem.length && root[n] === stem[n]) n++;
    if (n > bestLen) { best = s; bestLen = n; }
  }
  return best;
}

// ---------------------------------------------------------------- evolution

export type EvoDetail = Record<string, unknown> & { trigger?: string };

export interface EvoNames {
  item: (slug: string) => string;
  move: (slug: string) => string;
  species: (slug: string) => string;
}

const REGION_FORM: Record<string, string> = { alola: 'Alolan', galar: 'Galarian', hisui: 'Hisuian', paldea: 'Paldean' };

/** "Alolan form", "Artisan Form", "Own Tempo": which form of the Pokémon must evolve. */
function fromForm(slug: string): string | null {
  const regional = slug.match(/-(alola|galar|hisui|paldea)$/);
  if (regional) return `${REGION_FORM[regional[1]]} form`;
  if (slug.endsWith('-own-tempo')) return 'with Own Tempo';
  const named = slug.match(/-(artisan|counterfeit|white-striped)$/);
  return named ? `${titleCase(named[1])} Form` : null;
}

const TIME: Record<string, string> = { day: 'during the day', night: 'at night', dusk: 'at dusk', 'full-moon': 'at full moon' };

/** One readable condition, e.g. "Lv 36", "Thunder Stone", "Trade holding King's Rock". */
export function evoCondition(d: EvoDetail, names: EvoNames): string {
  const s = (k: string) => (typeof d[k] === 'string' ? (d[k] as string) : '');
  const parts: string[] = [];
  const extra: string[] = [];
  switch (d.trigger) {
    case 'level-up':
      parts.push(d.min_level ? `Lv ${d.min_level}` : 'Level up');
      break;
    case 'use-item':
      parts.push(names.item(s('item')));
      break;
    case 'trade':
      parts.push(d.trade_species ? `Trade for ${names.species(s('trade_species'))}` : 'Trade');
      break;
    case 'shed':
      parts.push('Lv 20 with an empty slot and a Poké Ball');
      break;
    case 'three-critical-hits':
      parts.push('Land 3 critical hits in one battle');
      break;
    case 'use-move':
      parts.push(d.used_move ? `Use ${names.move(s('used_move'))}` : 'Use a move');
      break;
    case 'agile-style-move':
      parts.push(`Use ${d.known_move ? names.move(s('known_move')) : 'a move'} in agile style 20 times`);
      break;
    case 'strong-style-move':
      parts.push(`Use ${d.known_move ? names.move(s('known_move')) : 'a move'} in strong style 20 times`);
      break;
    case 'recoil-damage':
      parts.push('Take 294 recoil damage');
      break;
    case 'take-damage':
      parts.push('Take 49+ damage, then walk under a stone bridge');
      break;
    case 'three-defeated-bisharp':
      parts.push('Defeat 3 Bisharp leading Pawniard');
      break;
    case 'spin':
      parts.push('Spin around holding a Sweet');
      break;
    case 'tower-of-waters':
      parts.push('Tower of Waters');
      break;
    case 'tower-of-darkness':
      parts.push('Tower of Darkness');
      break;
    case 'gimmighoul-coins':
      parts.push('Collect 999 Gimmighoul Coins');
      break;
    case 'other':
      // Tandemaus: Lv 25, after a battle.
      parts.push(d.min_level ? `Lv ${d.min_level} after a battle` : 'Special');
      break;
    default:
      parts.push(d.trigger ? titleCase(String(d.trigger)) : 'Special');
  }
  const form = fromForm(s('base_form')) ?? fromForm(s('required_pokemon_form'));
  if (form) extra.push(form);
  if (d.trigger !== 'use-item' && d.item) extra.push(`with ${names.item(s('item'))}`);
  if (d.held_item) extra.push(`holding ${names.item(s('held_item'))}`);
  if (d.min_happiness) extra.push('high friendship');
  if (d.min_affection) extra.push('high affection');
  if (d.min_beauty) extra.push('high Beauty');
  if (d.known_move && d.trigger === 'level-up') extra.push(`knowing ${names.move(s('known_move'))}`);
  if (d.known_move_type) extra.push(`knowing a ${titleCase(s('known_move_type'))}-type move`);
  if (d.min_move_count && d.used_move && d.trigger !== 'use-move') extra.push(`after using ${names.move(s('used_move'))} ${d.min_move_count}×`);
  else if (d.min_move_count && d.trigger === 'use-move') parts[0] += ` ${d.min_move_count}×`;
  if (d.min_steps) extra.push(`after ${d.min_steps} steps`);
  if (d.location) extra.push(`at ${titleCase(s('location'))}`);
  if (d.near_special_rock) extra.push('near a special rock');
  if (typeof d.time_of_day === 'string' && TIME[d.time_of_day]) extra.push(TIME[d.time_of_day]);
  if (d.gender === 1) extra.push('female');
  if (d.gender === 2) extra.push('male');
  if (d.party_species) extra.push(`with ${names.species(s('party_species'))} in party`);
  if (d.party_type) extra.push(`with a ${titleCase(s('party_type'))}-type in party`);
  if (d.relative_physical_stats === 1) extra.push('Atk > Def');
  if (d.relative_physical_stats === -1) extra.push('Atk < Def');
  if (d.relative_physical_stats === 0) extra.push('Atk = Def');
  if (d.needs_overworld_rain) extra.push('in rain');
  if (d.turn_upside_down) extra.push('with the console upside down');
  if (d.needs_multiplayer) extra.push('in Union Circle');
  if (d.region) extra.push(`in ${titleCase(s('region'))}`);
  return [parts[0], ...extra].join(', ');
}

/** All distinct conditions for one evolution step, joined with "or". */
export function evoConditions(details: EvoDetail[], names: EvoNames): string {
  const seen: string[] = [];
  for (const d of details) {
    const text = evoCondition(d, names);
    if (!seen.includes(text)) seen.push(text);
  }
  return seen.join(' or ');
}

// ---------------------------------------------------------------- encounters

export interface Encounter {
  area: string;
  method: string;
  /** null: the source gives no level (PokemonDB's Legends: Arceus tables, Serebii place lists). */
  minLevel: number | null;
  maxLevel: number | null;
  /** Percent; null when the source only gives a rarity word or nothing. */
  chance: number | null;
  conditions: string[];
  /** "Common", "Rare"... when the source has no percentage. */
  rarity?: string;
  /** Where a row came from when it isn't PokeAPI: "pokemondb" or "serebii". */
  source?: string;
}

export interface EncounterRow {
  area: string;
  method: string;
  levels: string;
  chance: string;
  conditions: string;
  /** Present only for rows from a source other than PokeAPI. */
  source?: string;
}

/** Display names and home pages of the non-PokeAPI location sources. */
export const LOCATION_SOURCES: Record<string, { name: string; url: string }> = {
  pokemondb: { name: 'PokemonDB', url: 'https://pokemondb.net/' },
  serebii: { name: 'Serebii', url: 'https://www.serebii.net/' },
};

// Conditions that only say "the default state" add nothing to the table.
const QUIET = /\b(Off|None|No|Inactive)$/;
const METHOD: Record<string, string> = { Sos: 'SOS', Pokespot: 'Poké Spot' };
const RARITY = ['Very Common', 'Common', 'Uncommon', 'Rare', 'Very Rare', 'Limited'];

/**
 * A place's name for the tables. PokeAPI names unnamed floors "Glittering Cave
 * Unknown Area 303"; those read as their place, so the floors share one row. A
 * few HeartGold / SoulSilver rows have no place at all ("Unknown All Bugs Area").
 */
export function placeName(area: string): string {
  if (/^Unknown All .* Area$/.test(area)) return 'Unlisted place';
  return area.replace(/ Unknown (Area \d+|Room)$/, '').replace(/ Area$/, '');
}

/**
 * Merges raw encounters into one row per area + method, with level and chance
 * ranges. Story stages stay apart (Sword: level 26-28 before the Hall of
 * Fame, 60 after), so a level range never spans two stages. Unknown levels
 * or chances show as "—"; a rarity word stands in for a missing chance.
 */
export function summarizeEncounters(list: Encounter[]): EncounterRow[] {
  interface Acc { area: string; method: string; lv: number[]; ch: number[]; rar: Set<string>; cond: Set<string>; source?: string }
  const map = new Map<string, Acc>();
  for (const e of list) {
    const stage = e.conditions.filter((c) => c.startsWith('Story Progress ')).sort().join('+');
    const area = placeName(e.area);
    const key = area + '|' + e.method + '|' + stage + '|' + (e.source ?? '');
    let r = map.get(key);
    if (!r) {
      r = { area, method: e.method, lv: [], ch: [], rar: new Set(), cond: new Set(), source: e.source };
      map.set(key, r);
    }
    for (const n of [e.minLevel, e.maxLevel]) if (n != null) r.lv.push(n);
    if (e.chance != null) r.ch.push(e.chance);
    if (e.rarity) r.rar.add(e.rarity);
    for (const c of e.conditions) if (!QUIET.test(c)) r.cond.add(c);
  }
  const range = (xs: number[], unit = '') => {
    if (!xs.length) return '—';
    const lo = Math.min(...xs), hi = Math.max(...xs);
    return lo === hi ? `${lo}${unit}` : `${lo}–${hi}${unit}`;
  };
  const rarity = (set: Set<string>) =>
    [...set].sort((a, b) => RARITY.indexOf(a) - RARITY.indexOf(b)).join(', ');
  return [...map.values()].map((r) => ({
    area: r.area,
    method: METHOD[r.method] ?? r.method,
    levels: range(r.lv),
    chance: r.ch.length ? range(r.ch, '%') : r.rar.size ? rarity(r.rar) : '—',
    conditions: conditionText([...r.cond]),
    ...(r.source ? { source: r.source } : {}),
  }));
}

/** "PokemonDB", "PokemonDB and Serebii": the non-PokeAPI sources of some rows. */
export function sourcesOf(rows: { source?: string }[]): string[] {
  return [...new Set(rows.map((r) => r.source).filter((s): s is string => !!s && s in LOCATION_SOURCES))].sort();
}

/**
 * A short "where to find it" line for a dex card: the first `max` areas
 * across a game's versions (summarized as on the Pokémon page), "…" if
 * there are more, and "(Red only)" when only some of the game's own
 * versions have it. `versions` are the game's versions, base game first
 * (DLC versions end in a base version's slug: "the-isle-of-armor-sword").
 * Null when the game lists no encounters for it.
 */
export function whereText(
  versions: { slug: string; name: string; base: boolean; encounters: Encounter[] }[], max = 2,
): string | null {
  const areas: string[] = [];
  const bases = versions.filter((v) => v.base);
  const found = new Set<string>();
  for (const v of versions) {
    const rows = summarizeEncounters(v.encounters);
    if (!rows.length) continue;
    const base = bases.find((b) => v.slug === b.slug || v.slug.endsWith('-' + b.slug));
    if (base) found.add(base.slug);
    for (const r of rows) if (!areas.includes(r.area)) areas.push(r.area);
  }
  if (!areas.length) return null;
  let text = areas.slice(0, max).join(', ') + (areas.length > max ? '…' : '');
  if (bases.length > 1 && found.size > 0 && found.size < bases.length) {
    text += ` (${bases.filter((b) => found.has(b.slug)).map((b) => b.name).join(', ')} only)`;
  }
  return text;
}

// Families of encounter conditions, shown once: "Weather: Normal, Fog".
const FAMILIES: [string, string][] = [
  ['Weather ', 'Weather'], ['Time ', 'Time'], ['Season ', 'Season'], ['Story Progress ', 'Story'],
  ['Max Den Rating ', 'Den rating'], ['Max Den Rarity ', 'Den rarity'], ['Coins ', 'Coins'],
];

// PokeAPI's story stages, as they read in a table.
const STORY: Record<string, string> = { 'Hall of Fame': 'after the Hall of Fame', 'Before Hall of Fame': 'before the Hall of Fame' };

/** Encounter conditions as one line, grouped by family; "any time" pairs dropped. */
export function conditionText(conds: string[]): string {
  let list = conds;
  // Before and after the Hall of Fame together means "any time in the story".
  if (list.includes('Story Progress Before Hall of Fame') && list.includes('Story Progress Hall of Fame')) {
    list = list.filter((c) => c !== 'Story Progress Before Hall of Fame' && c !== 'Story Progress Hall of Fame');
  }
  const groups = new Map<string, string[]>();
  const out: string[] = [];
  for (const c of list) {
    const fam = FAMILIES.find(([prefix]) => c.startsWith(prefix));
    if (!fam) { out.push(c); continue; }
    const value = c.slice(fam[0].length);
    if (!groups.has(fam[1])) { groups.set(fam[1], []); out.push(fam[1]); }
    groups.get(fam[1])!.push(value);
  }
  return out.map((x) => (groups.has(x) ? `${x}: ${groups.get(x)!.map((v) => (x === 'Story' ? STORY[v] ?? v : v)).join(', ')}` : x)).join(' · ');
}

// ---------------------------------------------------------------- regional dex

export interface PokedexLike { slug: string; name: string; versionGroups: string[] }
export interface DexRow { games: string; dex: string; num: string }

const isDlc = (vg: string) => vg.startsWith('the-');
/** "Sword: The Isle of Armor · Shield: The Isle of Armor" -> "The Isle of Armor". */
const dlcName = (name: string) => name.split(' · ')[0].replace(/^[^:]*:\s*/, '');

/**
 * One row per game and regional dex the species appears in, oldest first.
 * Consecutive games sharing a dex and number merge ("Red · Blue · Yellow").
 * Dexes added by DLC are labelled with the DLC ("The Indigo Disk").
 */
export function regionalDex(dexNumbers: Record<string, number>, groups: VersionGroup[], dexes: PokedexLike[]): DexRow[] {
  const dexBySlug = new Map(dexes.map((d) => [d.slug, d]));
  const groupBySlug = new Map(groups.map((g) => [g.slug, g]));
  const rows: (DexRow & { key: string; lastGroup: number })[] = [];
  const shown = new Set<string>();
  const ordered = groups.filter((g) => !SKIPPED_MOVE_GAMES.has(g.slug) && !isDlc(g.slug)).sort((a, b) => a.order - b.order);
  ordered.forEach((g, gi) => {
    for (const slug of g.pokedexes) {
      const n = dexNumbers[slug];
      const dex = dexBySlug.get(slug);
      if (n == null || !dex || slug === 'national') continue;
      const key = `${slug}:${n}`;
      const prev = rows.find((r) => r.key === key && r.lastGroup === gi - 1);
      if (prev) { prev.games += ' · ' + g.name; prev.lastGroup = gi; continue; }
      if (shown.has(slug) && dex.versionGroups.some(isDlc)) continue;
      const dlc = dex.versionGroups.find(isDlc);
      rows.push({
        key, lastGroup: gi,
        games: dlc ? dlcName(groupBySlug.get(dlc)?.name ?? dlc) : g.name,
        dex: dex.name, num: String(n).padStart(3, '0'),
      });
      shown.add(slug);
    }
  });
  return rows.map(({ games, dex, num }) => ({ games, dex, num }));
}
