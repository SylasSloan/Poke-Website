# Pokédex

A Pokédex website with seen / caught / shiny / favorite tracking per game.
Every Pokémon, move, ability, item and type gets its own page, and the home
page lets you pick a game. Data comes from [PokeAPI](https://pokeapi.co),
with locations PokeAPI lacks (BDSP, Legends: Arceus, Scarlet / Violet and
its DLC, Legends: Z-A) from [PokemonDB](https://pokemondb.net) and
[Serebii](https://www.serebii.net), credited under each table.

**Live:** https://sylassloan.github.io/Poke-Website/

- **Games (home):** every single-player game, each opening its own dex in
  regional order, with that game's sprites and regional forms (Colosseum
  and XD: what you can get there). Mark each Pokémon seen, caught, shiny or
  favorite; each game keeps its own progress. Shift-click marks a range,
  "Mark all" marks a section (with undo), and **Missing** lists what you
  haven't caught with where to find it in that game. Filters stay in the
  address, so a filtered view is a link.
- **National Pokédex:** all 1,025 species, showing everything caught in any
  game plus marks of its own. Filter by name, ability, status, type and
  generation. Export and import your progress, or copy a progress link.
- **Pokémon pages:** forms and Megas as tabs, base stats with Lv 50 / 100
  ranges, type defenses, evolutions, moves per game, locations, Pokédex
  entries and sprites. Opened from a game's dex they follow that game: its
  number, sprite, form, moves and locations, previous / next in its order
  (← / → keys), and marks for that game.
- **Team builder:** up to six Pokémon for a game, with each member's
  weaknesses, a team defence table and type coverage, using the type chart
  of the game's generation. Shareable as a link.
- **Stats:** one sortable table of every Pokémon, forms optional.
- **Types:** the type chart, a dual-type checker, and a page per type.
- **Moves, Abilities, Items:** a searchable list of each, and a page for
  every entry (who learns a move in each game, who has an ability, what an
  item does and who holds it).
- **Search:** the box in the nav bar finds Pokémon, games, moves, abilities
  and items. Press `/` to focus it.
- **Dark mode:** follows the system, or the toggle in the nav.

## Running it

Needs Node.js 22.23 or newer.

```bash
npm install
npm run dev      # http://127.0.0.1:5500, live reload
npm test         # unit tests (storage, migration, page helpers)
npm run e2e      # browser tests on dist/ (needs Edge or Chrome; after build)
npm run check    # type-check
npm run build    # static site in dist/ (about 4,200 pages, ~15 s)
npm run preview  # serve dist/
```

The dev server always uses `127.0.0.1:5500` and refuses any other port.
That's where the old version of the site ran (under VS Code Live Server),
and browsers keep saved progress per address, so the same address lets the
new site find and migrate it. Stop Live Server before `npm run dev`.

`/design-system/` shows every shared component and the colour tokens.

## Your saved progress

Progress is saved in your browser's `localStorage` under one key,
`pokedex.v3`, per game:

```json
{ "version": 3,
  "national": { "seen": [1, 4], "caught": [1], "shiny": [] },
  "games": { "red-blue": { "seen": [25], "caught": [25], "shiny": [] } },
  "favorites": [25], "prefs": {} }
```

The numbers are national Pokédex numbers. The National Pokédex shows its
own marks plus every game's. The first time the site loads, it moves an
older save into the national marks: `pokedex.v2` (this site before per-game
tracking) or the old site's keys (`pokemonProgress`, `pokemonFavoritesV1`,
`selectedRegions`, `selectedTypesV1`). Old keys are left in place as a
backup.

**Moving to another address** (for example the hosted site): browsers
don't share saved data between addresses. Use **Export** on the National
Pokédex where your progress is, then **Import** on the new site, or
**Copy progress link** and open it there (the save travels in the part of
the link after `#`, which is never sent to a server). Import
accepts files from every version of this site and from the old one, and
can replace or merge; importing on a game's dex fills only that game.

## Hosting

`npm run build` writes a plain static site to `dist/`. Any static host
works. To serve it below a sub-path, build with the base path set:

```bash
SITE_BASE=/Poke-Website/ npm run build
```

Every internal link goes through `url()` in `src/lib/url.ts`, so links
pick up the base path.

`.github/workflows/pages.yml` deploys to GitHub Pages
(`https://sylassloan.github.io/Poke-Website/`) on every push to `main`. It
needs a one-time setup: in the repository's **Settings → Pages**, set
**Source** to **GitHub Actions**.

## Updating the data

The site reads the JSON in `data/`, which is committed. A Python pipeline
rebuilds it from PokeAPI. It needs Python 3 and `requests`.

```bash
python -m pipeline.build       # fetch from PokeAPI (cached) and write data/
python -m pipeline.validate    # check counts, references and known values
```

- Responses are cached in `pipeline/.cache/` (not committed), so a rerun
  only downloads what is new. `--offline` uses the cache only.
- PokeAPI lists some sprite files that don't exist (whole games are
  missing from its sprite repository). The build lists each sprite folder
  through the GitHub API (cached too) and leaves out missing files, so the
  site shows no broken images. Set `GITHUB_TOKEN` if GitHub's limit of 60
  requests an hour without one gets in the way.
- `python -m pipeline.build --limit 12 --out .scratch/data` makes a quick
  small build for testing.
- Locations PokeAPI lacks come from `pipeline/extra-encounters.json`
  (committed), made by `python -m pipeline.extra_locations` from PokemonDB
  and Serebii pages: one request at a time per site, 2.5 s apart, cached in
  `pipeline/.cache/extra/`. `pipeline.build` only reads the JSON. PokeAPI
  rows win where both exist. Use facts only, and keep the credit lines.

## How the code is organised

```text
pipeline/            Python: PokeAPI client with cache, transform, validate
data/                the normalized dataset the site is built from
src/
  layouts/Base.astro shared page shell (head, nav)
  components/        TypeBadge, Card, DataTable, Tabs, StatBar, Nav (search)…
  components/pokemon/ sections of a Pokémon page
  pages/             one file per route; [slug].astro files make one page per entry
  lib/
    data.ts          loads data/ at build time and joins it
    storage.ts       pokedex.v3 storage (per game), migration, import / export
    pokemon.ts       stat ranges, type defenses, evolution text, TM labels…
    moves-render.ts  move tables on Pokémon pages (build time and in the browser)
    learners-render.ts  "Learned by" lists on move pages
    effect-text.ts   renders PokeAPI's markdown effect texts
    url.ts           internal links with the base path
  styles/global.css  design tokens and shared styles
tests/               node:test unit tests
design/              plan, decisions and the approved mockups
```

Pokémon and move pages hold every game's move lists. Rendering all of
them as HTML would make the site about 100 MB larger. Instead, each page
embeds a compact JSON payload, renders the first game at build time, and
renders other games in the browser when you pick them.

The design (the "Field Guide" colours, type, spacing and components) and
the reasoning behind the main decisions are in
[design/PLAN.md](design/PLAN.md).

## The old site

The first version of the site, with its own data scripts, is kept at the
git tag `v1-legacy`:

```bash
git worktree add ../pokemon-v1 v1-legacy
```
