"""Fill gaps in pipeline/extra-encounters.json from Serebii's place pages. Run by hand,
after ``python -m pipeline.extra_locations``:

    python -m pipeline.extra_fill             # fetch what isn't cached, then fill
    python -m pipeline.extra_fill --offline   # the cache only

PokemonDB's Legends: Arceus pages have no levels, and Serebii's Pokédex pages
(the source for The Teal Mask, The Indigo Disk and the Paldea places PokemonDB
lacks) list places without levels. Serebii's place pages (Pokéarth) do have
them, so this step reads those and fills ``minLevel`` / ``maxLevel`` where they
are missing. It never changes a level that is already there.

- Legends: Arceus: each landmark's spawn tables (standard spawns, shaking
  trees, mass outbreaks), regular spawns only: Alpha Pokémon are 15 levels
  higher and rare, and are left out of the range.
- Scarlet / Violet and the DLCs: the levels of each place's fixed spawns and
  Tera Raid battles. Wandering Pokémon have no fixed level on these pages
  (they scale with the area), so those stay blank.
- Tera Raid battles everywhere: the level comes with the star rating.

It also renames a few places that the two sites spell differently, so a place
appears once (AREA_RENAMES). Uses pipeline.extra_locations' polite, cached
fetch: one request at a time, DELAY seconds apart, generic user agent.
"""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

from .extra_locations import OUT, SEREBII, compact, dump, fetch, text  # noqa: F401

# One spelling per place: Serebii's typos and the names that differ between sites.
AREA_RENAMES = {
    "The Pokémon League": "Pokémon League",
    "Academie Etoilie": "Académie Étoile",
    "Academié Etoile": "Académie Étoile",
    "Bonechill Wastelands": "Bonechill Wastes",
    "Moonbreak Arena": "Moonview Arena",
    "Seabreak Hollow": "Seaside Hollow",
    "Nature’s Pantry": "Nature's Pantry",
}

# Brilliant Diamond / Shining Pearl rows Serebii lists by place only ("Wild"):
# how they're really found. species -> (method, conditions); None: every place.
BDSP_METHODS = {
    "heracross": ("Honey Tree", []), "burmy": ("Honey Tree", []),
    "spiritomb": ("Static", ["Hallowed Tower (Odd Keystone)"]),
    "feebas": ("Fishing", ["Certain water tiles"]),
    "drifloon": ("Static", ["Fridays"]),
    "bonsly": ("Walk", ["Trophy Garden daily Pokémon"]),
    "carnivine": ("Walk", []), "drapion": ("Walk", []), "toxicroak": ("Walk", []),
}

# Scarlet / Violet Tera Raid levels by star rating (the same in both DLCs).
RAID_LEVEL = {1: 12, 2: 20, 3: 35, 4: 45, 5: 75, 6: 90}

LA_METHOD = {"standard spawn": "Walk", "swimming": "Walk", "flying": "Walk", "space-time distortion": "Walk",
             "shaking tree": "Shaking Trees", "mass outbreak": "Mass Outbreak"}

PLACE_REGIONS = {
    "legends-arceus": [("hisui", "/pokearth/hisui/")],
    "sv": [("paldea", "/pokearth/paldea/"), ("kitakami", "/pokearth/kitakami/mossfellconfluence.shtml"),
           ("terarium", "/pokearth/terarium/index.shtml")],
}


def place_pages(region: str, seed: str, offline: bool) -> list[str]:
    key = "serebii" + seed.rstrip("/").removesuffix(".shtml") + ("-index" if seed.endswith("/") else "")
    html = fetch(SEREBII + seed, key, offline) or ""
    return sorted({p for p in re.findall(rf'(?:href|value)="(/pokearth/{region}/[^"]+\.shtml)"', html)
                   if not p.endswith("/index.shtml")})


def page_of(path: str, offline: bool) -> tuple[str, str] | None:
    html = fetch(SEREBII + path, "serebii" + path.removesuffix(".shtml"), offline)
    if not html:
        return None
    h1 = re.search(r"<h1>(.*?)</h1>", html)
    return (text(h1.group(1)) if h1 else "", re.sub(r"\s+", " ", html))


def key(place: str) -> str:
    """A place name for matching across sites ("The Heartwood" is Serebii's "Heartwood")."""
    return compact(re.sub(r"^The ", "", place))


def span(levels: list[int]) -> tuple[int, int] | None:
    return (min(levels), max(levels)) if levels else None


# Legends: Arceus ---------------------------------------------------------------------

def la_levels(offline: bool) -> dict[tuple[str, str, str], tuple[int, int]]:
    """(place, species, method) -> regular (non-Alpha) level range."""
    found: dict[tuple[str, str, str], list[int]] = {}
    for region, seed in PLACE_REGIONS["legends-arceus"]:
        for path in place_pages(region, seed, offline):
            got = page_of(path, offline)
            if not got:
                continue
            place, page = got
            section = ""
            for m in re.finditer(r'<td colspan="\d+" class="interact">(.*?)</td>|'
                                 r'<table class="extradextable"[^>]*><tr><td colspan="\d+" class="black">.*?</td></tr>(.*?)</table>', page):
                if m.group(1) is not None:
                    section = text(m.group(1))
                    continue
                method = next((v for k, v in LA_METHOD.items() if section.lower().startswith(k)), None)
                if not method:
                    continue
                # A field's page lists its distortions: our area "Space-Time Distortion <field>".
                where = f"Space-Time Distortion {place}" if section.lower().startswith("space-time") else place
                body = m.group(2)
                names = re.findall(r'class="name">(.*?)</td>', body)
                slugs = re.findall(r'href="/pokedex-swsh/([a-z0-9-]+)"', body)
                lvs = [text(x) for x in re.findall(r'class="level">(.*?)</td>', body)]
                for slug, name, lv in zip(slugs, names, lvs):
                    if "Alpha" in name:
                        continue
                    nums = [int(n) for n in re.findall(r"\d+", lv)]
                    found.setdefault((key(where), slug, method), []).extend(nums)
    return {k: span(v) for k, v in found.items() if v}


# Scarlet / Violet and the DLCs ------------------------------------------------------------

def sv_levels(offline: bool) -> dict[tuple[str, str, str], tuple[int, int, tuple[int, int] | None]]:
    """(place, species, method) -> level range of fixed spawns and wild Tera
    battles on Serebii's place pages, and the post-game range when the page
    gives a second level (Kitakami and the Terarium: "Lv. 14", "Lv. 58", the
    second matching the trainers' "Postgame" rematch levels)."""
    found: dict[tuple[str, str, str], list[list[int]]] = {}
    for region, seed in PLACE_REGIONS["sv"]:
        for path in place_pages(region, seed, offline):
            got = page_of(path, offline)
            if not got:
                continue
            place, page = got
            for head, method in (("Fixed Spawns", "Fixed"), ("Wild Tera Type Battles", "Fixed")):
                for m in re.finditer(rf'class="interact" colspan="\d+">{head}</td>(.*?)</table>', page):
                    body = m.group(1)
                    # one sprite link per Pokémon (names may be links too)
                    slugs = re.findall(r'href="/pokedex-sv/([a-z0-9-]+)"><img', body)
                    cells = [text(c) for c in re.findall(r"<td[^>]*>(?:<b>)?Level(?:</b>)?(.*?)</td>", body)]
                    for slug, lv in zip(slugs, cells):
                        nums = [int(n) for n in re.findall(r"\d+", lv)]
                        if nums:
                            # Paldea: several spawns at different levels. Kitakami / Terarium: story, post-game.
                            cells = [nums] if region != "paldea" else [[n] for n in nums]
                            found.setdefault((key(place), slug, method), []).extend(cells)
    out = {}
    for k, cells in found.items():
        story = span([c[0] for c in cells])
        later = span([c[1] for c in cells if len(c) > 1])
        out[k] = (*story, later)
    return out


def raid_range(conditions: list[str]) -> tuple[int, int] | None:
    for c in conditions:
        m = re.match(r"Raid: (\d)(?:–(\d))?★$", c)
        if m:
            lo, hi = int(m.group(1)), int(m.group(2) or m.group(1))
            return RAID_LEVEL[lo], RAID_LEVEL[hi]
    return None


# Putting it together -------------------------------------------------------------------

SV_VERSIONS = ("scarlet", "violet", "the-teal-mask-scarlet", "the-teal-mask-violet",
               "the-indigo-disk-scarlet", "the-indigo-disk-violet")


def species_of(form: str, species: set[str]) -> str:
    """The species slug of a form slug ("growlithe-hisui" -> "growlithe")."""
    while form and form not in species:
        form = form.rsplit("-", 1)[0] if "-" in form else ""
    return form


def fill(data: dict, la: dict, sv: dict, species: set[str]) -> dict[str, int]:
    counts = {"renamed": 0, "raid": 0, "legends-arceus": 0, "sv": 0}
    for form, versions in data.items():
        sp = species_of(form, species) or form
        for v, rows in versions.items():
            for r in rows:
                if r["area"] in AREA_RENAMES:
                    r["area"] = AREA_RENAMES[r["area"]]
                    counts["renamed"] += 1
                if v in ("brilliant-diamond", "shining-pearl") and r["method"] == "Wild" and sp in BDSP_METHODS:
                    r["method"], extra = BDSP_METHODS[sp]
                    r["conditions"] = [*r["conditions"], *extra]
                    counts["bdsp"] = counts.get("bdsp", 0) + 1
                if r.get("minLevel") is not None:
                    continue
                got, kind = None, ""
                if r["method"] == "Tera Raid":
                    got, kind = raid_range(r["conditions"]), "raid"
                elif v == "legends-arceus":
                    got, kind = la.get((key(r["area"]), sp, r["method"])), "legends-arceus"
                elif v in SV_VERSIONS and r["method"] == "Fixed":
                    hit = sv.get((key(r["area"]), sp, "Fixed"))
                    if hit:
                        got, kind = hit[:2], "sv"
                        if hit[2]:
                            lo, hi = hit[2]
                            # Not "Post-game": that word moves a row to the post-game list.
                            r["conditions"] = [*r["conditions"], f"Lv. {lo}{'–' + str(hi) if hi != lo else ''} after the story"]
                if got:
                    r["minLevel"], r["maxLevel"] = got
                    counts[kind] += 1
    # A rename can make two rows the same: keep one.
    for versions in data.values():
        for v, rows in versions.items():
            seen, keep = set(), []
            for r in rows:
                k = json.dumps(r, sort_keys=True, ensure_ascii=False)
                if k not in seen:
                    seen.add(k)
                    keep.append(r)
            versions[v] = keep
    return counts


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--offline", action="store_true", help="the cache only; fetch nothing")
    args = ap.parse_args()
    root = Path(__file__).resolve().parent.parent
    species = {s["slug"] for s in json.loads((root / "data" / "species.json").read_text(encoding="utf-8"))}
    data = json.loads(OUT.read_text(encoding="utf-8"))
    counts = fill(data, la_levels(args.offline), sv_levels(args.offline), species)
    OUT.write_text(dump(data), encoding="utf-8", newline="\n")
    print("filled:", counts)


if __name__ == "__main__":
    main()
