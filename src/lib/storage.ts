// Saved progress: one localStorage key, `pokedex.v3`, holding national dex
// numbers per game. Everything here except load()/save() is pure, so it is
// unit tested in tests/storage.test.ts (run with `npm test`).
//
// Shape: progress is kept per game (`games["red-blue"]`) and for the National
// Pokédex itself (`national`: Pokémon HOME, or "I have it somewhere"). The
// national dex shows its own marks plus everything marked in any game
// (effective()). Favorites are global. `shiny` is a third mark; shiny
// implies caught, and caught implies seen.
//
// Migration, on first load when `pokedex.v3` is missing:
//   v2 (`pokedex.v2`, one seen/caught list) -> the national marks;
//   v1 (four keys, below) -> the national marks.
// Game dexes start empty. Old keys are left untouched as a backup.

export const KEY = 'pokedex.v3';
export const V2_KEY = 'pokedex.v2';
export const LEGACY_KEYS = {
  progress: 'pokemonProgress',      // { "generation-i": { seen: [ids], caught: [ids] }, ... }
  favorites: 'pokemonFavoritesV1',  // [ids]
  regions: 'selectedRegions',       // ["generation-i", ...]
  types: 'selectedTypesV1',         // ["fire", ...]
} as const;

export const STATUSES = ['all', 'seen', 'caught', 'shiny', 'missing', 'favorites'] as const;
export type Status = (typeof STATUSES)[number];

export interface Prefs {
  status?: Status;
  types?: string[];
  generations?: number[];
}

export interface Marks {
  seen: number[];
  caught: number[];
  shiny: number[];
}

export interface SaveData {
  version: 3;
  national: Marks;
  /** Game slug (src/lib/games.ts) -> its marks. Games with no marks are left out. */
  games: Record<string, Marks>;
  favorites: number[];
  prefs: Prefs;
}

/** Where a mark is made: the National Pokédex or one game's dex. */
export type Scope = 'national' | string;
export type Mark = 'seen' | 'caught' | 'shiny';

type Raw = string | null | undefined;
interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const ROMAN = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x'];
const GAME_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const emptyMarks = (): Marks => ({ seen: [], caught: [], shiny: [] });
export function emptySave(): SaveData {
  return { version: 3, national: emptyMarks(), games: {}, favorites: [], prefs: {} };
}

function ids(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  const out = new Set<number>();
  for (const v of value) {
    const n = Number(v);
    if (Number.isInteger(n) && n > 0) out.add(n);
  }
  return [...out].sort((a, b) => a - b);
}

function parse(raw: Raw): unknown {
  if (raw == null || raw === '') return undefined;
  try { return JSON.parse(raw); } catch { return undefined; }
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** "generation-iv" -> 4; unknown names -> undefined. */
export function generationFromRegion(name: unknown): number | undefined {
  const m = /^generation-([ivx]+)$/.exec(String(name ?? '').trim().toLowerCase());
  if (!m) return undefined;
  const i = ROMAN.indexOf(m[1]);
  return i >= 0 ? i + 1 : undefined;
}

function cleanPrefs(value: unknown): Prefs {
  if (!isObject(value)) return {};
  const prefs: Prefs = {};
  // "not-caught" was renamed "missing" (7.4).
  const status = value.status === 'not-caught' ? 'missing' : value.status;
  if (STATUSES.includes(status as Status)) prefs.status = status as Status;
  if (Array.isArray(value.types)) {
    prefs.types = [...new Set(value.types.filter((t) => typeof t === 'string' && t).map((t) => String(t).toLowerCase()))];
  }
  if (Array.isArray(value.generations)) prefs.generations = ids(value.generations);
  return prefs;
}

/** Valid ids only, sorted, deduped; shiny implies caught, caught implies seen. */
export function normalizeMarks(value: unknown): Marks {
  if (!isObject(value)) return emptyMarks();
  const shiny = ids(value.shiny);
  const caught = ids([...(Array.isArray(value.caught) ? value.caught : []), ...shiny]);
  const seen = ids([...(Array.isArray(value.seen) ? value.seen : []), ...caught]);
  return { seen, caught, shiny };
}

const isEmpty = (m: Marks) => m.seen.length === 0;

/** Cleans any v3-shaped value. Unknown game keys and empty games are dropped. */
export function normalize(value: unknown): SaveData {
  if (!isObject(value)) return emptySave();
  const games: Record<string, Marks> = {};
  if (isObject(value.games)) {
    for (const slug of Object.keys(value.games).sort()) {
      if (!GAME_SLUG.test(slug)) continue;
      const m = normalizeMarks(value.games[slug]);
      if (!isEmpty(m)) games[slug] = m;
    }
  }
  return {
    version: 3,
    national: normalizeMarks(value.national),
    games,
    favorites: ids(value.favorites),
    prefs: cleanPrefs(value.prefs),
  };
}

/** A v2 save ({version: 2, seen, caught, favorites, prefs}) as v3: its marks become the national ones. */
export function fromV2(value: unknown): SaveData {
  const v = isObject(value) ? value : {};
  return normalize({ national: { seen: v.seen, caught: v.caught }, favorites: v.favorites, prefs: v.prefs });
}

/** Converts the v1 progress object (region -> {seen, caught}) to seen/caught lists. */
function fromLegacyProgress(progress: unknown): { seen: unknown[]; caught: unknown[] } {
  const seen: unknown[] = [];
  const caught: unknown[] = [];
  if (isObject(progress)) {
    for (const entry of Object.values(progress)) {
      if (!isObject(entry)) continue;
      if (Array.isArray(entry.seen)) seen.push(...entry.seen);
      if (Array.isArray(entry.caught)) caught.push(...entry.caught);
    }
  }
  return { seen, caught };
}

export function hasLegacy(raw: { progress?: Raw; favorites?: Raw; regions?: Raw; types?: Raw }): boolean {
  return Object.values(raw).some((v) => v != null && v !== '');
}

/** Builds a save from the raw strings of the four v1 keys. Bad JSON in one key never loses the others. */
export function fromLegacy(raw: { progress?: Raw; favorites?: Raw; regions?: Raw; types?: Raw }): SaveData {
  const prefs: Prefs = {};
  const regions = parse(raw.regions);
  if (Array.isArray(regions)) {
    const gens = ids(regions.map(generationFromRegion));
    if (gens.length) prefs.generations = gens;
  }
  const types = parse(raw.types);
  if (Array.isArray(types)) {
    const t = cleanPrefs({ types }).types;
    if (t?.length) prefs.types = t;
  }
  return normalize({ national: fromLegacyProgress(parse(raw.progress)), favorites: parse(raw.favorites), prefs });
}

/**
 * Reads an imported file: a v3 or v2 export, or a v1 export (the raw
 * `pokemonProgress` object). Throws on anything else.
 */
export function parseImport(text: string): SaveData {
  const value = parse(text);
  if (!isObject(value)) throw new Error('This file is not a Pokédex progress export.');
  if (value.version === 3) return normalize(value);
  if (value.version === 2) return fromV2(value);
  if ('version' in value) throw new Error(`Unsupported export version: ${String(value.version)}.`);
  const looksV1 = Object.entries(value).every(([k, v]) => isObject(v) && (generationFromRegion(k) !== undefined || 'seen' in v || 'caught' in v));
  if (!looksV1) throw new Error('This file is not a Pokédex progress export.');
  return fromLegacy({ progress: text });
}

const unionMarks = (...ms: Marks[]): Marks => normalizeMarks({
  seen: ms.flatMap((m) => m.seen), caught: ms.flatMap((m) => m.caught), shiny: ms.flatMap((m) => m.shiny),
});

/** Union of two saves, scope by scope; `base` keeps its preferences. */
export function merge(base: SaveData, extra: SaveData): SaveData {
  const games: Record<string, Marks> = { ...base.games };
  for (const [slug, m] of Object.entries(extra.games)) games[slug] = unionMarks(games[slug] ?? emptyMarks(), m);
  return normalize({
    national: unionMarks(base.national, extra.national),
    games,
    favorites: [...base.favorites, ...extra.favorites],
    prefs: base.prefs,
  });
}

/** Everything in a save as one set of marks: the national ones plus every game's. */
export function effective(data: SaveData): Marks {
  return unionMarks(data.national, ...Object.values(data.games));
}

/** One scope's own marks (empty for a game with none yet). */
export function marksIn(data: SaveData, scope: Scope): Marks {
  return scope === 'national' ? data.national : data.games[scope] ?? emptyMarks();
}

/** Replaces one scope's marks. */
export function withMarks(data: SaveData, scope: Scope, marks: Marks): SaveData {
  if (scope === 'national') return normalize({ ...data, national: marks });
  return normalize({ ...data, games: { ...data.games, [scope]: marks } });
}

/** Game slugs where a Pokémon has a mark, in save order (for "Caught in Red, Emerald"). */
export function gamesWith(data: SaveData, id: number, mark: Mark = 'caught'): string[] {
  return Object.entries(data.games).filter(([, m]) => m[mark].includes(id)).map(([slug]) => slug);
}

/**
 * Toggles a mark in one scope. Turning a mark off also turns off the marks
 * that imply it (un-seeing un-catches); turning one on adds the ones it
 * implies (a shiny is caught and seen).
 */
export function toggle(data: SaveData, scope: Scope, mark: Mark, id: number): SaveData {
  const m = marksIn(data, scope);
  const without = (xs: number[]) => xs.filter((x) => x !== id);
  let next: Marks;
  if (m[mark].includes(id)) {
    next = mark === 'seen' ? { seen: without(m.seen), caught: without(m.caught), shiny: without(m.shiny) }
      : mark === 'caught' ? { ...m, caught: without(m.caught), shiny: without(m.shiny) }
      : { ...m, shiny: without(m.shiny) };
  } else {
    next = { ...m, [mark]: [...m[mark], id] };
  }
  return withMarks(data, scope, next);
}

/** Sets a mark on many Pokémon at once in one scope (bulk marking). */
export function markAll(data: SaveData, scope: Scope, mark: Mark, list: number[]): SaveData {
  const m = marksIn(data, scope);
  return withMarks(data, scope, { ...m, [mark]: [...m[mark], ...list] });
}

export function toggleFavorite(data: SaveData, id: number): SaveData {
  const favorites = data.favorites.includes(id) ? data.favorites.filter((x) => x !== id) : [...data.favorites, id];
  return normalize({ ...data, favorites });
}

export function serialize(data: SaveData): string {
  return JSON.stringify(normalize(data));
}

/**
 * Loads progress. Order: `pokedex.v3` if it parses; otherwise migrate
 * `pokedex.v2`, or else the v1 keys, and write the result to `pokedex.v3`
 * (old keys are kept as a backup). `migrated` names the format that was
 * just migrated, only once the write succeeded.
 */
export function load(store: StorageLike): { data: SaveData; migrated: 'v1' | 'v2' | null } {
  let current: Raw;
  try { current = store.getItem(KEY); } catch { return { data: emptySave(), migrated: null }; }
  const parsed = parse(current);
  if (isObject(parsed) && parsed.version === 3) return { data: normalize(parsed), migrated: null };

  const v2 = parse(store.getItem(V2_KEY));
  if (isObject(v2) && v2.version === 2) {
    const data = fromV2(v2);
    // Only report a migration once it is stored; if the write fails the old
    // key is still there and migration runs again next load.
    return { data, migrated: save(store, data) ? 'v2' : null };
  }

  const raw = {
    progress: store.getItem(LEGACY_KEYS.progress),
    favorites: store.getItem(LEGACY_KEYS.favorites),
    regions: store.getItem(LEGACY_KEYS.regions),
    types: store.getItem(LEGACY_KEYS.types),
  };
  if (!hasLegacy(raw)) return { data: emptySave(), migrated: null };
  const data = fromLegacy(raw);
  return { data, migrated: save(store, data) ? 'v1' : null };
}

/** Returns false if the browser refused the write (quota, private mode). */
export function save(store: StorageLike, data: SaveData): boolean {
  try { store.setItem(KEY, serialize(data)); return true; } catch { return false; }
}

/** The notice to show after a migration, or null. */
export function migrationNotice(migrated: 'v1' | 'v2' | null, data: SaveData): string | null {
  const n = data.national;
  if (migrated === 'v1') return `Your saved progress was moved to the new format: ${n.seen.length} seen, ${n.caught.length} caught, ${data.favorites.length} favorites.`;
  if (migrated === 'v2') return `Progress is now kept per game. What you had marked (${n.caught.length} caught) is in the National Pokédex; each game's dex starts empty.`;
  return null;
}
