// Build-time access to the pipeline's data/ files. Runs in Node during
// `astro build` / `astro dev`, never in the browser.
import fs from 'node:fs';
import path from 'node:path';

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
  dexNumbers: Record<string, number>;
  varieties: { pokemon: string; isDefault: boolean }[];
  evolvesFrom: string | null;
  evolutionChain: number | null;
}

export interface Pokemon {
  id: number;
  slug: string;
  species: string;
  speciesId: number;
  isDefault: boolean;
  formName: string | null;
  types: string[];
  abilities: { slug: string; hidden: boolean }[];
  stats: Record<'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe', number>;
  art: string | null;
  sprite: string | null;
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
  slug: string;
  name: string;
  group: string;
  shortEffect: string | null;
  sprite: string | null;
}

export const getMoves = () => readJson<Move[]>('moves.json');
export const getAbilities = () => readJson<Ability[]>('abilities.json');
export const getItems = () => readJson<Item[]>('items.json');
