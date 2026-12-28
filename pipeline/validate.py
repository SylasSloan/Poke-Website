"""Check the built data for completeness and broken references.

    python -m pipeline.validate [data-dir]

Exits 1 if anything is wrong, so it can gate the site build.
"""
from __future__ import annotations

import re
import json
import sys
from pathlib import Path

from .transform import TYPES

ROOT = Path(__file__).resolve().parent.parent


def load(d: Path, name: str):
    with open(d / name, encoding="utf-8") as fh:
        return json.load(fh)


def main() -> int:
    d = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "data"
    errors: list[str] = []
    meta = load(d, "meta.json")
    species = load(d, "species.json")
    moves = {m["slug"] for m in load(d, "moves.json")}
    abilities = {a["slug"] for a in load(d, "abilities.json")}
    types = load(d, "types.json")
    vgs = {v["slug"] for v in load(d, "version-groups.json")}
    dexes = {p["slug"] for p in load(d, "pokedexes.json")}
    chains = load(d, "evolution-chains.json")
    pokemon = {p.stem: load(d / "pokemon", p.name) for p in (d / "pokemon").glob("*.json")}
    species_slugs = {s["slug"] for s in species}
    limited = meta.get("limited")

    # Every entity's slug is unique: slugs become page URLs.
    for name in ("moves.json", "abilities.json", "items.json", "species.json"):
        slugs = [x["slug"] for x in load(d, name)]
        dupes = sorted({s for s in slugs if slugs.count(s) > 1})
        if dupes:
            errors.append(f"{name}: duplicate slugs {dupes[:5]}")

    # No placeholder descriptions ("This move can't be used...").
    stale = [x["slug"] for name in ("moves.json", "items.json") for x in load(d, name)
             if re.match(r"This (move|item) can[’']t be used", x.get("flavor") or "")]
    if stale:
        errors.append(f"placeholder flavor text kept for {stale[:5]}")

    # Markdown definition lists are joined ("Held: ...", never "Held : ...").
    spaced = [x["slug"] for name in ("moves.json", "abilities.json", "items.json") for x in load(d, name)
              if re.search(r"\s:\s", (x.get("effect") or "") + " " + (x.get("shortEffect") or ""))]
    if spaced:
        errors.append(f"unjoined definition-list colons in {spaced[:5]}")

    # Type chart: 18 types, and the Gen 6+ chart's known totals.
    if [t["slug"] for t in types] != TYPES:
        errors.append("types.json is not the 18 types in standard order")
    flat = [m for t in types for m in t["damageTo"].values()]
    counts = (flat.count(2.0), flat.count(0.5), flat.count(0.0))
    if counts != (51, 61, 8):
        errors.append(f"type chart totals {counts}, expected (51, 61, 8)")

    # Species: contiguous ids, every variety built, dex numbers point at real dexes.
    ids = [s["id"] for s in species]
    if not limited and ids != list(range(1, len(ids) + 1)):
        errors.append("species ids are not contiguous from 1")
    for s in species:
        for v in s["varieties"]:
            if v["pokemon"] not in pokemon:
                errors.append(f"{s['slug']}: variety {v['pokemon']} has no pokemon file")
        for dex in s["dexNumbers"]:
            if dex not in dexes:
                errors.append(f"{s['slug']}: unknown pokedex {dex}")
        if s["evolvesFrom"] and not limited and s["evolvesFrom"] not in species_slugs:
            errors.append(f"{s['slug']}: evolvesFrom {s['evolvesFrom']} missing")

    # Pokémon: types, abilities, stats, learnset references.
    for slug, p in pokemon.items():
        for t in p["types"]:
            if t not in TYPES:
                errors.append(f"{slug}: unknown type {t}")
        for a in p["abilities"]:
            if a["slug"] not in abilities:
                errors.append(f"{slug}: unknown ability {a['slug']}")
        if set(p["stats"]) != {"hp", "atk", "def", "spa", "spd", "spe"}:
            errors.append(f"{slug}: incomplete stats")
        for vg, ls in p["learnset"].items():
            if vg not in vgs:
                errors.append(f"{slug}: unknown version group {vg}")
            for kind, rows in ls.items():
                for r in rows:
                    mv = r[-1] if isinstance(r, list) else r
                    if mv not in moves:
                        errors.append(f"{slug}: {vg} {kind} move {mv} missing")

    # Game sprites: none from a generation before the form existed (PokeAPI's
    # Black / White folder has sprites for later Pokémon; see sprite_games).
    for slug, p in pokemon.items():
        sp = next((s for s in species if s["slug"] == p["species"]), None)
        for gen in p["spritesByGen"]:
            if sp and int(gen) < sp["generation"]:
                errors.append(f"{slug}: Generation {gen} sprites, but it arrived in Generation {sp['generation']}")

    # Locations: no area names left as raw slugs ("1f", "Pokemon", "Dragons Den").
    raw_area = re.compile(r"\b(\d+f|B\d+f|Bf\d+|Pokemon|Pokespot|Dragons Den)\b")
    bad_areas = sorted({e["area"] for p in pokemon.values() for rows in p["encounters"].values() for e in rows if raw_area.search(e["area"])})
    if bad_areas:
        errors.append(f"raw area names {bad_areas[:5]}")

    # Colosseum and XD: 48 and 83 Shadow Pokémon in the games sold worldwide.
    if not limited:
        for version, want in (("colosseum", 48), ("xd", 83)):
            shadow = {p["species"] for p in pokemon.values() for e in p["encounters"].get(version, [])
                      if e["method"] in ("Snag", "Snag Rematch", "Shadow Gift") and "Japan only (e-Reader)" not in e["conditions"]}
            if len(shadow) != want:
                errors.append(f"{version}: {len(shadow)} Shadow Pokémon, expected {want}")

    # Evolution chains: every species in a chain exists (full builds only).
    if not limited:
        def walk(n):
            if n["species"] not in species_slugs:
                errors.append(f"chain: species {n['species']} missing")
            for c in n["evolvesTo"]:
                walk(c)
        for ch in chains:
            walk(ch["chain"])

    print(f"{d}: {meta['counts']}{' (limited build)' if limited else ''}")
    if errors:
        shown = errors[:40]
        print(f"{len(errors)} problem(s):", *shown, sep="\n  ")
        if len(errors) > len(shown):
            print(f"  ... and {len(errors) - len(shown)} more")
        return 1
    print("OK: all checks passed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
