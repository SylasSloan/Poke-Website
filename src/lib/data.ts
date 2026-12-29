// Build-time access to the pipeline's data/ files. Runs in Node during
// `astro build` / `astro dev`, never in the browser.
import fs from 'node:fs';
import path from 'node:path';
import type { Encounter, TypeChart, VersionGroup, EvoDetail } from './pokemon.ts';
import { SKIPPED_MOVE_GAMES, tmLabel, compareMachines, titleCase, whereText, versionNames } from './pokemon.ts';

// Labels for PokeAPI's less common learn methods (learnset "other").
const OTHER_METHOD: Record<string, string> = {
  reminder: 'Reminder', train: 'Training', 'xd-purification': 'Purify', 'form-change': 'Form change',
  'zygarde-cube': 'Zygarde Cube', 'light-ball-egg': 'Light Ball egg', 'stadium-surfing-pikachu': 'Stadium',
};
import type { GameMoves, MovesPayload, MoveRow } from './moves-render.ts';
import type { LearnerPayload, LearnerGame } from './learners-render.ts';
import { url } from './url.ts';
import { TYPE_COLOR, isType } from './types.ts';
import type { GridCard } from './dexcard.ts';
import { GAMES, gameSections, encounterSections, regionalNumber, SPRITE_SET, SPRITE_COVERAGE, spriteIn, JAPAN_ONLY, type Game } from './games.ts';
import { gameVersionGroups } from './team.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const cache = new Map<string, unknown>();

// The data keeps PokeAPI's raw.githubusercontent.com sprite links; pages use
// the same files through jsDelivr's CDN, since raw GitHub is slow and answers
// HTTP 429 when a page asks for many sprites at once.
const RAW_SPRITES = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/';
export const SPRITE_CDN = 'https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/';

function readJson<T>(rel: string): T {
  if (!cache.has(rel)) {
    cache.set(rel, JSON.parse(fs.readFileSync(path.join(DATA_DIR, rel), 'utf-8').replaceAll(RAW_SPRITES, SPRITE_CDN)));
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
  /** Types it had before: each entry holds up to and including that generation (Clefairy: Normal to Gen 5). */
  pastTypes?: { generation: number; types: string[] }[];
  abilities: { slug: string; hidden: boolean }[];
  /** Abilities it had before: the whole list up to and including that generation (Gengar: Levitate to Gen 6). */
  pastAbilities?: { generation: number; abilities: { slug: string; hidden: boolean }[] }[];
  /** Stats that were different before, up to and including that generation; Gen 1's single Special is "special". */
  pastStats?: { generation: number; stats: Partial<Record<'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe' | 'special', number>> }[];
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
  priority: number;
  effectChance: number | null;
  target: string;
  shortEffect: string | null;
  effect: string | null;
  flavor: string | null;
  generation: number | null;
}

export interface Ability {
  id: number;
  slug: string;
  name: string;
  isMainSeries: boolean;
  shortEffect: string | null;
  effect: string | null;
  flavor: string | null;
  generation: number | null;
}

export interface Item {
  id: number;
  slug: string;
  name: string;
  category: string;
  group: string;
  cost: number | null;
  flingPower: number | null;
  shortEffect: string | null;
  effect: string | null;
  flavor: string | null;
  sprite: string | null;
  heldBy: string[];
}

export const getMoves = () => readJson<Move[]>('moves.json');
export const getAbilities = () => readJson<Ability[]>('abilities.json');
// The 300 Dynamax Crystals (one per Max Raid den, named like "★And15", with
// garbled "[VAR]" text in PokeAPI) are left out of the site: dex, pages, search.
const HIDDEN_ITEM_CATEGORIES = new Set(['dynamax-crystals']);
let itemList: Item[] | undefined;
export const getItems = () => (itemList ??= readJson<Item[]>('items.json').filter((i) => !HIDDEN_ITEM_CATEGORIES.has(i.category)));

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

// ---------------------------------------------------------------- whole-dex indexes (Phase 5)

export interface FormEntry { form: Pokemon; species: Species; name: string; formLabel: string | null; href: string }

let formsCache: FormEntry[] | undefined;
/** Every form of every species, in national order, default form first. */
export function allForms(): FormEntry[] {
  formsCache ??= getSpecies().flatMap((sp) => sp.varieties.map((v) => {
    const form = getPokemon(v.pokemon);
    return {
      form, species: sp,
      name: form.isDefault ? sp.name : form.formName ?? sp.name,
      formLabel: form.isDefault ? null : form.formName ?? form.slug,
      href: form.isDefault ? url(`/pokemon/${sp.slug}/`) : url(`/pokemon/${sp.slug}/?form=${form.slug}`),
    };
  }));
  return formsCache;
}

/** Gigantamax forms copy their base form's stats, types and abilities, so lists skip them. */
export const isListedForm = (e: FormEntry) => !e.form.isGmax;

/**
 * A form that only looks different: same types, stats and abilities as its
 * species' regular form (Pikachu's caps, Totems, Minior's colours, Koraidon's
 * builds). Pickers that care about battle use leave these out.
 */
export function isCosmeticForm(e: FormEntry): boolean {
  if (e.form.isDefault) return false;
  const base = defaultForm(e.species);
  const same = (x: unknown, y: unknown) => JSON.stringify(x) === JSON.stringify(y);
  return same(e.form.types, base.types) && same(e.form.stats, base.stats) && same(e.form.abilities, base.abilities);
}

/**
 * Forms that appear in "learned by" lists: default forms plus forms with a
 * learnset of their own (regional forms...). Megas, Gigantamax and other
 * battle-only forms repeat their base form's moves, so they are left out,
 * and so is any form whose list for a game equals its default form's.
 */
function learnerForms(): FormEntry[] {
  return allForms().filter((e) => e.form.isDefault || (!e.form.isMega && !e.form.isGmax && !e.form.isBattleOnly));
}

type RawLearners = Map<string, { l: [number, number][]; m: number[]; e: number[]; t: number[]; o: [string, number][] }>;
let learnerCache: { forms: FormEntry[]; byMove: Map<string, RawLearners> } | undefined;

function learnerIndex() {
  if (learnerCache) return learnerCache;
  const forms = learnerForms();
  const byMove = new Map<string, RawLearners>();
  const defaults = new Map(allForms().filter((e) => e.form.isDefault).map((e) => [e.species.slug, e.form]));
  const slot = (move: string, vg: string) => {
    let games = byMove.get(move);
    if (!games) byMove.set(move, (games = new Map()));
    let g = games.get(vg);
    if (!g) games.set(vg, (g = { l: [], m: [], e: [], t: [], o: [] }));
    return g;
  };
  forms.forEach((entry, i) => {
    const base = defaults.get(entry.species.slug);
    for (const [vg, l] of Object.entries(entry.form.learnset)) {
      if (SKIPPED_MOVE_GAMES.has(vg)) continue;
      if (!entry.form.isDefault && base && JSON.stringify(base.learnset[vg]) === JSON.stringify(l)) continue;
      for (const [lv, m] of l.levelUp ?? []) slot(m, vg).l.push([i, lv]);
      for (const [, m] of l.machine ?? []) slot(m, vg).m.push(i);
      for (const m of l.egg ?? []) slot(m, vg).e.push(i);
      for (const m of l.tutor ?? []) slot(m, vg).t.push(i);
      for (const [how, m] of l.other ?? []) slot(m, vg).o.push([OTHER_METHOD[how] ?? titleCase(how), i]);
    }
  });
  learnerCache = { forms, byMove };
  return learnerCache;
}

/** Who learns a move, per game, in the compact shape learners-render.ts reads. */
export function learnersPayload(move: string): LearnerPayload {
  const { forms, byMove } = learnerIndex();
  const games: RawLearners = byMove.get(move) ?? new Map();
  // Learners are numbered in site order (species, then its forms with the
  // regular form first), so a learner's index breaks ties when sorting by number.
  const used = new Set<number>();
  for (const g of games.values()) {
    for (const [i] of g.l) used.add(i);
    for (const i of [...g.m, ...g.e, ...g.t]) used.add(i);
    for (const [, i] of g.o) used.add(i);
  }
  const order = [...used].sort((a, b) => a - b);
  const local = new Map(order.map((i, j) => [i, j]));
  const mons: LearnerPayload['mons'] = order.map((i) => {
    const e = forms[i];
    return [e.href, e.name, e.species.id, e.form.types, e.form.sprite ? e.form.id : 0];
  });
  const ref = (i: number) => local.get(i)!;
  const uniq = (xs: number[]) => [...new Set(xs)].map(ref);
  const data: Record<string, LearnerGame> = {};
  for (const [vg, g] of games) {
    data[vg] = {
      l: g.l.map(([i, lv]) => [ref(i), lv] as [number, number]),
      m: uniq(g.m), e: uniq(g.e), t: uniq(g.t),
      o: g.o.map(([how, i]) => [how, ref(i)] as [string, number]),
    };
  }
  const list = getVersionGroups()
    .filter((g) => data[g.slug])
    .sort((a, b) => a.order - b.order)
    .map((g) => ({ slug: g.slug, name: g.name, gen: g.generation }));
  return { mons, games: list, data };
}

let abilityCache: Map<string, { entry: FormEntry; hidden: boolean }[]> | undefined;
/** Forms that can have each ability (Gigantamax skipped). */
export function abilityHolders(slug: string) {
  if (!abilityCache) {
    abilityCache = new Map();
    for (const e of allForms().filter(isListedForm)) {
      for (const a of e.form.abilities) {
        const list = abilityCache.get(a.slug) ?? [];
        list.push({ entry: e, hidden: a.hidden });
        abilityCache.set(a.slug, list);
      }
    }
  }
  return abilityCache.get(slug) ?? [];
}

export interface ItemUse { from: string; to: string; how: 'use' | 'held' }
let itemEvoCache: Map<string, ItemUse[]> | undefined;
/** Evolutions an item causes: used on the Pokémon, or held while it levels up / is traded. */
export function evolutionsByItem(item: string): ItemUse[] {
  if (!itemEvoCache) {
    itemEvoCache = new Map();
    const add = (k: string, u: ItemUse) => {
      const list = itemEvoCache!.get(k) ?? [];
      if (!list.some((x) => x.from === u.from && x.to === u.to && x.how === u.how)) list.push(u);
      itemEvoCache!.set(k, list);
    };
    const walk = (n: EvoNode) => {
      for (const c of n.evolvesTo) {
        for (const d of c.details) {
          if (d.trigger === 'use-item' && typeof d.item === 'string') add(d.item, { from: n.species, to: c.species, how: 'use' });
          if (typeof d.held_item === 'string') add(d.held_item, { from: n.species, to: c.species, how: 'held' });
        }
        walk(c);
      }
    };
    for (const c of readJson<{ id: number; chain: EvoNode }[]>('evolution-chains.json')) walk(c.chain);
  }
  return itemEvoCache.get(item) ?? [];
}

// ---------------------------------------------------------------- dex grids (national and per game)

let abilityNames: Map<string, string> | undefined;
/**
 * One trackable card for DexGrid; `number` is the label shown ("#0006" or
 * "#006"). `form` overrides the species' regular form (a game's regional
 * form), `sprite` the sprite (a game's own).
 */
export function gridCard(s: Species, number: string, form?: Pokemon, sprite?: { src: string; pixel: boolean } | null): GridCard {
  abilityNames ??= new Map(getAbilities().map((a) => [a.slug, a.name]));
  const p = form ?? defaultForm(s);
  return {
    id: s.id, slug: s.slug, name: s.name, number,
    formSlug: p.isDefault ? null : p.slug,
    types: p.types, sprite: sprite?.src ?? p.sprite,
    // Default sprites and Gen I–V game sprites are pixel art; later game sprites are renders.
    pixel: sprite ? sprite.pixel : true,
    abilities: p.abilities.map((a) => abilityNames!.get(a.slug) ?? a.slug),
  };
}

/**
 * The form a game's dex shows for a species: the form native to the game's
 * region if it has one there (Alolan Rattata in Sun / Moon, Galarian Meowth
 * in Sword / Shield), else the regular form if that is in the game (has
 * moves there), else any regional form that is (Legends: Z-A's Alolan and
 * Hisuian forms). Megas, Gigantamax and battle-only forms never.
 */
export function gameForm(s: Species, game: Game): Pokemon {
  const groups = gameVersionGroups(game.slug);
  const forms = s.varieties.map((v) => getPokemon(v.pokemon)).filter((f) => !f.isMega && !f.isGmax && !f.isBattleOnly);
  const inGame = (f: Pokemon) => groups.some((g) => f.learnset[g]);
  // Pikachu's caps ("alola-cap") are costumes, not regional forms.
  const regional = forms.filter((f) => !f.isDefault && f.isRegional && !(f.formSlug ?? '').endsWith('-cap') && inGame(f));
  const native = regional.find((f) => (f.formSlug ?? '').startsWith(game.region.toLowerCase()));
  if (native) return native;
  const regular = forms.find((f) => f.isDefault) ?? defaultForm(s);
  if (inGame(regular)) return regular;
  return regional[0] ?? regular;
}

let encounterCache: Map<string, Map<string, Set<string>>> | undefined;
/** Species slug -> encounter methods it has in one version (any of its forms), Japan-only e-Reader ones left out. */
export function encounterMethods(version: string): Map<string, Set<string>> {
  encounterCache ??= new Map();
  let m = encounterCache.get(version);
  if (!m) {
    m = new Map();
    for (const { form, species } of allForms()) {
      for (const e of form.encounters[version] ?? []) {
        if (e.conditions.includes(JAPAN_ONLY)) continue; // not in the games sold outside Japan
        const set = m.get(species.slug) ?? new Set<string>();
        set.add(e.method);
        m.set(species.slug, set);
      }
    }
    encounterCache.set(version, m);
  }
  return m;
}

/**
 * Where to find a species in a game, for its card in the "Missing" view: the
 * game form's encounters in the game's versions (DLC included), else any
 * form's; null if the game lists none (see whereText).
 */
export function whereInGame(s: Species, form: Pokemon, game: Game): string | null {
  const all = getVersionGroups();
  const groups = gameVersionGroups(game.slug).map((g) => all.find((x) => x.slug === g)).filter((g) => g !== undefined);
  const names = versionNames(groups);
  const versions = groups.flatMap((g, i) => g.versions.map((v) => ({ slug: v, name: names.get(v) ?? v, base: i === 0 })));
  const forms = [form, ...s.varieties.map((v) => getPokemon(v.pokemon)).filter((f) => f.slug !== form.slug && !f.isMega && !f.isGmax)];
  for (const f of forms) {
    const text = whereText(versions.map((v) => ({
      ...v, encounters: (f.encounters[v.slug] ?? []).filter((e) => !e.conditions.includes(JAPAN_ONLY)),
    })));
    if (text) return text;
  }
  return null;
}

/** A game's dex sections: its regional dexes, or (Colosseum, XD) what you can get there. */
export function gameDex(game: Game) {
  return game.encounters
    ? encounterSections(getSpecies(), encounterMethods(game.encounters))
    : gameSections(game, getSpecies());
}

let noEncounterGames: string[] | undefined;
/** Main-series games with no location data at all (from PokeAPI, PokemonDB or Serebii), oldest first. */
export function gamesWithoutEncounters(): string[] {
  if (!noEncounterGames) {
    const seen = new Set<string>();
    for (const { form } of allForms()) for (const [v, rows] of Object.entries(form.encounters)) if (rows.length) seen.add(v);
    noEncounterGames = getVersionGroups()
      .filter((g) => !SKIPPED_MOVE_GAMES.has(g.slug) && !g.slug.startsWith('the-') && g.slug !== 'champions' && g.slug !== 'mega-dimension')
      .filter((g) => !g.versions.some((v) => seen.has(v)))
      .sort((a, b) => a.order - b.order)
      .map((g) => g.name);
  }
  return noEncounterGames;
}

export interface GameView {
  game: Game;
  sections: ReturnType<typeof gameDex>['sections'];
  ids: number[];
  /** The number a card shows: regional ("#006"), or national for Colosseum / XD. */
  number: (n: number) => string;
  /** Species id -> the form this game has (gameForm). */
  forms: Map<number, Pokemon>;
  /** Species id -> the game's own sprite, when its set covers the dex (else empty). */
  sprites: Map<number, { src: string; pixel: boolean }>;
  /** One order across the sections, each species once (first appearance: Paldea before Kitakami). */
  order: { species: Species; number: number; title: string }[];
  /** Species id -> index in `order`. */
  pos: Map<number, number>;
}

const viewCache = new Map<string, GameView>();
/**
 * Everything a game's dex shows, worked out once per build: its sections,
 * the form and sprite of each species. A game's own sprites are used only
 * when at least SPRITE_COVERAGE of its dex has one, so a dex never mixes
 * styles much (newer games keep the default sprites).
 */
export function gameView(game: Game): GameView {
  let v = viewCache.get(game.slug);
  if (v) return v;
  const { sections, ids } = gameDex(game);
  const forms = new Map(sections.flatMap((d) => d.entries).map((e) => [e.species.id, gameForm(e.species, game)]));
  const set = SPRITE_SET[game.slug];
  const own = new Map<number, { src: string; pixel: boolean }>();
  if (set) for (const [id, f] of forms) { const s = spriteIn(f.spritesByGen, set); if (s) own.set(id, s); }
  const useOwn = forms.size > 0 && own.size / forms.size >= SPRITE_COVERAGE;
  const order: GameView['order'] = [];
  const pos = new Map<number, number>();
  for (const d of sections) for (const e of d.entries) {
    if (pos.has(e.species.id)) continue;
    pos.set(e.species.id, order.length);
    order.push({ species: e.species, number: e.number, title: d.title });
  }
  v = {
    order, pos,
    game, sections, ids,
    number: game.encounters ? dexNumber : regionalNumber,
    forms,
    sprites: useOwn ? own : new Map(),
  };
  viewCache.set(game.slug, v);
  return v;
}

/** A neighbour in a game's order, for previous / next links. */
export interface GameStep { slug: string; name: string; number: string; form: string | null }
/** What a Pokémon page needs to show itself as part of one game (?game=). */
export interface GameContext {
  slug: string;
  name: string;
  region: string;
  /** "#006 in Kanto", or null for Colosseum / XD (no dex of their own). */
  label: string | null;
  /** The form the game's dex shows, when it isn't the regular one. */
  form: string | null;
  /** Form slug -> that form's sprite in this game (only when the game's set is used). */
  sprites: Record<string, string>;
  /** Pixel art (Gen I–V), so the page scales it crisply. */
  pixel: boolean;
  /** Move tab (version group) to open, when this species has moves there. */
  moves: string | null;
  /** Encounter version slugs of the game, to open its locations. */
  versions: string[];
  prev: GameStep | null;
  next: GameStep | null;
}

/** Every game whose dex lists the species, in release order. */
export function gameContexts(s: Species): GameContext[] {
  const groups = getVersionGroups();
  const out: GameContext[] = [];
  for (const game of GAMES) {
    const v = gameView(game);
    const { order } = v;
    const i = v.pos.get(s.id);
    if (i === undefined) continue;
    const step = (e: { species: Species; number: number } | undefined): GameStep | null => {
      if (!e) return null;
      const f = v.forms.get(e.species.id);
      return { slug: e.species.slug, name: e.species.name, number: v.number(e.number), form: f && !f.isDefault ? f.slug : null };
    };
    const form = v.forms.get(s.id)!;
    const sprites: Record<string, string> = {};
    let pixel = true;
    if (v.sprites.size) {
      const set = SPRITE_SET[game.slug];
      for (const p of s.varieties.map((x) => getPokemon(x.pokemon))) {
        const sp = spriteIn(p.spritesByGen, set);
        if (sp) { sprites[p.slug] = sp.src; pixel = sp.pixel; }
      }
    }
    const vgs = gameVersionGroups(game.slug);
    const versions = game.encounters
      ? [game.encounters]
      : groups.filter((g) => vgs.includes(g.slug)).flatMap((g) => g.versions);
    out.push({
      slug: game.slug, name: game.name, region: game.region,
      label: game.encounters ? null : `${v.number(order[i].number)} in ${order[i].title}`,
      form: form.isDefault ? null : form.slug,
      sprites, pixel,
      moves: vgs.find((g) => !SKIPPED_MOVE_GAMES.has(g) && Object.keys(form.learnset).includes(g)) ?? null,
      versions,
      prev: step(order[i - 1]), next: step(order[i + 1]),
    });
  }
  return out;
}
