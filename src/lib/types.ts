// The 18 Pokémon types in standard chart order, with display data.

export const TYPES = [
  'normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 'poison', 'ground',
  'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy',
] as const;

export type TypeSlug = (typeof TYPES)[number];

export const TYPE_COLOR: Record<TypeSlug, string> = {
  normal: '#A8A878', fire: '#F08030', water: '#6890F0', electric: '#F8D030', grass: '#78C850',
  ice: '#98D8D8', fighting: '#C03028', poison: '#A040A0', ground: '#E0C068', flying: '#A890F0',
  psychic: '#F85888', bug: '#A8B820', rock: '#B8A038', ghost: '#705898', dragon: '#7038F8',
  dark: '#705848', steel: '#B8B8D0', fairy: '#EE99AC',
};

// Only these backgrounds are dark enough for white text (4.5:1 or better).
const WHITE_TEXT = new Set<TypeSlug>(['fighting', 'poison', 'ghost', 'dragon', 'dark']);

export function typeInk(type: TypeSlug): string {
  return WHITE_TEXT.has(type) ? '#ffffff' : '#1a1a1a';
}

export function typeName(type: string): string {
  return type.charAt(0).toUpperCase() + type.slice(1);
}

export function typeAbbr(type: string): string {
  return type.slice(0, 3).toUpperCase();
}

export function isType(value: string): value is TypeSlug {
  return (TYPES as readonly string[]).includes(value);
}
