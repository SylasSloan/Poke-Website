// Team builder (/team/): pure helpers for a team's weaknesses, its offensive
// coverage and the shareable ?game=&team= link. No DOM and no file access,
// so the page script and the unit tests both import it.
import { typeDefenses, type TypeChart } from './pokemon.ts';

export const TEAM_SIZE = 6;
/** localStorage key for the saved team (separate from the tracking save). */
export const TEAM_KEY = 'pokedex.team';
/** The game select's value for "every Pokémon". */
export const ALL_GAMES = 'all';

export interface TeamState {
  /** A game slug from GAMES, or ALL_GAMES. */
  game: string;
  /** Form slugs (data/pokemon/<slug>.json), at most TEAM_SIZE, no repeats. */
  team: string[];
}

/** Form slugs are lower-case words joined by hyphens ("rattata-alola"). */
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Keeps well-formed slugs only, drops repeats, caps at TEAM_SIZE. */
export function cleanTeam(slugs: readonly unknown[]): string[] {
  const out: string[] = [];
  for (const s of slugs) {
    if (typeof s !== 'string') continue;
    const slug = s.trim().toLowerCase();
    if (!SLUG.test(slug) || out.includes(slug)) continue;
    out.push(slug);
    if (out.length === TEAM_SIZE) break;
  }
  return out;
}

/**
 * Reads ?game=<slug>&team=<slug>,<slug>... Returns null when the address has
 * neither, so a saved team is used instead (the URL wins when present).
 */
export function parseTeamQuery(search: string): TeamState | null {
  const q = new URLSearchParams(search);
  if (!q.has('game') && !q.has('team')) return null;
  const game = (q.get('game') ?? '').trim().toLowerCase();
  return {
    game: game && SLUG.test(game) ? game : ALL_GAMES,
    team: cleanTeam((q.get('team') ?? '').split(',')),
  };
}

/** "?game=red-blue&team=charizard,pikachu", or "" for an empty, all-games team. */
export function serializeTeam(state: TeamState): string {
  const parts: string[] = [];
  if (state.game && state.game !== ALL_GAMES) parts.push(`game=${encodeURIComponent(state.game)}`);
  const team = cleanTeam(state.team);
  // Commas stay readable: slugs never contain one, so no escaping is needed.
  if (team.length) parts.push(`team=${team.join(',')}`);
  return parts.length ? `?${parts.join('&')}` : '';
}

/** A saved team from localStorage (any JSON), or null if it isn't one. */
export function parseSavedTeam(raw: string | null): TeamState | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<TeamState> | null;
    if (!v || typeof v !== 'object' || !Array.isArray(v.team)) return null;
    const game = typeof v.game === 'string' && SLUG.test(v.game) ? v.game : ALL_GAMES;
    return { game, team: cleanTeam(v.team) };
  } catch {
    return null;
  }
}

export interface Weaknesses {
  /** Attacking types that do 4×, 2× and no damage, in chart order. */
  x4: string[];
  x2: string[];
  immune: string[];
}

/** One Pokémon's 4× and 2× weaknesses and its immunities. */
export function weaknesses(chart: TypeChart, order: readonly string[], types: string[]): Weaknesses {
  const out: Weaknesses = { x4: [], x2: [], immune: [] };
  for (const { type, mult } of typeDefenses(chart, order, types)) {
    if (mult >= 4) out.x4.push(type);
    else if (mult > 1) out.x2.push(type);
    else if (mult === 0) out.immune.push(type);
  }
  return out;
}

export interface DefenseRow {
  /** The attacking type. */
  type: string;
  /** Damage multiplier against each member, in team order. */
  mults: number[];
  /** Members that take more than normal damage. */
  weak: number;
  /** Members that take less (immunities included). */
  resist: number;
  /** Three or more members are weak and nobody resists: a hole in the team. */
  danger: boolean;
}

/** The team defence table: one row per attacking type, in chart order. */
export function teamDefense(chart: TypeChart, order: readonly string[], team: string[][]): DefenseRow[] {
  const per = team.map((types) => typeDefenses(chart, order, types));
  return order.map((type, i) => {
    const mults = per.map((d) => d[i].mult);
    const weak = mults.filter((m) => m > 1).length;
    const resist = mults.filter((m) => m < 1).length;
    return { type, mults, weak, resist, danger: weak >= 3 && resist === 0 };
  });
}

export interface Coverage {
  /** Defending type -> the team's own (STAB) types that hit it super-effectively, in chart order. */
  hits: Record<string, string[]>;
  /** Defending types none of the team's types hit super-effectively. */
  gaps: string[];
}

/**
 * Offensive coverage from the members' own types (same-type attack bonus
 * moves), against each single defending type.
 */
export function coverage(chart: TypeChart, order: readonly string[], team: string[][]): Coverage {
  const attackers = order.filter((t) => team.some((types) => types.includes(t)));
  const hits: Record<string, string[]> = {};
  const gaps: string[] = [];
  for (const def of order) {
    hits[def] = attackers.filter((atk) => (chart[atk]?.[def] ?? 1) > 1);
    if (!hits[def].length) gaps.push(def);
  }
  return { hits, gaps };
}

/** "Fire, Water and Ice" (or "" for none). */
export function listText(words: string[]): string {
  if (words.length <= 1) return words.join('');
  return `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`;
}

// ---------------------------------------------------------------- build time: which forms a game has

/** PokeAPI version groups whose learnsets belong to each game card (DLC under its base game). */
const EXTRA_GROUPS: Record<string, string[]> = {
  'lets-go': ['lets-go-pikachu-lets-go-eevee'],
  'sword-shield': ['sword-shield', 'the-isle-of-armor', 'the-crown-tundra'],
  'scarlet-violet': ['scarlet-violet', 'the-teal-mask', 'the-indigo-disk'],
  'legends-za': ['legends-za', 'mega-dimension'],
};

/** The version groups of a game card (most share its slug). */
export const gameVersionGroups = (game: string): string[] => EXTRA_GROUPS[game] ?? [game];

/**
 * Which of a species' forms are in a game whose dex lists the species. A form
 * counts when it has moves in one of the game's version groups (Alolan forms
 * from Sun / Moon on, Megas in X / Y...). The regular form always counts,
 * unless it has no moves there while another form does (Legends: Arceus has
 * Hisuian Growlithe, not Kanto's), since PokeAPI's learnsets for the newest
 * games are incomplete.
 */
export function formsInGame(forms: { isDefault: boolean; groups: readonly string[] }[], groups: readonly string[]): boolean[] {
  const has = forms.map((f) => f.groups.some((g) => groups.includes(g)));
  const otherHas = forms.some((f, i) => !f.isDefault && has[i]);
  return forms.map((f, i) => has[i] || (f.isDefault && !otherHas));
}

/**
 * The type chart a generation's games use. PokeAPI's chart (data/types.json)
 * is today's; older games differ:
 * - Gen 1: no Dark, Steel or Fairy. Ghost doesn't affect Psychic (a bug: it
 *   was meant to be 2×), Bug and Poison are 2× on each other, Bug is 1× on
 *   Ghost and Ice is 1× on Fire.
 * - Gen 2–5: no Fairy, and Steel also resists Ghost and Dark.
 * Gen 6 on is today's chart.
 */
export function eraTypes(order: readonly string[], gen: number): string[] {
  const gone = gen <= 1 ? ['dark', 'steel', 'fairy'] : gen <= 5 ? ['fairy'] : [];
  return order.filter((t) => !gone.includes(t));
}

export function eraChart(chart: TypeChart, gen: number): TypeChart {
  if (gen >= 6) return chart;
  const out: TypeChart = Object.fromEntries(Object.entries(chart).map(([atk, row]) => [atk, { ...row }]));
  const set = (atk: string, def: string, mult: number) => { (out[atk] ??= {})[def] = mult; };
  set('ghost', 'steel', 0.5);
  set('dark', 'steel', 0.5);
  if (gen <= 1) {
    set('ghost', 'psychic', 0);
    set('bug', 'poison', 2);
    set('poison', 'bug', 2);
    set('bug', 'ghost', 1);
    set('ice', 'fire', 1);
  }
  return out;
}

/** A form's types in a generation: PokeAPI's pastTypes list the types up to (and including) a generation. */
export function typesIn(types: string[], past: { generation: number; types: string[] }[] | undefined, gen: number): string[] {
  const hit = [...(past ?? [])].sort((a, b) => a.generation - b.generation).find((p) => gen <= p.generation);
  return hit ? hit.types : types;
}
