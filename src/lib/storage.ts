// Saved progress: one localStorage key, `pokedex.v2`, holding national dex
// numbers. Everything here except load()/save() is pure, so it is unit
// tested in tests/storage.test.ts (run with `npm test`).
//
// Migration: the v1 site stored progress under four keys (below). On first
// load, if `pokedex.v2` is missing, those keys are converted and written to
// `pokedex.v2`. The v1 keys are left untouched as a backup.

export const KEY = 'pokedex.v2';
export const LEGACY_KEYS = {
  progress: 'pokemonProgress',      // { "generation-i": { seen: [ids], caught: [ids] }, ... }
  favorites: 'pokemonFavoritesV1',  // [ids]
  regions: 'selectedRegions',       // ["generation-i", ...]
  types: 'selectedTypesV1',         // ["fire", ...]
} as const;

export const STATUSES = ['all', 'seen', 'caught', 'not-caught', 'favorites'] as const;
export type Status = (typeof STATUSES)[number];

export interface Prefs {
  status?: Status;
  types?: string[];
  generations?: number[];
}

export interface SaveData {
  version: 2;
  seen: number[];
  caught: number[];
  favorites: number[];
  prefs: Prefs;
}

type Raw = string | null | undefined;
interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const ROMAN = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x'];

export function emptySave(): SaveData {
  return { version: 2, seen: [], caught: [], favorites: [], prefs: {} };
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
  if (STATUSES.includes(value.status as Status)) prefs.status = value.status as Status;
  if (Array.isArray(value.types)) {
    prefs.types = [...new Set(value.types.filter((t) => typeof t === 'string' && t).map((t) => String(t).toLowerCase()))];
  }
  if (Array.isArray(value.generations)) prefs.generations = ids(value.generations);
  return prefs;
}

/** Cleans any v2-shaped value: valid ids only, sorted, deduped, caught implies seen. */
export function normalize(value: unknown): SaveData {
  if (!isObject(value)) return emptySave();
  const caught = ids(value.caught);
  return {
    version: 2,
    seen: ids([...(Array.isArray(value.seen) ? value.seen : []), ...caught]),
    caught,
    favorites: ids(value.favorites),
    prefs: cleanPrefs(value.prefs),
  };
}

/** Converts the v1 progress object (region -> {seen, caught}) to seen/caught lists. */
function fromLegacyProgress(progress: unknown): Pick<SaveData, 'seen' | 'caught'> {
  const seen: unknown[] = [];
  const caught: unknown[] = [];
  if (isObject(progress)) {
    for (const entry of Object.values(progress)) {
      if (!isObject(entry)) continue;
      if (Array.isArray(entry.seen)) seen.push(...entry.seen);
      if (Array.isArray(entry.caught)) caught.push(...entry.caught);
    }
  }
  const c = ids(caught);
  return { seen: ids([...seen, ...c]), caught: c };
}

export function hasLegacy(raw: { progress?: Raw; favorites?: Raw; regions?: Raw; types?: Raw }): boolean {
  return Object.values(raw).some((v) => v != null && v !== '');
}

/** Builds a v2 save from the raw strings of the four v1 keys. Bad JSON in one key never loses the others. */
export function fromLegacy(raw: { progress?: Raw; favorites?: Raw; regions?: Raw; types?: Raw }): SaveData {
  const { seen, caught } = fromLegacyProgress(parse(raw.progress));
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
  return { version: 2, seen, caught, favorites: ids(parse(raw.favorites)), prefs };
}

/**
 * Reads an imported file. Accepts a v2 export ({version: 2, ...}) or a v1
 * export (the raw `pokemonProgress` object). Throws on anything else.
 */
export function parseImport(text: string): SaveData {
  const value = parse(text);
  if (!isObject(value)) throw new Error('This file is not a Pokédex progress export.');
  if (value.version === 2) return normalize(value);
  if ('version' in value) throw new Error(`Unsupported export version: ${String(value.version)}.`);
  const looksV1 = Object.entries(value).every(([k, v]) => isObject(v) && (generationFromRegion(k) !== undefined || 'seen' in v || 'caught' in v));
  if (!looksV1) throw new Error('This file is not a Pokédex progress export.');
  return fromLegacy({ progress: text });
}

/** Union of two saves; `base` keeps its preferences. */
export function merge(base: SaveData, extra: SaveData): SaveData {
  return normalize({
    seen: [...base.seen, ...extra.seen],
    caught: [...base.caught, ...extra.caught],
    favorites: [...base.favorites, ...extra.favorites],
    prefs: base.prefs,
  });
}

/** Seen toggle: un-seeing also un-catches. */
export function toggleSeen(data: SaveData, id: number): SaveData {
  if (data.seen.includes(id)) {
    return normalize({ ...data, seen: data.seen.filter((x) => x !== id), caught: data.caught.filter((x) => x !== id) });
  }
  return normalize({ ...data, seen: [...data.seen, id] });
}

/** Caught toggle: catching also marks seen; un-catching keeps seen. */
export function toggleCaught(data: SaveData, id: number): SaveData {
  if (data.caught.includes(id)) return normalize({ ...data, caught: data.caught.filter((x) => x !== id) });
  return normalize({ ...data, caught: [...data.caught, id] });
}

export function toggleFavorite(data: SaveData, id: number): SaveData {
  const favorites = data.favorites.includes(id) ? data.favorites.filter((x) => x !== id) : [...data.favorites, id];
  return normalize({ ...data, favorites });
}

export function serialize(data: SaveData): string {
  return JSON.stringify(normalize(data));
}

/**
 * Loads progress. Order: `pokedex.v2` if it parses; otherwise migrate the v1
 * keys and write the result to `pokedex.v2` (v1 keys are kept as a backup).
 * `migrated` is true only when that migration just happened.
 */
export function load(store: StorageLike): { data: SaveData; migrated: boolean } {
  let current: Raw;
  try { current = store.getItem(KEY); } catch { return { data: emptySave(), migrated: false }; }
  const parsed = parse(current);
  if (isObject(parsed) && parsed.version === 2) return { data: normalize(parsed), migrated: false };

  const raw = {
    progress: store.getItem(LEGACY_KEYS.progress),
    favorites: store.getItem(LEGACY_KEYS.favorites),
    regions: store.getItem(LEGACY_KEYS.regions),
    types: store.getItem(LEGACY_KEYS.types),
  };
  if (!hasLegacy(raw)) return { data: emptySave(), migrated: false };
  const data = fromLegacy(raw);
  // Only report a migration once it is actually stored; if the write fails
  // the v1 keys are still there and migration runs again next load.
  return { data, migrated: save(store, data) };
}

/** Returns false if the browser refused the write (quota, private mode). */
export function save(store: StorageLike, data: SaveData): boolean {
  try { store.setItem(KEY, serialize(data)); return true; } catch { return false; }
}
