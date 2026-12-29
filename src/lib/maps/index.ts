// Every region map, and which game uses which.
import { HOENN } from './hoenn.ts';
import { KALOS } from './kalos.ts';
import { ALOLA } from './alola.ts';
import type { RegionMap } from './types.ts';

export * from './types.ts';

export const MAPS: RegionMap[] = [HOENN, KALOS, ALOLA];

/** The map a game (GAMES slug) uses, if it has one yet. */
export function mapFor(game: string): RegionMap | undefined {
  return MAPS.find((m) => m.games.includes(game));
}
