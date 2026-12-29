"""Build the site's normalized data files from PokeAPI.

    python -m pipeline.build              # everything
    python -m pipeline.build --limit 12   # first 12 species, for a quick test
    python -m pipeline.build --offline    # cache only, no network

Writes into data/ (or --out):
    meta.json, types.json, version-groups.json, pokedexes.json,
    species.json, evolution-chains.json, moves.json, abilities.json,
    items.json, pokemon/<slug>.json (one per form)
"""
from __future__ import annotations

import argparse
import json
import time
from datetime import datetime, timezone
from pathlib import Path

from . import transform as T
from .client import Client
from .sprites import SpriteIndex

ROOT = Path(__file__).resolve().parent.parent


def write(path: Path, data) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    with open(tmp, "w", encoding="utf-8") as fh:
        json.dump(data, fh, ensure_ascii=False, separators=(",", ":"))
    tmp.replace(path)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--out", default=str(ROOT / "data"))
    ap.add_argument("--limit", type=int, default=0, help="only the first N species (and only the moves, abilities and items they use)")
    ap.add_argument("--workers", type=int, default=8)
    ap.add_argument("--offline", action="store_true")
    args = ap.parse_args()
    out = Path(args.out)
    c = Client(workers=args.workers, offline=args.offline)
    started = time.time()

    # Reference data -------------------------------------------------------
    vg_raw = c.get_many([r["url"] for r in c.list_all("version-group")], "version groups")
    version_raw = c.get_many([r["url"] for r in c.list_all("version")], "versions")
    version_names = {v["name"]: T.en(v.get("names")) or T.titleize(v["name"]) for v in version_raw.values()}
    version_groups = sorted((T.version_group(v, version_names) for v in vg_raw.values()), key=lambda v: v["order"])
    vg_rank = {v["slug"]: i for i, v in enumerate(version_groups)}
    version_rank = {ver: vg_rank[v["slug"]] * 10 + j for v in version_groups for j, ver in enumerate(v["versions"])}

    types = [T.type_record(c.get(f"type/{t}")) for t in T.TYPES]
    dex_raw = c.get_many([r["url"] for r in c.list_all("pokedex")], "pokedexes")
    pokedexes = [T.pokedex(d) for d in dex_raw.values()]

    # Machines: (move, version group) -> "TM125" ----------------------------
    machine_raw = c.get_many([r["url"] for r in c.list_all("machine")], "machines")
    machine_labels = {
        (m["move"]["name"], m["version_group"]["name"]): T.machine_label(m["item"]["name"])
        for m in machine_raw.values()
    }

    # Species and their forms ---------------------------------------------
    species_list = c.list_all("pokemon-species")
    species_list.sort(key=lambda r: T.id_of(r["url"]))
    if args.limit:
        species_list = species_list[: args.limit]
    species_raw = c.get_many([r["url"] for r in species_list], "species")
    species = [T.species(s, version_rank) for s in species_raw.values()]
    species_by_slug = {s["slug"]: s for s in species}

    # Numeric URLs (not names) so responses cached by the old pipeline are reused.
    variety_refs = [f"pokemon/{T.id_of(v['pokemon']['url'])}" for s in species_raw.values() for v in s.get("varieties", [])]
    pokemon_raw = c.get_many(variety_refs, "pokemon", missing_ok=True)
    form_refs = [p["forms"][0]["url"] for p in pokemon_raw.values() if not p.get("is_default", True) and p.get("forms")]
    form_raw = {T.id_of(u): v for u, v in c.get_many(form_refs, "forms", missing_ok=True).items()}
    # Every form: PokeAPI files regional forms' encounters under the form
    # (Alolan Rattata's Alola routes are on rattata-alola, not rattata).
    enc_refs = [f"pokemon/{p['id']}/encounters" for p in pokemon_raw.values()]
    enc_raw = c.get_many(enc_refs, "encounters", missing_ok=True)

    pokemon_records = []
    form_of: dict[int, dict | None] = {}  # pokemon id -> its pokemon-form record
    for ref, p in pokemon_raw.items():
        form = None
        if not p.get("is_default", True) and p.get("forms"):
            form = form_raw.get(T.id_of(p["forms"][0]["url"]))
        form_of[p["id"]] = form
        sp = species_by_slug.get(p["species"]["name"])
        pokemon_records.append(T.pokemon(
            p, form, sp["name"] if sp else T.titleize(p["species"]["name"]), machine_labels,
            vg_rank, version_rank, enc_raw.get(f"pokemon/{p['id']}/encounters"),
        ))

    # Locations PokeAPI lacks (BDSP, Legends, Scarlet / Violet, Z-A, most of
    # ORAS), from the committed file pipeline.extra_locations writes. PokeAPI
    # rows win.
    extra = T.load_extra_encounters()
    added = T.merge_extra_encounters(pokemon_records, extra, version_rank)
    print(f"Extra locations: {added} form/version tables from {T.EXTRA_ENCOUNTERS.name}", flush=True)

    # Game sprites only for games each form is in (see transform.sprite_games).
    vg_gen = {v["slug"]: v["generation"] for v in version_groups}
    version_vg = {ver: v["slug"] for v in version_groups for ver in v["versions"]}
    defaults = {p["species"]: p for p in pokemon_records if p["isDefault"]}
    for p in pokemon_records:
        form = form_of.get(p["id"])
        sp = species_by_slug.get(p["species"])
        intro = vg_gen.get(((form or {}).get("version_group") or {}).get("name"), 0) or (sp["generation"] if sp else 1)
        base = defaults.get(p["species"], p)
        T.sprite_games(p, intro, base["learnset"], vg_gen, version_vg)

    chain_ids = sorted({s["evolutionChain"] for s in species if s["evolutionChain"]})
    chains_raw = c.get_many([f"evolution-chain/{i}" for i in chain_ids], "evolution chains")
    chains = [T.evolution_chain(ch) for ch in chains_raw.values()]

    # Moves, abilities, items ---------------------------------------------
    if args.limit:
        move_refs = sorted({mv for p in pokemon_records for vg in p["learnset"].values()
                            for rows in vg.values() for mv in (r[-1] if isinstance(r, list) else r for r in rows)})
        move_refs = [f"move/{m}" for m in move_refs]
        ability_refs = sorted({f"ability/{a['slug']}" for p in pokemon_records for a in p["abilities"]})
    else:
        move_refs = [r["url"] for r in c.list_all("move")]
        ability_refs = [r["url"] for r in c.list_all("ability")]
    moves = sorted((T.move(m, vg_rank) for m in c.get_many(move_refs, "moves").values()), key=lambda m: m["name"])
    abilities = sorted((T.ability(a, vg_rank) for a in c.get_many(ability_refs, "abilities").values()
                        if a.get("is_main_series", True)), key=lambda a: a["name"])

    cat_raw = c.get_many([r["url"] for r in c.list_all("item-category")], "item categories")
    pocket_by_category = {cat["name"]: cat["pocket"]["name"] for cat in cat_raw.values()}
    item_list = c.list_all("item")
    if args.limit:
        item_list = item_list[: args.limit * 5]
    # PokeAPI lists a few items twice under one slug (roseli-berry: ids 723 and
    # 2279, the newer one without text). Keep the oldest id for each slug.
    by_slug: dict[str, dict] = {}
    for it in sorted((T.item(i, pocket_by_category, vg_rank) for i in c.get_many([r["url"] for r in item_list], "items").values()),
                     key=lambda i: i["id"]):
        by_slug.setdefault(it["slug"], it)
    items = sorted(by_slug.values(), key=lambda i: i["name"])

    # Drop sprite URLs whose file isn't in PokeAPI/sprites (see sprites.py).
    sprites = SpriteIndex(offline=args.offline)
    for p in pokemon_records:
        sprites.prune_pokemon(p)
    for it in items:
        it["sprite"] = sprites.check(it.get("sprite"))
    print(f"Sprites: dropped {sprites.dropped} missing files", flush=True)

    # Write -----------------------------------------------------------------
    pokemon_dir = out / "pokemon"
    if pokemon_dir.exists():
        for old in pokemon_dir.glob("*.json"):
            old.unlink()
    for p in pokemon_records:
        write(pokemon_dir / f"{p['slug']}.json", p)
    write(out / "species.json", sorted(species, key=lambda s: s["id"]))
    write(out / "types.json", types)
    write(out / "version-groups.json", version_groups)
    write(out / "pokedexes.json", pokedexes)
    write(out / "evolution-chains.json", sorted(chains, key=lambda ch: ch["id"]))
    write(out / "moves.json", moves)
    write(out / "abilities.json", abilities)
    write(out / "items.json", items)
    meta = {
        "source": "PokeAPI (https://pokeapi.co)",
        "builtAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "limited": bool(args.limit),
        "counts": {"species": len(species), "pokemon": len(pokemon_records), "moves": len(moves),
                   "abilities": len(abilities), "items": len(items), "evolutionChains": len(chains),
                   "versionGroups": len(version_groups), "pokedexes": len(pokedexes)},
    }
    write(out / "meta.json", meta)
    print(f"Done in {time.time() - started:.0f}s, {c.fetched} new requests. {meta['counts']}")


if __name__ == "__main__":
    main()
