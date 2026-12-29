// Region maps (Phase 8): original SVG schematics of each region, with every
// encounter area of a game assigned to one place on the map (or to
// "Elsewhere"). Pure data and helpers: no data/ reads, so tests and the
// browser can use it.

export type Stage = 'story' | 'post' | 'event';

export const STAGE_LABEL: Record<Stage, string> = {
  story: 'Main story',
  post: 'After the Hall of Fame',
  event: 'Events',
};

interface PlaceBase {
  /** URL fragment: /maps/emerald/#route-101. */
  id: string;
  name: string;
  /** Exact PokeAPI encounter area names this place covers (any game on the map). */
  areas: string[];
  /** Games (GAMES slugs) where everything here comes after the Hall of Fame. */
  post?: string[];
  /** Games where everything here is event-only (tickets, distributions). */
  event?: string[];
  /** Short note shown in the panel ("Reached by the S.S. Tidal after the Hall of Fame."). */
  note?: string;
  /** Games (GAMES slugs) this place exists in, when not every game on the map (Aspertia City: Black 2 / White 2). */
  games?: string[];
  /** Labels for areas whose names don't read well ("Hoenn Safari Zone Nwmach Bike Area" -> "North-west (Mach Bike)"). */
  subNames?: Record<string, string>;
}

/** A town or city: a labelled block. */
export interface Town extends PlaceBase { kind: 'town'; x: number; y: number; w?: number }
/** A route: a path through its points; sea routes are drawn dashed. An empty label draws no tag (Orre's roads). */
export interface Route extends PlaceBase { kind: 'route'; points: [number, number][]; sea?: boolean; label?: string }
/** A cave, building or landmark: a dot, labelled beside it. */
export interface Spot extends PlaceBase { kind: 'spot'; x: number; y: number; side?: 'left' | 'right' | 'above' | 'below' }
/** Somewhere with no fixed spot (roaming, moving caves, other games): listed under the map. */
export interface Elsewhere extends PlaceBase { kind: 'elsewhere' }

export type Place = Town | Route | Spot | Elsewhere;

/** A land mass: a polygon, or one only some of a map's games have (XD's Citadark Isle). */
export type Land = [number, number][] | { points: [number, number][]; games: string[] };

export interface RegionMap {
  slug: string;
  name: string;
  /** GAMES slugs this map serves. */
  games: string[];
  width: number;
  height: number;
  /** The part of the box to show (x, y, width, height), when the edges are empty sea. */
  view?: [number, number, number, number];
  /** A different part of the box for some games (Kanto without FireRed / LeafGreen's Sevii Islands). */
  views?: Record<string, [number, number, number, number]>;
  /** Land masses, as polygons, drawn under everything. */
  land: Land[];
  places: Place[];
  /**
   * Rows that come later than their place says, matched by game, area and
   * method (and species when given): Emerald's Johto starters in Littleroot
   * come with the National Pokédex, after the Hall of Fame. `version` limits
   * it to one version of the game (Gold's Lugia comes after the Hall of Fame,
   * Silver's doesn't).
   */
  laterRows?: { game: string; area: string; version?: string; method?: string; species?: string[]; stage: Stage }[];
  /**
   * Row conditions that also mean "after the Hall of Fame" on this map, besides
   * POST_CONDITIONS: Black 2 / White 2's lake trio wait on
   * "Story Progress Juniper Cave of Being".
   */
  postConditions?: string[];
  /** Names of large areas drawn across the land (Legends: Arceus's five fields). */
  labels?: { text: string; x: number; y: number }[];
  /** What the post-game is called, when there is no Hall of Fame ("After the credits"). */
  postLabel?: string;
  /**
   * Areas read under another name before rows are summed up: Sword / Shield's
   * Max Raid dens A–L of a Wild Area zone become one "Max Raid dens" area, so
   * a species there is one row with its level range, not one row per den.
   */
  areaAlias?: [RegExp, string][];
  /**
   * DLC versions that belong to a base version but aren't named after it
   * (Legends: Z-A's "mega-dimension"), so their rows aren't "only" rows.
   */
  dlcOf?: Record<string, string>;
  /** Full width with the panel underneath, whatever the shape (busy open-world maps). */
  wide?: boolean;
  /** Credit line for the facts behind the stages. */
  sources: string;
}

/** A place's own stage in a game, before row-level conditions. */
export function placeStage(p: Place, game: string): Stage {
  if (p.event?.includes(game)) return 'event';
  if (p.post?.includes(game)) return 'post';
  return 'story';
}

/**
 * Row conditions that put a row after the Hall of Fame, each with the
 * condition that says the opposite (if any): the National Pokédex comes after
 * the Hall of Fame in every game that names it (Diamond / Pearl, Platinum).
 */
const LATER: [string, string | null][] = [
  ['Story Progress Hall of Fame', 'Story Progress Before Hall of Fame'],
  ['Story Progress National Dex', 'Story Progress Before National Dex'],
  ['Story Progress Beat Red', null],
];

/** The map area a game's rows are drawn from: its own view, or the map's. */
export const viewOf = (map: RegionMap, game: string): [number, number, number, number] =>
  map.views?.[game] ?? map.view ?? [0, 0, map.width, map.height];

/** The stage of one encounter row. Post-game conditions, the map's postConditions and laterRows move a row later; never earlier. */
export function rowStage(
  map: RegionMap, p: Place, game: string,
  row: { area: string; method: string; species: string; conditions: string[]; version?: string },
): Stage {
  let s = placeStage(p, game);
  if (s === 'story' && LATER.some(([c, before]) => row.conditions.includes(c) && !(before && row.conditions.includes(before)))) s = 'post';
  if (s === 'story' && map.postConditions?.some((c) => row.conditions.includes(c))) s = 'post';
  for (const r of map.laterRows ?? []) {
    if (r.game !== game || r.area !== row.area) continue;
    if (r.version && r.version !== row.version) continue;
    if (r.method && r.method !== row.method) continue;
    if (r.species && !r.species.includes(row.species)) continue;
    if (STAGE_ORDER[r.stage] > STAGE_ORDER[s]) s = r.stage;
  }
  return s;
}

export const STAGE_ORDER: Record<Stage, number> = { story: 0, post: 1, event: 2 };

/** The midpoint of a route's path, by length: where its label goes. */
export function midpoint(points: [number, number][]): [number, number] {
  const seg = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  let half = seg.reduce((a, b) => a + b, 0) / 2;
  for (let i = 0; i < seg.length; i++) {
    if (half <= seg[i] || i === seg.length - 1) {
      const t = seg[i] ? Math.min(1, half / seg[i]) : 0;
      const [a, b] = [points[i], points[i + 1]];
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    }
    half -= seg[i];
  }
  return points[0];
}

/** Region words PokeAPI puts in front of area names ("Kanto Route 1 Area"). */
const REGION_PREFIX = /^(Kanto|Johto|Hoenn|Sinnoh|Unova|Kalos|Alola|Galar|Sevii|Orre) /;

/** The land polygons drawn for a game. */
/** The area name a map files an encounter under (see RegionMap.areaAlias). */
export const areaOf = (map: RegionMap, area: string): string => {
  for (const [re, to] of map.areaAlias ?? []) if (re.test(area)) return area.replace(re, to);
  return area;
};

/** The stage names a map uses: its own post-game name, else the usual ones. */
export const stageLabels = (map: RegionMap): Record<Stage, string> =>
  ({ ...STAGE_LABEL, ...(map.postLabel ? { post: map.postLabel } : {}) });

export const landIn = (map: RegionMap, game: string): [number, number][][] =>
  map.land.flatMap((l) => Array.isArray(l) ? [l] : l.games.includes(game) ? [l.points] : []);

/** Whether a place is on the map for a game (places can be limited to some of a map's games). */
export const inGame = (p: Place, game: string) => !p.games || p.games.includes(game);

/** The sub-area label of an encounter area inside a place: "Granite Cave B1F" in Granite Cave -> "B1F". */
export function subArea(place: Place, area: string): string | null {
  if (place.areas.length < 2) return null;
  if (place.subNames?.[area]) return place.subNames[area];
  const words = place.name.split(' ');
  let rest = area.replace(REGION_PREFIX, '');
  for (const w of words) if (rest.startsWith(w + ' ')) rest = rest.slice(w.length + 1); else if (rest === w) rest = '';
  rest = rest.replace(/\bArea$/, '').replace(/1fsmall Room/, '1F small room').replace(/Backsmall Room/, 'Back, small room').trim();
  return rest || null;
}
