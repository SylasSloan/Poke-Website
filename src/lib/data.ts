// Build-time access to the pipeline's data/ files. Runs in Node during
// `astro build` / `astro dev`, never in the browser.
import fs from 'node:fs';
import path from 'node:path';
import type { Encounter, TypeChart, VersionGroup, EvoDetail } from './pokemon.ts';
import { SKIPPED_MOVE_GAMES, tmLabel, compareMachines, titleCase } from './pokemon.ts';

// Labels for PokeAPI's less common learn methods (learnset "other").
const OTHER_METHOD: Record<string, string> = {
  reminder: 'Reminder', train: 'Training', 'xd-purification': 'Purify', 'form-change': 'Form change',
  'zygarde-cube': 'Zygarde Cube', 'light-ball-egg': 'Light Ball egg', 'stadium-surfing-pikachu': 'Stadium',
};
import type { GameMoves, MovesPayload, MoveRow } from './moves-render.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const cache = new Map<string, unknown>();

function readJson<T>(rel: string): T {
  if (!cache.has(rel)) {
    cache.set(rel, JSON.parse(fs.readFileSync(path.join(DATA_DIR, rel), 'utf-8')));
  }
  return cache.get(rel) as T;
}

export interface Species {
  id: number;
  slug: string;
  name: string;
  genus: string | null;
  generation: number;
  isLegendary: boolean;
  isMythical: boolean;
  isBaby: boolean;
  captureRate: number | null;
  baseHappiness: number | null;
  hatchCounter: number | null;
  genderRate: number;
  growthRate: string;
  eggGroups: string[];
  dexNumbers: Record<string, number>;
  varieties: { pokemon: string; isDefault: boolean }[];
  evolvesFrom: string | null;
  evolutionChain: number | null;
  flavor: { text: string; versions: string[] }[];
}

export interface Pokemon {
  id: number;
  slug: string;
  species: string;
  speciesId: number;
  isDefault: boolean;
  formSlug: string | null;
  formName: string | null;
  isMega: boolean;
  isGmax: boolean;
  isRegional: boolean;
  isBattleOnly: boolean;
  types: string[];
  abilities: { slug: string; hidden: boolean }[];
  stats: Record<'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe', number>;
  evYield: Partial<Record<'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe', number>>;
  height: number;
  weight: number;
  baseExperience: number | null;
  art: string | null;
  artShiny: string | null;
  sprite: string | null;
  spriteShiny: string | null;
  /** generation -> game sprite key -> { normal, shiny } */
  spritesByGen: Record<string, Record<string, { normal: string | null; shiny: string | null }>>;
  /** version group -> learn method -> entries */
  learnset: Record<string, {
    levelUp?: [number, string][];
    machine?: [string, string][];
    egg?: string[];
    tutor?: string[];
    other?: [string, string][]; // [method, move]
  }>;
  /** version -> encounters */
  encounters: Record<string, Encounter[]>;
}

export function getSpecies(): Species[] {
  return readJson<Species[]>('species.json');
}

export function getPokemon(slug: string): Pokemon {
  return readJson<Pokemon>(`pokemon/${slug}.json`);
}

export function defaultForm(species: Species): Pokemon {
  const v = species.varieties.find((x) => x.isDefault) ?? species.varieties[0];
  return getPokemon(v.pokemon);
}

export function dexNumber(id: number): string {
  return '#' + String(id).padStart(4, '0');
}

export interface Move {
  id: number;
  slug: string;
  name: string;
  type: string;
  category: string | null;
  power: number | null;
  accuracy: number | null;
  pp: number | null;
  shortEffect: string | null;
  generation: number | null;
}

export interface Ability {
  slug: string;
  name: string;
  shortEffect: string | null;
  generation: number | null;
}

export interface Item {
  id: number;
  slug: string;
  name: string;
  group: string;
  shortEffect: string | null;
  sprite: string | null;
}

export const getMoves = () => readJson<Move[]>('moves.json');
export const getAbilities = () => readJson<Ability[]>('abilities.json');
export const getItems = () => readJson<Item[]>('items.json');

export interface TypeData { slug: string; name: string; generation: number; damageTo: Record<string, number> }
export interface Pokedex { slug: string; name: string; isMainSeries: boolean; region: string | null; versionGroups: string[] }
export interface EvoNode { species: string; details: EvoDetail[]; evolvesTo: EvoNode[] }

export const getTypes = () => readJson<TypeData[]>('types.json');
export const getVersionGroups = () => readJson<VersionGroup[]>('version-groups.json');
export const getPokedexes = () => readJson<Pokedex[]>('pokedexes.json');

let speciesBySlug: Map<string, Species> | undefined;
export function speciesNamed(slug: string): Species | undefined {
  speciesBySlug ??= new Map(getSpecies().map((s) => [s.slug, s]));
  return speciesBySlug.get(slug);
}

export function typeChart(): TypeChart {
  return Object.fromEntries(getTypes().map((t) => [t.slug, t.damageTo]));
}

let chains: Map<number, EvoNode> | undefined;
export function evolutionChain(id: number | null): EvoNode | undefined {
  if (id == null) return undefined;
  chains ??= new Map(readJson<{ id: number; chain: EvoNode }[]>('evolution-chains.json').map((c) => [c.id, c.chain]));
  return chains.get(id);
}

let movesBySlug: Map<string, Move> | undefined;
export function moveNamed(slug: string): Move | undefined {
  movesBySlug ??= new Map(getMoves().map((m) => [m.slug, m]));
  return movesBySlug.get(slug);
}

let itemsBySlug: Map<string, Item> | undefined;
export function itemNamed(slug: string): Item | undefined {
  itemsBySlug ??= new Map(getItems().map((i) => [i.slug, i]));
  return itemsBySlug.get(slug);
}

/**
 * Every form's learnsets for one species, in the compact shape the move
 * tables read (see moves-render.ts). A form with no moves of its own
 * (Gigantamax) points at the default form; identical learnsets are shared.
 */
export function movesPayload(forms: Pokemon[]): MovesPayload {
  const moves: MoveRow[] = [];
  const index = new Map<string, number>();
  const ref = (slug: string): number => {
    let i = index.get(slug);
    if (i === undefined) {
      const m = moveNamed(slug);
      i = moves.length;
      moves.push(m
        ? [m.slug, m.name, m.type, m.category, m.power, m.accuracy, m.pp]
        : [slug, slug, 'unknown', null, null, null, null]);
      index.set(slug, i);
    }
    return i;
  };
  const used = new Set<string>();
  const out: MovesPayload['forms'] = {};
  const seen = new Map<string, string>(); // JSON of a learnset -> first form slug with it
  const fallback = forms.find((f) => f.isDefault) ?? forms[0];
  for (const form of forms) {
    const games: Record<string, GameMoves> = {};
    for (const [vg, l] of Object.entries(form.learnset)) {
      if (SKIPPED_MOVE_GAMES.has(vg)) continue;
      const g: GameMoves = {
        l: (l.levelUp ?? []).map(([lv, s]) => [lv, ref(s)] as [number, number]),
        m: (l.machine ?? [])
          .map(([raw, s]) => ({ ...tmLabel(raw, vg), s }))
          .sort(compareMachines)
          .map((x) => [x.label, ref(x.s)] as [string, number]),
        e: (l.egg ?? []).map(ref),
        t: (l.tutor ?? []).map(ref),
        o: (l.other ?? []).map(([how, s]) => [OTHER_METHOD[how] ?? titleCase(how), ref(s)] as [string, number]),
      };
      if (g.l.length + g.m.length + g.e.length + g.t.length + g.o.length === 0) continue;
      games[vg] = g;
      used.add(vg);
    }
    if (!Object.keys(games).length) {
      if (form !== fallback) out[form.slug] = fallback.slug;
      else out[form.slug] = {};
      continue;
    }
    const key = JSON.stringify(games);
    const same = seen.get(key);
    if (same) out[form.slug] = same;
    else { out[form.slug] = games; seen.set(key, form.slug); }
  }
  const games = getVersionGroups()
    .filter((g) => used.has(g.slug))
    .sort((a, b) => a.order - b.order)
    .map((g) => ({ slug: g.slug, name: g.name, gen: g.generation }));
  return { moves, games, forms: out };
}
