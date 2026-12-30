# Pokédex redesign: plan and decisions

Status: design approved 2026-12-14. Work happens on the `redesign` branch. The
old site, its data and its python/ scripts were removed from the working tree
on 2026-12-14; they live on at the git tag `v1-legacy`.

Mockups: `design/mockups/` holds the source of the design canvas
(https://claude.ai/artifact/RaiTKrV56CJYLFWPo5UPKw). `Main.dc.html` there is
the design system. Every page board imports `Nav.dc.html`.

## Fixed constraints

- Data comes from PokeAPI through a Python pipeline. Since 2026-12-28 the
  user also allows PokemonDB and Serebii to fill gaps PokeAPI leaves
  (Phase 7.7): facts only, cached, rate-limited, credited on the page.
- Seen / caught / favorite tracking stays. (The tracking grid was the home page
  until 2026-12-28; it is now `/national/`, and the home page picks a game.)
- Saved progress is migrated, never lost.
- Features: rich move tables with game tabs, min/max stats, forms and Megas,
  regional dex numbers, sortable stats table, type chart and type pages, move
  dex and move pages, ability and item dexes, a shared nav bar, global search.

## Decisions

| Area | Decision | Why |
|---|---|---|
| Visual design | Direction A, "Field Guide" (tokens below) | Closest to the old site's feel, unified across pages |
| Site framework | Astro + TypeScript, static output | About 5,000 prebuilt pages, one shared layout, small client scripts only where needed |
| file:// support | Dropped; the site is always served | Needed for a real build and real URLs |
| Data | Pipeline writes normalized JSON per entity into `data/`; the Astro build joins it | Replaces the old index/details split |
| Storage | One key, `pokedex.v2` = `{version, seen[], caught[], favorites[], prefs{}}`, using national dex numbers. Replaced 2026-12-28 by `pokedex.v3`, per game (7.1) | Simpler than per-region nesting |
| Migration | On first load, read `pokemonProgress` (all regions merged), `pokemonFavoritesV1`, `selectedRegions` and `selectedTypesV1`, then write v2. Old keys are kept as a backup. Import accepts both old and new export files. | No progress is lost |
| Origin | The old site runs under VS Code Live Server at `127.0.0.1:5500`. The new site's first run must use the same host and port (Astro `server.host`/`port`). Otherwise, export from the old site and import into the new one. | localStorage is per-origin |
| Forms | Forms appear on the Pokémon page (tabs) and in the stats table, but get no home-grid cards | Tracking stays per species |
| Min/max stats | Lv 50 and Lv 100; min = hindering nature, 0 IV, 0 EV; max = helpful nature, 31 IV, 252 EV | PokemonDB-style, readable |
| Items | All PokeAPI items, merged into a few category filters | Complete, but still easy to browse |
| Home page (2026-12-28) | A games page: one card per release (paired versions share one), showing its cover Pokémon's official artwork on the version colours. Each opens `/games/<slug>/`; the national grid moved to `/national/` | The user wanted box art; this needs no new image source or re-hosted cover scans |
| Game dexes | Same grid and tracking as the national dex, in regional order, one section per dex (X/Y's three, DLC dexes under their base game). Colosseum / XD: obtainable Pokémon from encounters, national order. Tracking stays per species, so it is shared by every dex | No new storage; nothing to migrate |

## Design tokens (Field Guide)

- Colour: paper `#f6f4ef`, surface `#ffffff`, ink `#1d2433`, muted `#5b6472`,
  line `#e6e1d7`, accent `#d6453d`, accent-ink `#b3261e` (links, accent
  text), accent-soft `#fbe9e7`, table-head `#f3f0e9`, star `#f5b301`.
- Damage multipliers: 2× `#f8d7bf`, 4× `#b3261e`, ½× `#cfe8d3`, ¼× `#2f7d3f`,
  0× `#1d2433`.
- Type: Nunito 900/800 for headings (44 / 26 / 18), Inter for body (16) and
  tables (14), labels 12 in caps. Numbers use tabular figures and are
  right-aligned.
- Shape: 4-px spacing scale; cards have an 18-px radius, a 1-px line and no
  shadow; inner boxes 12 px; pills fully round; page width 1184 px.
- Type badges use the classic type colours, with white text only on
  Fighting, Poison, Ghost, Dragon and Dark (so each badge has at least
  4.5 : 1 contrast).
- Move category icons: physical = orange burst, special = blue rings,
  status = grey half-circle.

## Progress log

- **2026-12-14:** Design approved. Phase 1 pipeline written and committed
  (`pipeline/`).
  - Run it with `python -m pipeline.build`, then
    `python -m pipeline.validate`. (The cache was seeded once from the
    old pipeline's cache.)
  - Use `--limit N --out .scratch/data` for a quick test build.
  - The cache lives in `pipeline/.cache/` (git-ignored).
- **2026-12-14:** Full dataset built and committed in `data/` (1025 species,
  1351 forms, 938 moves, 315 abilities, 2223 items), passing validation. The
  old site, docs and pipeline were removed; the README was replaced with a
  short status page.
- **2026-12-14:** Phase 2 done.
  - Astro 7 + TypeScript skeleton; design tokens in `src/styles/global.css`.
  - Components: TypeBadge, Card, CategoryIcon, StatBar, Tabs (segmented and
    underline, keyboard accessible), DataTable (sortable).
  - Shared layout with nav; global search (`/search-index.json`, 4,501
    entries) with a grouped dropdown and keyboard navigation.
  - A static home grid of all 1,025 species; `/design-system/` style guide.
- **2026-12-14:** Phase 3 done (not yet tried in a browser by the user).
  - `src/lib/storage.ts`: one `pokedex.v2` key with national dex numbers.
    v1 keys (`pokemonProgress`, `pokemonFavoritesV1`, `selectedRegions`,
    `selectedTypesV1`) migrate on first load and are kept as a backup.
  - 12 unit tests in `tests/storage.test.ts` (`npm test`).
  - Home grid: seen / caught / favorite buttons, totals, per-generation
    caught counts, filters (text incl. abilities, status, types, generations,
    all saved), export, import (v2 or v1 file; replace or merge), cross-tab sync.
  - Fixed: `strictPort` must be set under `vite.server`; Astro ignored it.
  - Dev server pinned to `127.0.0.1:5500` with `strictPort`. VS Code Live
    Server was still holding 5500, so the user must stop it before running
    the new site (needed for migration).
- **2026-12-15:** Phase 4 built (not yet tried in a browser by the user).
  - `/pokemon/<slug>/` for all 1,025 species (`src/pages/pokemon/[slug].astro`).
    Forms are tabs (`?form=` in the URL); every form-specific block is
    prerendered per form and toggled.
  - Sections: hero (art + shiny toggle, tracking buttons on `pokedex.v2`),
    Pokédex data / training / breeding, base stats with Lv 50/100 min–max,
    real regional dex numbers, type defenses, evolution tree (branches) with
    Mega stones, moves, locations, dex entries, sprites.
  - Moves: each page embeds a compact JSON of its forms' learnsets;
    `src/lib/moves-render.ts` renders the first tab at build time and the rest
    in the browser. Prerendering every game would have been ~100 MB of HTML.
  - Pure helpers in `src/lib/pokemon.ts`; 10 more tests in
    `tests/pokemon.test.ts` (22 total).
  - Phase 1 follow-ups resolved: TM labels padded per game (TM001 in
    Scarlet/Violet and Legends Z-A); Japan-only Red/Green and Blue get no
    move tabs; encounter versions get readable names; regional dex uses real
    numbers. Mega Rayquaza has no stone (Dragon Ascent) and says so.
  - Build: ~10 s, 89 MB total (avg ~87 KB a page; Magikarp's locations make
    it the largest at ~500 KB). Fine for static hosting with compression.
- **2026-12-15:** Phase 5 done: the database pages.
  - `/stats/`: every Pokémon in one sortable table (pinned header), filters for
    name, type and generation, and an option to include forms and Megas.
  - `/types/`: the 18×18 chart (click a type to highlight it) and a dual-type
    checker. `/types/<type>/`: matchups both ways, its Pokémon and its moves.
  - `/moves/` (sortable, filterable) and `/moves/<slug>/` for all 938 moves:
    numbers, effect, and "Learned by" per game. Like the Pokémon pages, each
    page embeds a compact payload (`src/lib/learners-render.ts`) and renders
    the first game at build time. It opens on the newest game with a full list
    (Legends Z-A and Champions data in PokeAPI are partial).
  - `/abilities/` and `/abilities/<slug>/` (Pokémon with it, hidden or not).
  - `/items/` with merged category filters and `/items/<slug>/` (Mega Stone
    users, evolutions it causes, wild holders). The 300 Dynamax Crystals
    (garbled PokeAPI text) are left out.
  - Effect texts are PokeAPI markdown. The pipeline now keeps their line
    breaks (`clean_markdown`), and `src/lib/effect-text.ts` renders lists,
    tables (Magnitude, Flail, Camouflage…), `code` and emphasis.
  - Pipeline fixes: duplicate item slugs (roseli-berry) keep the oldest id;
    Scarlet/Violet's "This move can't be used…" placeholder is skipped for
    the newest real description (134 moves). `validate` checks both.
  - 27 tests. Build: 4,225 pages, ~12 s, 163 MB; no broken internal links.
- **2026-12-15:** Phase 6 (finish), all but going live.
  - Lighthouse (Edge, mobile) on home, a Pokémon page, stats, types, a type,
    moves, a move, abilities, items and an item: accessibility, best
    practices and SEO 100 on all; performance 84-100.
  - Fixes from it: favicon (every page logged a 404); type-defense cells now
    carry visually hidden text, not aria-label on a span; the open form's
    artwork loads first (fetchpriority) with a preconnect to the sprite host
    (Charizard 74 → 92); sortable tables tint the sorted column through a
    `<col>` rather than every cell; the stats page no longer refilters on
    load.
  - Remaining cost is layout of the 1,922-row items table (~1.5 s at 4×
    CPU throttling, ~0.4 s on a normal machine). Acceptable for now.
  - Base path: every internal link goes through `src/lib/url.ts`;
    `SITE_BASE=/Poke-Website/` builds for GitHub Pages. Checked: all links
    in a base-path build resolve.
  - Hosting: `.github/workflows/pages.yml` (check, test, build, deploy on
    push to `main`). **Not live yet:** it needs Settings → Pages → Source
    "GitHub Actions", and `redesign` merged to `main`. Both are the user's
    call. On the new address, progress moves over with Export / Import.
  - README rewritten from scratch. The old code was already removed (tag
    `v1-legacy`); the editor recommendation for Live Server was dropped.
- **2026-12-15:** Live. The user approved going live: Pages turned on
  (Source: GitHub Actions) and `redesign` fast-forwarded into `main`.
  The site is at https://sylassloan.github.io/Poke-Website/ and redeploys on
  every push to `main`. Fixes since:
  - CI: `node --test tests/` fails on Node 24, so tests run by file pattern.
  - Item effects were markdown definition lists ("Held
: ..."); the
    pipeline joins them ("Held: ...") and drops a term-less one (Fast Ball).
  - ~1 in 7 sprite URLs from PokeAPI 404 (ORAS, USUM, BDSP, SV, Gen 8 icon
    folders). `pipeline/sprites.py` lists each folder via the GitHub API
    (cached) and drops missing files: 3,627 removed; a 600-image sample of
    the built site is all 200. Koraidon / Miraidon ride modes have no art.
  - Title case: "Lake of Rage", "SOS from Bubbling Spot", "S.S. Anne".
    Encounter conditions group by family ("Weather: Normal, Fog") and drop
    "before or after Hall of Fame".
  - Phones: two home cards a row; base stats fit; filter labels don't wrap.
  - Moves / items with no PokeAPI text say so (Starmobile torques, Strange
    Ball); move meta descriptions read properly.
  - Browser smoke test on the live site (search, tracking + reload, form
    tabs, move game picker, stats sort / filter, type checker, items filter):
    all pass, no console errors. Live Lighthouse: accessibility, best
    practices, SEO 100; performance 87-98.
  - Import / export tested in a browser on the live site: an old-site
    (v1) file replaces, a v2 file merges, a broken file changes nothing,
    export downloads the same data. All pass.
  - A 404 page (nav, search, section links); GitHub Pages serves it.
  - Stats table uses `table-layout: fixed`: blocking time ~230 ms (was
    300-500).
  - These browser checks ran from throwaway scripts (puppeteer-core driving
    Edge), not from the repo. Worth adding as an e2e suite later.
- **2026-12-28:** Games home page.
  - `src/lib/games.ts`: 24 single-player releases (cover forms, version
    colours, dexes). Champions is left out (not single-player); Japan-only
    Red/Green/Blue share Red/Blue's card.
  - Colosseum and XD have no Pokédex. Their pages list what PokeAPI's
    encounters say you can get (Colosseum 55, XD 100), in national order,
    as "Shadow Pokémon" (Snag) and "Gifts / trades / Poké Spots".
  - `/` is the games grid with caught counts per game; it also runs the v1
    migration. `/national/` is the old home grid; `/games/<slug>/` is a
    game's dex. Both use `src/components/DexGrid.astro` (moved out of the
    old `index.astro`). Export / import stay on the national dex only.
  - The Pokémon page breadcrumb and the 404 page link to `/national/`.
  - 6 tests in `tests/games.test.ts` (35 total). Build: 4,251 pages.
    Browser check: marking a Pokémon caught in a game dex shows on the
    home cards and the national dex; no console errors; home images 338 KB.
- **2026-12-28:** Quality pass: Shadow Pokémon, locations, sprites.
  - Shadow counts are now 48 (Colosseum) and 83 (XD). PokeAPI lists the
    Japan-only e-Reader Shadow Togepi, Mareep and Scizor (Card E Room): the
    pipeline marks them "Japan only (e-Reader)" and the game page leaves
    them out. XD's Togepi (Hordel's gift) is a Shadow Pokémon; PokeAPI has
    it as a plain gift, so the pipeline calls it "Shadow Gift". Checked
    against TheGamer's XD table; Bulbapedia and StrategyWiki refused fetches.
    `validate` checks both counts.
  - Locations: the pipeline fetched encounters for default forms only, so
    regional forms showed none (Alolan Rattata, Galarian Meowth...). It now
    fetches every form: 81 non-default forms have encounters.
  - Location rows keep story stages apart ("26–28 before the Hall of Fame",
    "60 after"), not one merged "26–60". Place names get apostrophes,
    floors and Poké words ("Dragon's Den", "Silph Co. 7F", "Shadow Pokémon
    Lab B2F", "Miror B.'s Hideout"); `validate` flags raw ones.
  - Every Locations section says PokeAPI has no location data for BDSP,
    Legends: Arceus, Scarlet / Violet and Legends: Z-A (computed).
  - Sprites: PokeAPI/sprites' Black / White folder holds sprites for later
    Pokémon (670 forms, e.g. Sprigatito, Megas, Alolan forms). A game's
    sprite is now kept only if the form existed by then (form's
    introduction version group) and has moves in that game (its default
    form's for Gigantamax); partial-learnset games (Z-A, Champions) only
    get the generation rule. This also drops Cosplay Pikachu's USUM sprite
    and Deoxys Normal's Emerald / FRLG ones (those games have other
    Formes). `validate` checks no sprite predates its species.
  - Known PokeAPI oddities left as they are: a single Ultra Sun row for
    Kantonian Rattata (Route 1 South).
- **2026-12-28:** 7.0 done: browser tests in the repo.
  - `tests/e2e/` (puppeteer-core, no bundled browser): `harness.ts` serves
    `dist/` with `astro preview`, finds Edge / Chrome
    (`PUPPETEER_EXECUTABLE_PATH` overrides) and gives each test a fresh
    context that fails on page errors, console errors and the site's own
    failed requests. 16 tests in `tracking.e2e.ts` and `pages.e2e.ts`.
  - `npm run e2e` after `npm run build` (~40 s). Honours `SITE_BASE`; on
    Git Bash set `MSYS_NO_PATHCONV=1` or the base path gets mangled.
  - CI runs them after the build, in the runner's Chrome; a failure stops
    the deploy.
- **2026-12-28:** 7.1 done: progress per game.
  - `pokedex.v3` = `{version: 3, national: Marks, games: {slug: Marks},
    favorites, prefs}`, Marks = `{seen, caught, shiny}` (shiny implies
    caught implies seen; `shiny` is stored now so 7.6 needs no new format).
  - The user chose "national only": a v2 save (or v1) migrates into the
    national marks; game dexes start empty. Notice: "Progress is now kept
    per game...". `pokedex.v2` and the v1 keys stay as backups.
  - `DexGrid` takes a `scope`. Game dexes count their own marks. The
    national dex shows its own plus every game's: a mark that comes only
    from games is shown pressed, locked (dashed) and explained ("Caught in
    Red · Blue, FireRed · LeafGreen", release order).
  - Home cards count each game's own caught; the national card, all.
    Pokémon pages mark the national dex for now (7.3 makes them game-aware).
  - Export / import on every dex. Export is the whole save; importing on a
    game's dex fills only that game (the file's marks for it, or all of an
    older export's). Import reads v1, v2 and v3.
  - 14 storage tests (38 unit tests total); browser tests rewritten for per-game marks (18).
  - e2e harness picks a free port (or `E2E_PORT`) and refuses a port that
    already answers: parallel worktrees were hitting each other's servers.
- **2026-12-28:** 7.6 team builder (`/team/`).
  - Pick a game (or All Pokémon), then up to six from a search-as-you-type
    picker (name or number; arrows / Enter / Escape). Forms included,
    Gigantamax skipped. A form is in a game when it has moves in that
    game's version groups (DLC under its base game); the regular form
    always counts unless only another form does (Hisuian Growlithe in
    Legends: Arceus). Members not in a newly picked game stay, marked.
  - Each member: sprite, types, 4× / 2× weaknesses, immunities, link,
    remove. Team defence table (18 attacking types × members, weak /
    resist counts; rows with 3+ weak and no resist are flagged) and STAB
    offence coverage with gaps. (Older type charts added later, see below.)
  - One embedded JSON row per form (1,317 rows; the page is 79 KB, 25 KB
    gzipped). Saved in its own key, `pokedex.team` (not in `pokedex.v2`
    prefs, so the 7.1 storage change doesn't touch it), and in the
    address as `?game=&team=`; the address wins. "Copy link" copies it.
  - Logic in `src/lib/team.ts` (unit tests in `tests/team.test.ts`);
    browser tests in `tests/e2e/team.e2e.ts`. Linked from the 404 page
    and (since the 7.5 merge) the nav. Not in global search (its groups are
    data kinds only).
- **2026-12-28:** 7.2 done: each game's sprites and forms in its dex.
  - `SPRITE_SET` in `games.ts` maps a game to its sprite key (Black 2 /
    White 2 use Black / White's, Let's Go uses its own). `spriteIn()`
    returns `{src, pixel}`; pixel art is Gen 1–5. A dex uses its game's
    set only when at least 90% of its Pokémon have one (`SPRITE_COVERAGE`),
    so Gen 1–6 dexes get their own art and the newer games keep the
    default sprites (their sets are too sparse to look consistent).
  - Pixel sprites render `pixelated`; 3-D era ones get `.smooth`.
  - `gameForm()` in `data.ts` picks the form the game actually has: the
    region's own regional form (Alolan Rattata in Sun / Moon, Galarian in
    Sword / Shield, Paldean Tauros and Wooper, Hisuian in Legends:
    Arceus), else the regular form. Caps, Megas, Gigantamax and battle-only
    forms never count. Card links carry `?form=`.
  - Unit tests for `spriteIn` and the covers; browser tests for Red / Blue
    sprites, X / Y smoothing and Alolan Rattata (48 unit, 22 e2e).
- **2026-12-28:** 7.5 (part): phone nav and dark mode.
  - Phones (<= 640 px): one header row (brand, search, theme, menu). The
    menu button (`aria-expanded`, `aria-controls="site-menu"`) opens the
    links as a panel under the header and focuses the first one; Escape
    returns focus to the button; a click outside or tabbing away closes
    it. The search button unfolds the box over the row (Escape closes the
    results, a second Escape or the X folds it back); `/` works on both.
    Without JS (`html.js` is set by the head script) the old wrapped header
    stays. Desktop is unchanged at >= 1024 px apart from the toggle, which
    takes its room from the search box's basis (320 px max as before).
  - Dark mode: `data-theme` on `<html>`, set before first paint by an
    inline script in `Base.astro` from `localStorage["pokedex.theme"]`
    (its own key, not `pokedex.v2`), else `prefers-color-scheme`. The nav
    toggle is one `aria-pressed` "Dark theme" button (moon / sun): it flips
    the theme; choosing what the system already shows clears the key, so
    the site follows the system again (and system changes, other tabs).
  - Dark tokens sit under `:root[data-theme='dark']` in `global.css`: paper
    `#121519`, surface `#1b1f26`, ink `#ecebe7`, ink-soft `#cdd1d8`, muted
    `#a3abb8`, line `#343a46`, accent `#e5534b`, accent-ink `#ff8f85`,
    accent-soft `#3d2221`, table-head `#252a33`, tab-track `#2b313c`,
    raised `#3b4250` (selected segment). Damage: 2x `#7a4120`, 1/2x
    `#24502f` (light text), 4x `#c8372d`, 1/4x `#2f7d3f` (white), 0x flips to
    `#ecebe7` with dark text. New tokens for former hard-coded colours (both
    themes): `--row-hover`, `--col-sorted`, `--chart-cell`, `--glass`,
    `--glass-soft`, `--star-off/-soft/-ink`, `--hl-ring`, `--shadow-rgb`,
    `--dmg-0-ink`, `--dmg-on`, `--raised`.
  - Contrast on dark surface: ink 13.9, ink-soft 10.8, muted 7.1 (6.2 on
    table-head), accent-ink 7.5 (6.6 on accent-soft), ink on 2x 6.8, on
    1/2x 7.8, white on 4x 5.2, on 1/4x 5.1, dark on 0x 15.4, star-ink on
    star-soft 8.2. Type badges keep their colours and text (5.6 : 1 or
    better on every badge). Category icons and stat bars are not text; the
    darker ones (special, status, Fighting / Poison / Ghost / Dragon / Dark
    badges) sit at 2.5-2.9 : 1 against the dark surface, carried by their
    light glyphs and labels.
  - `tests/e2e/design.e2e.ts`: 5 tests (phone row, menu keyboard / click
    outside, phone search, desktop header, toggle persistence, system dark
    via `emulateMediaFeatures`). 21 e2e tests in all.
- **2026-12-28:** 7.3 done: Pokémon pages that know your game.
  - Each page embeds a small JSON of the games whose dex lists it
    (`gameContexts()` in `data.ts`, built on a per-build cached
    `gameView(game)`: sections, forms, sprites, one order and positions).
  - With `?game=<slug>`: the breadcrumb reads "Red · Blue / Kanto" and goes
    back to that dex; the kicker adds "#004 in Kanto"; the game's sprite
    sits in the artwork's corner (when that dex uses its own set); the game's
    form tab opens (Alolan Raticate in Sun / Moon); the move table opens on
    the game's tab; its location tables open and the rest fold; previous /
    next follow the game's order and keep `?game=` (and `?form=`).
  - Seen / caught on a game-aware page are that game's marks ("Marks for
    Red · Blue"); without `?game=` they stay national.
  - ← / → go to the previous / next Pokémon anywhere on the page except in
    inputs, tab rows and listboxes.
  - Game dex cards link with `?game=` (part of the DexGrid work running in
    parallel). Without JS the page is the national one, as before.
  - `tests/game-context.test.ts` (3) and `tests/e2e/game-pages.e2e.ts` (3).
- **2026-12-28:** 7.4 (part): games in search. A "Games" group, shown
  after Pokémon: the 24 games and the National Pokédex, matched by name,
  region or slug words ("kanto", "lets go"), with "Gen I · Kanto" beside
  each. Index rows gained an optional sixth field (extra match text).
- **2026-12-28:** 7.5 (part): lighter list pages.
  - Astro's scoped styles tag every element of a component; in the long
    tables that was a quarter to a third of the HTML. TypeBadge,
    CategoryIcon (now `.cat-icon`), MoveList, the stats table and the items
    table use global styles under their own class instead.
  - The items rows lost `data-text` (the filter reads each row's text once);
    the moves list draws category icons from one `<CategorySprite />`
    (`<CategoryIcon ref />`).
  - HTML (gzip): items 1.42 MB → 774 KB (142 → 78 KB), moves 1.16 MB →
    680 KB, stats 1.51 MB → 995 KB, national 1.43 → 1.38 MB (the DexGrid
    work does the rest); `dist/` 188 → 184 MB.
  - Layout on load (Edge, 1280 px): items ~0.23 s (was ~0.4 s), moves
    ~0.19 s, stats ~0.24 s. Fixed table layout on items / moves didn't
    help further, so they keep auto layout.
- **2026-12-28:** Team builder: older type charts. A game's generation
  picks the chart: Gen 1 (no Dark / Steel / Fairy; Ghost 0× on Psychic,
  Bug and Poison 2× on each other, Bug 1× on Ghost, Ice 1× on Fire) or
  Gen 2–5 (no Fairy; Steel resists Ghost and Dark). Members show the types
  they had then, from PokeAPI's `pastTypes` (Clefairy Normal to Gen 5,
  Magnemite pure Electric in Gen 1). A note above the defence table says
  which chart is in use. `eraTypes`, `eraChart`, `typesIn` in `team.ts`,
  2 unit tests, 1 browser test; the Red / Blue test now expects 15 types.
- **2026-12-28:** Header with seven links. Team is in the nav; between
  641 and 1119 px the header has two rows (brand, search and theme; then
  every link on one row), above that one row as before. Browser test at
  700 / 900 / 1100 / 1280 px. The no-JS search form now goes to the
  National Pokédex with `?q=` (it pointed at a `/search/` page that never
  existed, without the base path).
- **2026-12-28:** Team builder leaves out cosmetic forms: 50 forms with
  the same types, stats and abilities as their regular form (Pikachu's
  caps and costumes, Totems, Minior's colours, Koraidon / Miraidon builds,
  Tatsugiri, Squawkabilly blue...). `isCosmeticForm()` in `data.ts`.
  Battle-only forms that change types or stats (Primal, Zen Mode,
  Castform) stay. 1,317 → 1,267 rows.
- **2026-12-28:** 7.7 done: locations PokeAPI lacks, from PokemonDB and Serebii.
  - `pipeline/extra_locations.py`, run by hand (`python -m
    pipeline.extra_locations`; `--offline` re-parses the cache). One request
    at a time per site, 2.5 s apart, user agent "pokedex-site-pipeline/1.0
    (personal fan site)". Raw pages are cached under `pipeline/.cache/extra/`
    (~1,100 pages, ~45 min the first time). It writes
    `pipeline/extra-encounters.json` (committed, one row per line);
    `pipeline.build` merges it where PokeAPI has nothing for that form and
    version, and never fetches from these sites.
  - PokemonDB's per-Pokémon pages only list place names, so the primary
    source is its place pages (Sinnoh, Hisui, Paldea: 200 pages) with
    method, levels, rate or rarity, times and form. Serebii fills what
    PokemonDB doesn't have: The Teal Mask, The Indigo Disk and Z-A (+ Mega
    Dimension), Paldea places with no PokemonDB page (Alfornada Cavern,
    towns), Tera Raids, and BDSP / Legends: Arceus gifts, legendaries,
    fossils and trades. Serebii's DLC rows are place lists (no levels or
    rates); Z-A's wild zones have levels.
  - Rows are facts only (place, method, levels, rate or rarity word, short
    conditions such as "Time: Night", "Raid: 3★", "Alpha", "Post-game"),
    each with `source`. Unknown levels or rates show as "—"; Legends:
    Arceus shows PokemonDB's rarity word. Each table from these sources
    ends "Locations for … from PokemonDB" (or Serebii) with a link. The
    "no location data" note is gone (computed, now empty).
  - Forms: PokemonDB's form label and icon; Serebii's "Paldean Form" /
    bold "Alolan Form" lines; Kitakami / Terarium place pages' form ids
    for unlabelled DLC rows (Kitakami Wooper is Johtonian, Polar Biome
    Vulpix is Alolan); Legends: Arceus puts a species with a Hisuian form on
    it. Raids go on the form found wild in that game.
  - Forms with locations now: BDSP 269 / 273, Legends: Arceus 245,
    Scarlet / Violet 387 each, The Teal Mask 185, The Indigo Disk 191,
    Z-A 207, Mega Dimension 371.
  - `validate`: every species in those games' dexes has a location, or
    something it evolves from does (babies: what they hatch from). Misses,
    allowlisted with a reason: Manaphy in BDSP (event only), Walking Wake
    and Iron Leaves in SV (Tera Raid event / HOME).
  - Spot-checked against Serebii (12): Sprigatito gift (Cabo Poco, Lv 5),
    Paldean Wooper, Gimmighoul (Chest at watchtowers, Roaming all over
    Paldea), Hisuian Growlithe (Veilstone Cape, Windbreak Stand), Growlithe
    in BD's Grand Underground only, Zubat in BDSP, Turtwig (Grand
    Underground + Lake Verity gift), Uxie (Lake Acuity, Lv 50), Poltchageist
    (Teal Mask), Bulbasaur and Alolan Vulpix (Indigo Disk), Pichu in Z-A
    (Wild Zone 1, five districts). All match.
  - Gaps: no levels or rates for Teal Mask / Indigo Disk rows; Legends:
    Arceus has rarity words, no levels; where the two sites disagree on
    Paldea places (Blaze Breed Tauros) both are listed; Serebii's Hyperspace
    rows say which rank, not which form for Gimmighoul; whether some Z-A
    legendaries need Mega Dimension isn't recorded. Old PokeAPI-only gaps
    (Kantonian Rattata in Ultra Sun) are unchanged.
  - New e2e test: Sprigatito's Scarlet · Violet table (Cabo Poco, Gift)
    credits PokemonDB. The Scizor story-stage test now looks at every table
    (the newest open one is Z-A now). 17 e2e tests pass.
- **2026-12-28:** 7.4 bulk marking.
  - Shift-click a card's Seen or Caught marks every card from the last one
    clicked to this one: only the cards the filters show, in this dex's
    scope. Each section header has "Mark all seen" / "Mark all caught"
    (the section's shown cards). Text selection is suppressed on shift-click.
  - After a bulk action an undo notice (`#undo`, `role="status"`) says how
    many were marked, with an Undo button that puts back the save from
    before. Any single mark, import or other tab's change clears it.
  - Only what isn't marked yet is added (`toMark`): on the national dex a
    mark that comes only from a game stays that game's (locked), it is not
    copied into the national marks.
  - The grid's script moved to `src/scripts/dexgrid.ts`; it keeps one entry
    per card (id, section, types, search text) and filters and counts from
    those, ready for the lighter national dex (7.5). Pure helpers in
    `src/lib/dexview.ts`. Game dex card links also carry `?game=` (for 7.3).
  - 2 unit tests (`tests/dexview.test.ts`, 50 in all), 4 browser tests
    (`tests/e2e/bulk.e2e.ts`, including dark mode; 31 in all).
- **2026-12-28:** 7.4 "Missing" view.
  - The "Not caught" status became "Missing" (`missing`; a saved
    `not-caught` pref reads as it). It lists what this dex hasn't caught.
  - On game dexes each card carries a short line of where to find it there,
    shown only in the Missing view: the first two areas over the game's
    versions (DLC included; `summarizeEncounters` names), "…" for more, and
    "(Red only)" when only some of its versions have it (`whereText` in
    `pokemon.ts`, `whereInGame` in `data.ts`). No encounters but a
    pre-evolution: "Evolve Bulbasaur". Games PokeAPI has no locations for
    (BDSP, Legends, Scarlet / Violet, Z-A) show one note instead; 7.7 fills
    them. Adds ~40 KB to Sword / Shield's HTML (7.5 slims it).
  - 2 unit tests (52 in all), 2 browser tests (`tests/e2e/views.e2e.ts`; 33 in all).
- **2026-12-28:** 7.4 filters in the URL.
  - Dexes read `?q=&status=&types=&dex=` on load (`types` and `dex` are
    comma lists; `dex` is generation numbers nationally, dex slugs in a
    game) and keep them up to date with `history.replaceState`; defaults
    are left out and other parameters (and the fragment) are kept.
  - A URL with any of them defines the whole view, so a shared link shows
    the same thing for everyone; one with none uses the saved prefs as
    before. Opening a link saves nothing; changing a filter saves status
    and types (and national chips) as before. The filter text is never saved.
  - `parseView` / `viewSearch` in `dexview.ts` (unknown values dropped,
    `not-caught` read as `missing`). 2 unit tests (54 in all), 1 browser
    test (34 in all).
- **2026-12-28:** 7.6 shiny tracking.
  - A third mark on every dex card, a compact ✦ button (`aria-label`
    "Shiny Bulbasaur", star colours when set) beside Seen and Caught, per
    scope. Shiny implies caught implies seen (storage already normalised
    this); un-catching clears it. Shift-click ranges work for it too.
  - Its own meter in the dex header, "· N shiny" in each section header,
    and a "Shiny" status filter (also `?status=shiny`). On the national
    dex a shiny marked only in a game is shown locked, like the others.
  - Pokémon pages get "✦ Caught shiny" beside Seen / Caught (national
    marks, locked when it comes from a game); named apart from the
    artwork's "✦ Shiny" view toggle.
  - The status track wraps on phones (six options no longer fit one row).
  - 1 browser test (35 in all).
- **2026-12-28:** 7.6 progress link.
  - "Copy progress link" beside Export on every dex copies
    `/national/#p=<code>`: the whole save without prefs, JSON compressed
    with `CompressionStream('deflate-raw')`, base64url (`src/lib/share.ts`).
    A full national dex plus two games is ~2.7 KB of link; 400 scattered
    catches ~1 KB. No clipboard: a prompt shows the link to copy.
  - Opening any dex with `#p=` (also pasted into an open tab: `hashchange`)
    shows an offer with the link's counts and Replace mine / Add to mine /
    Ignore (focus on Add). Replace keeps this browser's prefs. It is the
    whole save even on a game's dex (the link is made for the national
    dex), unlike a file import there. Then `#p=` is removed from the
    address. A damaged code says so and changes nothing.
  - 4 unit tests (`tests/share.test.ts`, 58 in all), 3 browser tests
    (`tests/e2e/share.e2e.ts`, including dark mode; 38 in all).
- **2026-12-28:** 7.5 lighter dex pages.
  - Every dex page now carries its cards as one compact JSON
    (`<script type="application/json" id="dex-data">`, `pack` / `unpack`
    in `src/lib/dexcard.ts`: shared sprite folders and ability names,
    0 for the usual values) and only the first section's cards as HTML,
    up to 151 (all of Generation I; Sword / Shield's first 151 of Galar).
  - The script renders the rest from the JSON, in page order, as they come
    within 1,500 px of the screen (an IntersectionObserver on a sentinel
    after each section's grid) or when a filter shows them; printing
    renders all. One `cardHtml()` makes the card for both the build and
    the browser, so they are identical; card styles became global under
    `.dex` (with a copy of the small type badge look) because cards made by
    the script carry no scoped-style attributes.
  - Search, filters, marks, counts, "Mark all", shift-click and the Missing
    view work from the data, so cards not rendered yet count and can be
    bulk-marked. Without JS the first section shows, with a note.
  - HTML: /national/ 1,418 KB -> 247 KB (29 KB gzipped);
    /games/sword-shield/ 1,094 KB -> 283 KB (32 KB gzipped; 1,384 KB just
    before this step, with shiny buttons and where lines). Every dex page
    is under 300 KB.
  - 3 unit tests (`tests/dexcard.test.ts`, 61 in all), 4 browser tests
    (`tests/e2e/lazy.e2e.ts`: sizes, data-driven counts / bulk / search on
    unrendered cards, in-order rendering and shift-click on script-made
    cards, no-JS; 42 in all).
- **2026-12-28:** 8.1 first cut: Hoenn maps for Ruby / Sapphire and
  Emerald (`/maps/`, `/maps/<game>/`). Original SVG schematic in
  `src/lib/maps/hoenn.ts` (16 towns, 34 routes, 31 caves / landmarks, 7
  places "Not on the map"); every encounter area of both games is on one
  place (unit test). Panels prerendered, shown by `:target`; stage filter,
  ✓ for caught in that game, keyboard links, phones scroll the map
  sideways at 900 px. Linked from the home page, each Hoenn dex and search
  ("Emerald map"). 410 KB HTML (19 KB gzipped). 6 unit, 5 browser tests.
  Waiting on the user's review before other regions.
- **2026-12-28:** 8.x Unova: one map (`src/lib/maps/unova.ts`) for Black /
  White and Black 2 / White 2 (19 towns, 23 routes, 35 caves / landmarks,
  1 "Not on the map"); places only in one pair carry `games` (Aspertia,
  Floccesy, Virbank, Humilau, Lentimas, Routes 19–23, Reversal Mountain,
  Clay Tunnel, Underground Ruins, Nature Preserve and so on in B2W2;
  Liberty Garden, Cold Storage, N's Castle in BW). Post-game: the east in
  BW (Routes 11–15, 17, 18, Undella, Abundant Shrine, Giant Chasm,
  Challenger's Cave), the old west in B2W2 (Routes 1–3, Nuvema to
  Nacrene, Pinwheel Forest, Dreamyard, Wellspring Cave, Twist Mountain,
  Icirrus, Dragonspiral Tower) plus Clay Tunnel, Underground Ruins and the
  Nature Preserve. Row-level: BW's Swords of Justice, missed dragon and
  Dreamyard basement after the Hall of Fame; Zoroark and the Game Freak
  Zorua as events; B2W2's Kyurem and Heatran after it. From Bulbapedia /
  Serebii, checked against the data's levels. Generic: `postConditions`
  on a map (B2W2's "Story Progress Juniper Cave of Being", "Special
  Encounter Couldnt Capture Before", BW's "Defeated Ghetsis"), and
  identical rows of areas shown under one label merge (Reversal Mountain's
  13 numbered chambers are "Inside"). BW page 495 KB, B2W2 776 KB (24 / 35
  KB gzipped). 7 unit, 2 browser tests.
- **2026-12-28:** 8.1 ORAS: the Hoenn map for Omega Ruby / Alpha Sapphire.
  - Data: PokeAPI had 293 ORAS rows per version (hordes, legendaries,
    gifts). `pipeline.extra_locations --game oras` reads PokemonDB's 78
    Hoenn place pages (Generation 6 tables: no times column; Horde, DexNav
    and tall-grass headings) and adds 877 / 878 rows (Omega Ruby / Alpha
    Sapphire): single walking encounters, surfing, fishing, underwater
    (as "Seaweed", Emerald's word), DexNav, fossils and trades, with levels
    and rates. Places take PokeAPI's ORAS area names, or the Gen 3 ones;
    PokemonDB's numbered sub-areas map to floors where their hordes match
    PokeAPI's (Granite Cave, Mt. Pyre, Meteor Falls, Route 104), else one
    area for the place (Shoal Cave, Victory Road, Safari Zone...). Its
    numbered Mirage spots are skipped: PokeAPI has all 32 by name. A row
    is left out when PokeAPI has that form, version and method in the same
    place; `pipeline.build` now merges row by row (PokeAPI wins on area +
    method). `--game oras` keeps every other game's rows (the extra cache
    for the other games was gone, so a full re-run would refetch ~1,100
    pages). `validate` checks the New Hoenn dex: Natu and Phanpy (bred),
    Jirachi (event) allowlisted.
  - Map: ORAS-only places (Sea Mauville where the Abandoned Ship was, the
    Battle Resort where the Battle Frontier was, Scorched Slab, Sealed
    Chamber, contest halls in their towns, the Space Center), and "Not on
    the map": Soaring in the sky, Mirage caves / forests / islands /
    mountains (one place each, a row per spot), Crescent Isle, Nameless
    Cavern, Pathless Plain, Trackless Forest, Gnarled Den, Fabled Cave.
    Emerald-only places (Battle Frontier, Artisan Cave, Abandoned Ship,
    Mirage Tower / Island, Altering Cave, Desert Underpass, Terra / Marine
    Cave, the event islands, roaming) are limited to Ruby / Sapphire and
    Emerald. Post-game in ORAS: Sky Pillar (Delta Episode), Battle Resort
    (after the Delta Episode), Birch's Johto / Sinnoh / Unova starters,
    Steven's Beldum, the Space Center's Kecleon; Southern Island's second
    Eon Pokémon is an event (Eon Ticket). Soaring, the Mirage spots, Sea
    Mauville's legendaries and Heatran are main story (after Primal
    Groudon / Kyogre, Serebii). Panels and the page credit PokemonDB.
  - 6 unit tests (`tests/maps-oras.test.ts`), 3 browser tests
    (`tests/e2e/maps-oras.e2e.ts`).
- **2026-12-28:** 8.2 Kanto and Johto maps. `src/lib/maps/kanto.ts` serves
  Red / Blue, Yellow, FireRed / LeafGreen and Let's Go (11 towns, 25
  routes, 13 caves / landmarks); FireRed / LeafGreen add the Sevii Islands
  east of the mainland (7 islands, 28 places, `games` limits them), and
  the other games show only the mainland (`views`, a per-game part of the
  box). `src/lib/maps/johto.ts` serves Gold / Silver, Crystal and
  HeartGold / SoulSilver: Johto and Kanto side by side in a 1760 × 860 box,
  Kanto east, drawn tighter than the Kanto map. Every encounter area of
  all seven games is on one place.
  - Stages: Cerulean Cave after the Hall of Fame in every Kanto game;
    FireRed / LeafGreen's Four to Seven Island, the Ruby Path and the
    roaming beasts post-game, Altering Cave's Mystery Gift Pokémon,
    Navel Rock, Birth Island and the Colosseum disc events; Let's Go's
    legendary birds flying over routes post-game. Johto games: all of
    Kanto plus Route 28 / Mt. Silver post-game (Routes 26 / 27, Tohjo
    Falls and Victory Road stay story); Lugia and Ho-Oh post-game in the
    version whose wing comes from Pewter City (both in Crystal), Crystal's
    Celebi an event; HeartGold / SoulSilver's Embedded Tower, Latias /
    Latios and National Park's National Dex rows post-game, Sinjoh Ruins,
    Primo's password Eggs and the Ranger Manaphy events. Bulbapedia and
    Serebii.
  - Generic changes, backward compatible: `laterRows` can name a
    `version`; "Story Progress National Dex" and "Beat Red" rows count as
    post-game like "Hall of Fame"; `views` per game; `gameVersions()`
    (Let's Go's version group has its own slug). Wide maps (aspect over
    1.7: Johto and FireRed / LeafGreen's Kanto) take the full width with
    the panel under them; on phones every map keeps Hoenn's scale
    (0.75 px per unit) and scrolls sideways.
  - 8 unit tests (`tests/maps-kanto-johto.test.ts`), 3 browser tests
    (`tests/e2e/maps-kanto-johto.e2e.ts`).
- **2026-12-28:** 8.2 Sinnoh (Diamond / Pearl, Platinum) and 8.3 Orre
  (Colosseum, XD). `src/lib/maps/sinnoh.ts`, a 1300 × 800 box: 19 towns,
  30 routes, 29 caves / landmarks, 3 places "Not on the map". It has Mt.
  Coronet down the middle and the Battle Zone island to the north-east.
  Post-game: the Battle Zone (Fight / Survival / Resort Area, Routes
  225–230, Stark Mountain), Route 224, Snowpoint Temple, Cresselia
  roaming, and Platinum's roaming birds. Sendoff Spring and Turnback Cave
  are post-game in Diamond / Pearl (National Pokédex) but part of the
  story in Platinum. Events: Hall of Origin, Flower Paradise, Newmoon
  Island, the Pokémon Ranger Manaphy. The Distortion World is Platinum
  only. Poké Radar, dual-slot and swarm rows stay in their place's stage
  and show the condition on the row.
  `src/lib/maps/orre.ts`, a 1000 × 650 box: 5 towns, 16 landmarks and
  11 untagged roads, with `games` on places found in only one game
  (Citadark Isle, Cipher Key Lair, Poké Spots: XD; The Under, Pyrite
  Cave, Shadow Pokémon Lab: Colosseum). The Card e Room's Japan-only
  e-Reader Shadow Pokémon show as Events, "Not on the map". Post-game
  rows: Colosseum's Ho-Oh, XD's Dragonite and Outskirt Stand (Hordel's
  Togepi, the Elekid trade).
  Generic changes: rows marked "Story Progress National Dex" are
  post-game unless the row also says "Before National Dex". Land can be
  limited to some games. A route with `label: ''` draws no tag. The phone
  map width scales with the map's width (900 px for Hoenn, as before).
  8 unit tests (`tests/maps-sinnoh-orre.test.ts`) and 2 browser tests
  (`tests/e2e/maps-sinnoh-orre.e2e.ts`).
- **2026-12-28:** 8.2 (part): Kalos (X / Y) and Alola (Sun / Moon, Ultra
  Sun / Ultra Moon) maps. `src/lib/maps/kalos.ts` (18 towns, 22 routes, 16
  caves / landmarks, roaming "Not on the map"; Lumiose in the middle) and
  `src/lib/maps/alola.ts` (four islands and Aether Paradise: 10 towns, 18
  routes, 47 spots, 6 "Not on the map"; one map for both pairs, with
  `games` for Ultra Sun / Ultra Moon-only places: Ultra Space Wilds, the
  Ultra Beast worlds, Ultra Megalopolis, Team Rocket's Castle, Heahea Beach,
  Sandy Cave, Ula'ula Beach; and PokeAPI's Sun-only "New Mauville"). Every
  encounter area of the three games is on one place (generic unit test).
  - Post-game, Kalos: the Unknown Dungeon (Mewtwo), Sea Spirit's Den and the
    roaming bird, the Friend Safari (Kiloude City), and Zygarde's chamber in
    Terminus Cave (`laterRows`; the rest of the cave is story). The Pokémon
    Village itself is story (reached from Route 20 before the League).
    Hordes, flowers, ambushes are methods.
  - Post-game, Alola: Poni Grove / Plains / Meadow / Gauntlet / Coast,
    Resolution Cave, the four Tapu ruins, Cosmog at the Lake of the Sunne /
    Moone, Poké Pelago's "Elite Four defeated" batch, Sun / Moon's wild
    Ultra Beasts and Necrozma (Looker's quest) and Type: Null at Aether
    Paradise; Ultra Sun / Ultra Moon's Ultra Warp Ride worlds, Episode RR,
    Type: Null on Ancient Poni Path and Necrozma on Mount Lanakila. Magearna
    (QR code) is an event. SOS battles are a method; Sun / Moon differences
    show as "Sun only".
  - Facts from Serebii and Bulbapedia (Bulbapedia refused automated fetches,
    so mostly Serebii and search summaries of both). Layout checked with a
    label-collision script and screenshots at 1600 px and 390 px, light and
    dark. Pages 440-600 KB HTML (23-31 KB gzipped).
  - 6 unit tests (`tests/maps-kalos-alola.test.ts`, 79 in all), 2 browser
    tests (`tests/e2e/maps-kalos-alola.e2e.ts`, 56 in all).
- **2026-12-29:** 8.4 Hisui (Legends: Arceus), the first open-world map:
  five fields drawn as separate pieces of land laid out like Sinnoh, each
  with its name across it (`labels`), Jubilife Village and Ramanas Island
  south-west, Firespit Island off the Cobalt Coastlands. All 97 encounter
  areas are landmarks in their field (field membership from Serebii's Hisui
  index; positions inside a field approximate); space-time distortions and
  field-wide rows are listed under the map, by field. Serebii's spellings
  fold into PokemonDB's places (Moonbreak Arena, Seabreak Hollow, Bonechill
  Wastelands). The post-game is "After the credits" (`postLabel`): the Plate
  missions, the Forces of Nature and sea's-legend requests, PokemonDB's
  "Post-game" rows, Turnback Cave and Arceus; Dialga / Palkia stay main
  story; Darkrai and Shaymin (other games' save data) are events. Generic:
  `labels`, `postLabel` (`stageLabels()`), and `wide` to force the
  full-width layout for busy maps. 4 unit, 2 browser tests. The sprite
  host moved to jsDelivr's CDN the same day (raw GitHub is slow and answers
  429), and a Maps tab joined the nav.
- **2026-12-29:** 8.5 Galar (Sword / Shield, with both DLCs): Galar drawn
  south to north (Postwick to Wyndon), the Wild Area as its own labelled
  field of 17 zones, and the Crown Tundra (north) and Isle of Armor
  (south-east) as fields to the right; every encounter area is placed.
  Generic: `areaAlias` (a zone's Max Raid dens A–L read as one "Max Raid
  dens" area, one row per species); DLC versions count as their base
  version for "only" labels (else every row was "Sword, Shield only");
  map notes drop "Story: …" (the stage heading says it) and say "Any
  weather" for all nine; `mapView` is memoised; maps over 3,000 rows
  (`isLazy`: Galar's 9,140) carry empty panels and fetch each place's
  tables from a partial page, /maps/<game>/<place>/ (`MapPanel.astro`, shared
  with the inline panels), so the Galar page is 58 KB, not 4.6 MB. Post-game
  from PokeAPI's Hall of Fame conditions plus Zacian / Zamazenta; Let's Go
  gifts at the Meetup Spot are events. 5 unit, 2 browser tests.
- **2026-12-29:** 8.6 Brilliant Diamond / Shining Pearl share the Sinnoh
  map: their area names are mapped onto the DP places, the Grand Underground
  is listed under the map, and Fullmoon Island is drawn for BDSP only.
- **2026-12-29:** 8.7 Lumiose City (Legends: Z-A, with Mega Dimension): a
  schematic city of five districts round Prism Tower, the 20 Wild Zones (with
  their Main Mission unlocks) and the 10 Hyperspace areas. `dlcOf` keeps the
  DLC version's rows from reading as version-only.
- **2026-12-29:** 8.8 Paldea (Scarlet / Violet, with Kitakami and the
  Terarium): provinces round the Great Crater, the two DLC areas to the
  right, panels loaded on open. 5★ / 6★ raids, Pecharunt and the Indigo Disk
  Paradox Pokémon are after the credits. Every game now has a map.
- **2026-12-29:** Data clean-up (Phase 9). `pipeline/extra_fill.py` runs
  after `extra_locations`: Tera Raid levels from the star rating; Legends:
  Arceus levels from Serebii's spawn tables (regular, not Alpha: ~66% of
  walking rows; the rest aren't on Serebii's landmark pages); Scarlet /
  Violet fixed-spawn levels (~78%; Kitakami / Terarium post-game level in the
  notes); wandering Pokémon in the newer games have no fixed level on either
  site and stay "—". BDSP honey tree / Hallowed Tower / Feebas rows get their
  real methods. One spelling per place (AREA_RENAMES). Generations 1-7:
  PokemonDB rows for Pokémon PokeAPI has nowhere in a version (X / Y fossils,
  Bug-Catching Contest, trades and gifts). Pokémon pages show earlier types,
  abilities and stats; Phione no longer evolves into Manaphy; form conditions
  on evolutions. A spot-check of 80 older places against PokemonDB found
  PokeAPI's wild encounters agree (differences are headbutt / special-rod
  level ranges). Guarded by tests/data-quality.test.ts.
- **2026-12-30:** Missing levels, second pass. Wandering Pokémon in Scarlet /
  Violet and the DLCs: the range the game allows there, from PokemonDB (same
  place) or Serebii's grid spawn tables (all 1,632; Area Zero's Paradox
  Pokémon 52-60). Legends: Arceus: same landmark under another method, then
  the field map's spawn tables, and the legendaries from the Interactable /
  Event Spawn sections. SV fixed spawns from their own map tables; BDSP honey
  trees 5-15; Z-A places parsed under a floor's name. Blank levels went from
  ~3,100 to 146 of 103,099 rows: legendaries and story Pokémon neither site
  gives a level for, a few Terarium fixed spawns, Darkrai / Thundurus (LA),
  BDSP Great Marsh binocular Pokémon, Z-A's Old House. The Pokémon header
  dropped the per-game sprite overlay.
- **2026-12-30:** Clean-up follow-ups. Location tables note what a level range
  means in Scarlet / Violet and Legends: Arceus. White Forest (White) and
  Snowbelle City (X / Y) rows are placed. Gens 1-7: PokemonDB's gifts and
  trades are added at places PokeAPI doesn't list them (X / Y's weekday Eevee
  / Magikarp trades, fossil revivals, the post-game starter trades), unless
  PokeAPI has a one-off at that place, a floor included (Celadon's Prize
  Corner); a static encounter counts anywhere in the game. PLACE_ALIASES maps
  PokemonDB's names to PokeAPI's (Tin Tower -> Bell Tower); towns PokeAPI has
  no area for keep PokemonDB's name and the maps list it. PokeAPI's unnamed floors ("Glittering Cave Unknown
  Area 303") read as their place in the tables. Kalos / Galar spot-checked in
  full against PokemonDB: wild encounters agree.
- **Phase 1 follow-ups noticed** (all done; checked 2026-12-30):
  - ~~TM labels come straight from PokeAPI item slugs.~~ `tmLabel` pads them:
    "TM001" in Scarlet / Violet and Z-A, "TM01" elsewhere.
  - ~~Japan-only and newer version groups: which get move tabs.~~
    `SKIPPED_MOVE_GAMES` leaves out `red-green-japan` and `blue-japan`.
  - ~~DLC encounter versions need readable labels.~~ `versionNames` gives
    "Sword: The Isle of Armor".
  - ~~Replace the mockup's regional dex placeholders.~~ The pages use the real
    regional numbers.

## Phases

0. **Design** — done.
1. **Data pipeline** — new `pipeline/` package with a cached PokeAPI client.
   Writes normalized `data/` files: species, pokemon (forms), moves,
   abilities, items, types, pokedexes, version groups. Moves are grouped per
   game. Includes validation.
2. **Skeleton** — Astro + TS project, design tokens, base components
   (TypeBadge, Card, DataTable, Tabs, StatBar, CategoryIcon), layout with
   nav, search index.
3. **Home and tracking** — grid, `pokedex.v2` store, migration with tests,
   import/export.
4. **Pokémon pages.**
5. **Database pages** — stats, types, moves, abilities, items.
6. **Finish** — accessibility and speed checks, hosting, docs rewritten from
   scratch, old code removed. Done; live on GitHub Pages since 2026-12-15.
7. **Games, tracking and polish** — planned 2026-12-28, approved in full by
   the user. Steps below, in build order; each ships on its own.

## Phase 7 plan

Order: the safety net first, then the tracking change everything else
builds on, then the rest roughly by value per effort. Each step is one or
more commits that go live separately, with tests and a browser check.

### 7.0 Browser tests in the repo
- Move the throwaway puppeteer-core scripts into `tests/e2e/` (search,
  tracking + reload, form tabs, move game picker, stats sort / filter, type
  checker, items filter, import / export, games page, game dex).
- `npm run e2e` builds, serves `dist/` and runs them against Edge or Chrome
  (`PUPPETEER_EXECUTABLE_PATH`; GitHub's Ubuntu runner has Chrome). CI runs
  them before deploy.
- Every later step adds its own e2e checks.

### 7.1 Progress per game (storage v3)
- New key `pokedex.v3`: `{version: 3, games: {<game slug>: {seen[], caught[]}},
  national: {seen[], caught[]}, favorites[], shiny[], prefs{}}`. Favorites
  stay global (a liking, not a save file).
- National dex = its own marks (for Pokémon HOME or "I have it somewhere")
  plus everything caught in any game. Cards caught only through games show
  it ("Caught in Red, Emerald") and can't be unmarked there.
- Migration v2 → v3: today's seen / caught become the National marks, so
  every count stays as it is and nothing is lost; game dexes start empty.
  The v2 key is kept as a backup, like v1 was. v1 still migrates (v1 → v2 → v3).
- Export / import write v3 and read v1, v2, v3. Import gets a third choice:
  one game only.
- Home cards and game pages count that game's own marks.
- Decision for the user at the start of 7.1: whether migrated v2 progress
  should go into the national marks only (planned) or also into every game.

### 7.2 Each game's sprites in its dex
- Game dex cards use that game's sprite from `spritesByGen` (Red / Blue's
  for Red / Blue, Crystal's for Crystal). Where a game has none (Scarlet /
  Violet, Legends: Arceus...), fall back to the current sprite.
- Pixel sprites keep `image-rendering: pixelated`; 3-D era ones don't.
- A `gameSprite(form, game)` helper with tests, so 7.3 can reuse it.

### 7.3 Pokémon pages that know your game
- Links from a game dex carry `?game=<slug>`. The page opens moves and
  locations on that game and shows its sprite in the hero.
- "#006 in Kanto" next to the national number when a game is chosen.
- Previous / next links in that game's order (national order otherwise),
  and ← / → keys.
- Breadcrumb goes back to the game dex you came from.

### 7.4 Quick improvements
- **Bulk marking:** shift-click marks a range; each section gets "Mark all
  seen / caught" with an undo notice.
- **"Missing" view:** a status filter on game dexes listing what you haven't
  caught, each with its locations in that game (after 7.7 this covers
  every game).
- **Filters in the URL:** `?q=&status=&types=&dex=` read on load and kept
  up to date, so a filtered view is a link. Saved prefs still apply when the
  URL has none.
- **Games in search:** a fifth search group, "Games" (name and region).

### 7.5 Design
- **Phone nav:** one row on phones: the brand, a search button and a menu
  button that opens the section links. Desktop stays as it is.
- **Dark mode:** follows the system setting, with a toggle in the nav saved
  in prefs. Dark tokens beside the Field Guide ones in `global.css`; type
  badges and damage colours checked for 4.5 : 1 contrast on both.
- **Lighter National dex:** render the first generation, the rest as you
  scroll (or on filter), from one compact JSON. Target: under 300 KB of
  HTML (now 1.3 MB). Same for big game dexes (Sword / Shield, 821 cards).
- Items table layout (~0.4 s) gets the same treatment if it's still slow.

### 7.6 Bigger features
- **Shiny tracking:** a third mark (✦) beside seen and caught, per game,
  with its own count and filter. Needs 7.1.
- **Team builder** (`/team/`): pick up to six from a game's dex (or all),
  with forms. Shows each member's weaknesses, a team weakness table,
  offensive coverage from their types, and gaps. Saved in prefs and as a
  link (`?game=&team=`). Uses the existing type chart. (Built: saved in
  its own key, `pokedex.team`, not in prefs.)
- **Progress link:** "Copy progress link" puts your save, compressed, in
  a URL fragment (`#p=...`, never sent to a server). Opening it offers
  replace or merge, as import does. Export / import stay for big saves.

### 7.7 Location data PokeAPI lacks
- Missing: Brilliant Diamond / Shining Pearl, Legends: Arceus, Scarlet /
  Violet (with The Teal Mask and The Indigo Disk), Legends: Z-A (with
  Mega Dimension). Also the regional-form gaps PokeAPI leaves (Kantonian
  Rattata in Ultra Sun).
- Source: PokemonDB's place pages first (its per-Pokémon tables only name
  places), Serebii for what PokemonDB lacks and to check doubtful rows.
  Both allow these pages in robots.txt; PokemonDB asks for a 2-second crawl delay, used for both.
- `pipeline/extra_locations.py`: fetch once into the cache
  (`pipeline/.cache/extra/`), never on a normal build. A clear user agent,
  one request at a time, 2 s apart (about 1,000 pages, roughly 35 minutes
  the first time).
- Store facts only (place, method, levels, conditions) in PokeAPI's shape,
  marked with their source, so the site renders them the same way. No text
  copied. Each Locations section credits the source for those games.
- `validate` checks every species in those games' dexes has at least one
  way to get it (wild, gift, evolution, trade).
- If either site changes its pages or asks automated tools to stop, the
  cache keeps working and the step is re-run by hand.

### Not changing
- One build, static hosting, no server, no accounts: everything above
  works in the browser (the progress link included).


## Phase 8 plan: region maps

Asked 2026-12-28: pick a game, see its region map, click a place to see the
Pokémon there before and after the Hall of Fame (concept:
pokemoncompletion.com's Emerald map). Decisions with the user:

- **Original drawn maps**, not game art: each region is an SVG in the site's
  style (towns as blocks, land routes as paths, sea routes dashed, caves and
  landmarks as dots), laid out like the game's geography. No images to
  license; sharp at any size; every place is a real link.
- **Hoenn first** (Ruby / Sapphire, Emerald), checked with the user, then
  region by region. Omega Ruby / Alpha Sapphire waits for a location fill
  (PokeAPI lacks most of its sea routes), like 7.7.

### 8.1 Hoenn
- `/maps/` lists the games with a map; `/maps/<game>/` shows the map with a
  side panel (under it on phones). Game dexes link to their map.
- Each place lists every encounter area it covers (exact PokeAPI names, so a
  test can prove every area of the game lands on one place or in
  "Elsewhere"). Floors and rooms (Granite Cave B1F) show as a sub-area.
- Stages: **Main story**, **After the Hall of Fame** and **Events**. A
  place's stage comes from the game (Sky Pillar is post-game in Ruby /
  Sapphire, story in Emerald; the Battle Frontier, Artisan Cave, Desert
  Underpass, Safari Zone extension, Terra / Marine Cave, Steven's Beldum and
  the roaming Eon duo are post-game), rows PokeAPI marks "Hall of Fame" are
  post-game, and event islands and distributions are Events. Facts from
  Bulbapedia / Serebii.
- A stage filter (All / Main story / Post-game / Events) dims places with
  nothing in it. Rows: sprite (the game's own set), name (links with
  `?game=`), method, levels, chance, conditions, version ("Ruby only"), and
  a ✓ when caught in that game.
- Places not on the map (roaming, moving caves, other-game distributions)
  are listed under it as "Elsewhere".
- Works without JS: every panel is prerendered and shown by `:target`.
- `#<place>` in the address opens that place.
