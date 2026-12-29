// Every region map, and which game uses which.
import { HOENN } from './hoenn.ts';
import { KANTO } from './kanto.ts';
import { JOHTO } from './johto.ts';
import { UNOVA } from './unova.ts';
import { SINNOH } from './sinnoh.ts';
import { ORRE } from './orre.ts';
import { KALOS } from './kalos.ts';
import { ALOLA } from './alola.ts';
import { HISUI } from './hisui.ts';
import { GALAR } from './galar.ts';
import { LUMIOSE } from './lumiose.ts';
import { PALDEA } from './paldea.ts';
import type { RegionMap } from './types.ts';

export * from './types.ts';

export const MAPS: RegionMap[] = [KANTO, JOHTO, HOENN, ORRE, SINNOH, UNOVA, KALOS, ALOLA, GALAR, HISUI, PALDEA, LUMIOSE];

/** The map a game (GAMES slug) uses, if it has one yet. */
export function mapFor(game: string): RegionMap | undefined {
  return MAPS.find((m) => m.games.includes(game));
}
