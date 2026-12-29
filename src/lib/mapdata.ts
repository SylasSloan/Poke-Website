// Build time: what each place on a game's map holds, from data/ (Node only).
import { allForms, getVersionGroups } from './data.ts';
import { summarizeEncounters, versionNames, type Encounter } from './pokemon.ts';
import { SPRITE_SET, spriteIn, type Game } from './games.ts';
import { mapFor, rowStage, subArea, inGame, areaOf, STAGE_ORDER, type Place, type RegionMap, type Stage } from './maps/index.ts';
import { gameVersionGroups } from './team.ts';
import { url } from './url.ts';

/** PokeAPI versions of a game card (Let's Go's version group has its own slug). */
export const gameVersions = (game: string): string[] =>
  gameVersionGroups(game).flatMap((vg) => getVersionGroups().find((g) => g.slug === vg)?.versions ?? []);

export interface MapRow {
  stage: Stage;
  speciesId: number;
  name: string;
  /** Link to the Pokémon page, with ?game= (and ?form= for a form). */
  href: string;
  sprite: string | null;
  pixel: boolean;
  /** "B1F", "Underwater": where in the place, when it has several areas. */
  sub: string | null;
  method: string;
  levels: string;
  chance: string;
  conditions: string;
  /** Versions of the game that have this row, when not all of them ("Ruby"). */
  only: string | null;
  source?: string;
}

export interface PlaceView { place: Place; rows: MapRow[]; stages: Stage[] }

export interface MapView { map: RegionMap; game: Game; places: PlaceView[] }

// Sword / Shield's nine Wild Area weathers.
const WEATHERS = 9;

/**
 * A row's conditions as the map shows them: no "Story: ..." (the stage
 * heading says it) and "Any weather" for a row found in every weather.
 */
export function mapNotes(text: string): string {
  return text.split(' · ')
    .filter((part) => part && !part.startsWith('Story: '))
    .map((part) => part.startsWith('Weather: ') && part.split(', ').length >= WEATHERS ? 'Any weather' : part)
    .join(' · ');
}

const views = new Map<string, MapView | null>();

/** What each place on a game's map holds (memoised: the map page and its place fragments share it). */
export function mapView(game: Game): MapView | null {
  if (!views.has(game.slug)) views.set(game.slug, buildView(game));
  return views.get(game.slug)!;
}

/**
 * Maps with this many rows load each place's panel when it's opened (a
 * fragment page per place) instead of carrying every table in the page:
 * Sword / Shield's Wild Area alone has thousands.
 */
export const LAZY_ROWS = 3000;
export const isLazy = (view: MapView) => view.places.reduce((n, p) => n + p.rows.length, 0) > LAZY_ROWS;

function buildView(game: Game): MapView | null {
  const map = mapFor(game.slug);
  if (!map) return null;
  const versions = gameVersions(game.slug);
  // DLC versions ("the-isle-of-armor-sword") count as their base version, so
  // a row in Sword and its DLC isn't "Sword only" and every row of both isn't
  // "Sword, Shield only".
  const bases = versions.filter((v) => !map.dlcOf?.[v] && !versions.some((o) => o !== v && v.endsWith('-' + o)));
  const baseOf = (v: string) => map.dlcOf?.[v] ?? bases.find((b) => v === b || v.endsWith('-' + b)) ?? v;
  const vname = versionNames(getVersionGroups());
  const set = SPRITE_SET[game.slug];
  const placeOf = new Map<string, Place>();
  const here = map.places.filter((p) => inGame(p, game.slug));
  for (const p of here) for (const a of p.areas) placeOf.set(a, p);

  const rows = new Map<string, MapRow[]>(here.map((p) => [p.id, []]));
  for (const { form, species, name } of allForms()) {
    // Raw encounters by area, version and stage (stage first, so a summary
    // row never mixes story and post-game encounters).
    const groups = new Map<string, Encounter[]>();
    for (const v of versions) {
      for (const raw of form.encounters[v] ?? []) {
        const e = map.areaAlias ? { ...raw, area: areaOf(map, raw.area) } : raw;
        const place = placeOf.get(e.area);
        if (!place) continue;
        const stage = rowStage(map, place, game.slug, { area: e.area, method: e.method, species: species.slug, conditions: e.conditions, version: v });
        const key = `${e.area}\u0000${v}\u0000${stage}`;
        const list = groups.get(key) ?? [];
        list.push(e);
        groups.set(key, list);
      }
    }
    if (!groups.size) continue;
    const sp = set ? spriteIn(form.spritesByGen, set) : null;
    const href = url(`/pokemon/${species.slug}/`) + `?game=${game.slug}` + (form.isDefault ? '' : `&form=${form.slug}`);
    // Identical rows in several versions merge into one, with "Ruby only" when
    // not in all; so do identical rows of areas a place shows under one label
    // (Reversal Mountain's numbered chambers are all "Inside").
    const merged = new Map<string, { area: string; stage: Stage; row: ReturnType<typeof summarizeEncounters>[number]; versions: string[] }>();
    for (const [key, list] of groups) {
      const [area, v, stage] = key.split('\u0000') as [string, string, Stage];
      const place = placeOf.get(area)!;
      for (const row of summarizeEncounters(list)) {
        const { area: _, ...rest } = row;
        const k = `${place.id}\u0000${subArea(place, area)}\u0000${stage}\u0000${JSON.stringify(rest)}`;
        const hit = merged.get(k);
        const b = baseOf(v);
        if (hit) { if (!hit.versions.includes(b)) hit.versions.push(b); }
        else merged.set(k, { area, stage, row, versions: [b] });
      }
    }
    for (const { area, stage, row, versions: vs } of merged.values()) {
      const place = placeOf.get(area)!;
      rows.get(place.id)!.push({
        stage, speciesId: species.id, name, href,
        sprite: sp?.src ?? form.sprite ?? null,
        pixel: sp ? sp.pixel : true,
        sub: subArea(place, area),
        method: row.method, levels: row.levels, chance: row.chance, conditions: mapNotes(row.conditions),
        only: vs.length < bases.length ? vs.map((v) => vname.get(v) ?? v).join(', ') : null,
        source: row.source,
      });
    }
  }
  const places: PlaceView[] = here.map((place) => {
    const list = rows.get(place.id)!.sort((a, b) =>
      STAGE_ORDER[a.stage] - STAGE_ORDER[b.stage] || (a.sub ?? '').localeCompare(b.sub ?? '') ||
      a.speciesId - b.speciesId || a.method.localeCompare(b.method));
    return { place, rows: list, stages: [...new Set(list.map((r) => r.stage))] };
  });
  return { map, game, places };
}

/** Encounter areas of a game's versions that no place on its map covers (should be none). */
export function unplacedAreas(game: Game): string[] {
  const map = mapFor(game.slug);
  if (!map) return [];
  const covered = new Set(map.places.filter((p) => inGame(p, game.slug)).flatMap((p) => p.areas));
  const versions = gameVersions(game.slug);
  const out = new Set<string>();
  for (const { form } of allForms()) for (const v of versions) for (const e of form.encounters[v] ?? []) if (!covered.has(areaOf(map, e.area))) out.add(e.area);
  return [...out].sort();
}

