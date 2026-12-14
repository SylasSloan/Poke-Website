"""Import the old pipeline's URL-keyed cache into pipeline/.cache/.

The old scripts kept every PokeAPI response in one large JSON file
(python/pokedex_details_cache.json). Seeding from it saves thousands of
requests on the first full build. Safe to rerun; existing entries are kept.

    python -m pipeline.seed_cache [path/to/pokedex_details_cache.json]
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

from .client import BASE, cache_path, write_cached

DEFAULT = Path(__file__).resolve().parent.parent / "python" / "pokedex_details_cache.json"


def main() -> None:
    src = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT
    if not src.exists():
        print(f"No old cache at {src}; nothing to seed.")
        return
    print(f"Reading {src} ...", flush=True)
    with open(src, encoding="utf-8") as fh:
        old = json.load(fh)
    added = skipped = 0
    for url, data in old.items():
        if not url.startswith(BASE) or data is None:
            skipped += 1
            continue
        if cache_path(url).exists():
            skipped += 1
            continue
        write_cached(url, data)
        added += 1
    print(f"Seeded {added} responses ({skipped} skipped).")


if __name__ == "__main__":
    main()
