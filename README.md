# Pokédex

A Pokédex website with seen / caught / favorite tracking, being rebuilt from
scratch. The plan, design decisions and progress are in
[design/PLAN.md](design/PLAN.md). The approved mockups are in
[design/mockups/](design/mockups/).

## Status

- Design: approved.
- Data pipeline: done. See below.
- Website: not built yet (Phase 2 onward). Until then, the previous site is
  available at the git tag `v1-legacy`:

  ```bash
  git worktree add ../pokemon-v1 v1-legacy
  ```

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
