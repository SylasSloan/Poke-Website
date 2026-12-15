# Pokédex

A Pokédex website with seen / caught / favorite tracking, being rebuilt from
scratch. The plan, design decisions and progress are in
[design/PLAN.md](design/PLAN.md). The approved mockups are in
[design/mockups/](design/mockups/).

## Status

- Design: approved.
- Data pipeline: done. See below.
- Website: home grid with tracking, Pokémon pages and the database pages
  (stats, types, moves, abilities, items) are done (Phases 2-5). Phase 6,
  finishing (accessibility, speed, hosting, docs), comes next. The previous
  site is available at the git tag `v1-legacy`:

  ```bash
  git worktree add ../pokemon-v1 v1-legacy
  ```

## Running the site

Needs Node.js (LTS or newer).

```bash
npm install
npm run dev      # http://127.0.0.1:5500
npm run build    # static site in dist/
npm run check    # type-check
npm test         # storage / migration tests
```

The dev server must use `127.0.0.1:5500`, the address the old site ran at,
so it can find the progress the old site saved in your browser. Stop VS Code
Live Server first if it is running; Astro refuses to start on any other port.

`/design-system/` shows every shared component.

## Data pipeline

All data comes from [PokeAPI](https://pokeapi.co). It is built by Python 3
and needs `requests`.

```bash
python -m pipeline.build      # fetch (cached) and write data/
python -m pipeline.validate   # check completeness and references
```

- Responses are cached in `pipeline/.cache/`, so reruns only download what's
  new.
- `python -m pipeline.build --limit 12 --out .scratch/data` makes a quick
  test build.
- `python -m pipeline.build --offline` uses the cache only.

Full documentation will be written once the site is built.
