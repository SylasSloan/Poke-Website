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
  Tera Raid battles.
- Wandering Pokémon in Scarlet / Violet and the DLCs: the range the game lets
  that Pokémon spawn at. In Paldea, PokemonDB's range for it in the same place
  if it has one; otherwise the widest range in Serebii's spawn tables for that
  region (the map's grid squares, /pokearth/<region>/spawntable/<n>.txt). The
  game picks a level from the area's own band inside that range.
- Tera Raid battles everywhere: the level comes with the star rating.
- Legends: Arceus rows the landmark page doesn't list (it lists only Pokémon
  tagged as caught there): the same Pokémon at that landmark under another
  method, else its range on its field's map (the field's spawn tables, only
  those naming a Pokémon still blank are fetched). Legendaries: the pages'
  Interactable Pokémon and Event Spawn sections.
- Scarlet / Violet fixed spawns no place page lists: that Pokémon's own map
  spawns (symbol tables, 6000+), across the region.
- BDSP honey trees: Serebii's honey tree page.
- Legends: Z-A rows the first pass missed: Serebii's page for the place,
  whichever part of it lists the Pokémon.
- Generations 1-7: PokemonDB's place pages for any Pokémon PokeAPI has no
  location for in that version (X / Y's fossils, Gen 2's Bug-Catching
  Contest Pokémon, in-game trades and gifts), put on the area name PokeAPI
  uses for that place so the maps show them.

It also renames a few places that the two sites spell differently, so a place
appears once (AREA_RENAMES). Uses pipeline.extra_locations' polite, cached
fetch: one request at a time, DELAY seconds apart, generic user agent.
"""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

from .extra_locations import (OUT, SEREBII, Forms, compact, dump, fetch, levels, load_species, parse_serebii_za_place,
                              serebii_za_pages, text)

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
             "shaking tree": "Shaking Trees", "mass outbreak": "Mass Outbreak",
             "interactable": "Interact", "event spawn": "Interact"}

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
    """(place, species, method) -> regular (non-Alpha) level range. Also, for rows the
    landmark's page doesn't list under that method: (place, species, "*") for any method
    there, and (field, species, "*") for anywhere in the same field (each landmark page
    names its field)."""
    found: dict[tuple[str, str, str], list[int]] = {}
    field_of: dict[str, str] = {}
    for region, seed in PLACE_REGIONS["legends-arceus"]:
        for path in place_pages(region, seed, offline):
            got = page_of(path, offline)
            if not got:
                continue
            place, page = got
            loc = re.search(r"Location</td>\s*<td[^>]*>:</td>\s*<td[^>]*>(.*?)</td>", page) or \
                re.search(r"Location.{0,200}?:.{0,200}?(Obsidian Fieldlands|Crimson Mirelands|Cobalt Coastlands|Coronet Highlands|Alabaster Icelands)", page)
            field = text(loc.group(1)) if loc else place
            field_of[key(place)] = field
            section = ""
            # Spawn tables sit under a heading row, one per time / weather ("black"); the
            # interactable Pokémon share their heading's table, after a "legends" row.
            for m in re.finditer(r'<td colspan="\d+" class="interact">(.*?)</td>|'
                                 r'<table class="extradextable"[^>]*><tr><td colspan="\d+" class="black">.*?</td></tr>(.*?)</table>|'
                                 r'<td colspan="\d+" class="legends">.*?</td></tr>(.*?)</table>', page):
                if m.group(1) is not None:
                    section = text(m.group(1))
                    continue
                method = next((v for k, v in LA_METHOD.items() if section.lower().startswith(k)), None)
                if not method:
                    continue
                # A field's page lists its distortions: our area "Space-Time Distortion <field>".
                where = f"Space-Time Distortion {place}" if section.lower().startswith("space-time") else place
                body = m.group(2) or m.group(3)
                names = re.findall(r'class="name">(.*?)</td>', body)
                slugs = re.findall(r'href="/pokedex-swsh/([a-z0-9-]+)"><img', body)
                lvs = [text(x) for x in re.findall(r'class="level">(.*?)</td>', body)]
                for slug, name, lv in zip(slugs, names, lvs):
                    if "Alpha" in name:
                        continue
                    nums = [int(n) for n in re.findall(r"\d+", lv)]
                    found.setdefault((key(where), slug, method), []).extend(nums)
                    if not section.lower().startswith("space-time"):  # distortions have their own levels
                        found.setdefault((key(where), slug, "*"), []).extend(nums)
                        found.setdefault((key(field), slug, "*"), []).extend(nums)
    out = {k: span(v) for k, v in found.items() if v}
    out.update({("field-of", p, ""): f for p, f in field_of.items()})  # type: ignore[misc]
    return out


HISUI_FIELDS = ("Obsidian Fieldlands", "Crimson Mirelands", "Cobalt Coastlands", "Coronet Highlands", "Alabaster Icelands")


def la_field(area: str, la: dict) -> str | None:
    """The field a Legends: Arceus area is in (a distortion row names its field)."""
    if area == "Space-Time Distortion Mount Coronet":
        return "Coronet Highlands"
    for f in HISUI_FIELDS:
        if area.endswith(f):
            return f
    return la.get(("field-of", key(area), ""))


def la_tables(wanted: set[tuple[str, int]], offline: bool) -> dict[tuple[str, str, bool], tuple[int, int]]:
    """(field, Serebii slug, distortion?) -> regular level range across the field map's spawn
    tables, for the (field, national number) pairs wanted: only their tables are fetched.
    Alphas are left out, as on the landmark pages."""
    out: dict[tuple[str, str, bool], list[int]] = {}
    for field in sorted({f for f, _ in wanted}):
        path = "/pokearth/hisui/" + compact(field)
        page = fetch(SEREBII + path + ".shtml", "serebii" + path, offline) or ""
        filt = {int(n): [int(i) for i in re.findall(r"\d+", ids)] for n, ids in re.findall(r"(\d+): \{ tableIDs: \[([^\]]*)\]", page)}
        ids = sorted({i for f, n in wanted if f == field for i in filt.get(n, [])})
        for i in ids:
            html = fetch(f"{SEREBII}/pokearth/hisui/spawntable/{i}.txt", f"serebii_pokearth_hisui_spawntable_{i}", offline)
            if not html:
                continue
            html = html.replace("\n", "").replace("\r", "")
            section = ""
            for m in re.finditer(r'class="interact">(.*?)</td>|<table class="extradextable"[^>]*><tr><td colspan="\d+" class="black">.*?</td></tr>(.*?)</table>', html):
                if m.group(1) is not None:
                    section = text(m.group(1)).lower()
                    continue
                body = m.group(2)
                slugs = re.findall(r'href="/pokedex-swsh/([a-z0-9-]+)"><img', body)
                names = re.findall(r'class="name">(.*?)</td>', body)
                lvs = [text(x) for x in re.findall(r'class="level">(.*?)</td>', body)]
                if not (len(slugs) == len(names) == len(lvs)):
                    continue
                for slug, name, lv in zip(slugs, names, lvs):
                    if "Alpha" in name:
                        continue
                    nums = [int(n) for n in re.findall(r"\d+", lv)]
                    out.setdefault((field, slug, section.startswith("space-time")), []).extend(nums)
    return {k: span(v) for k, v in out.items() if v}


def la_field_levels(data: dict, la: dict, species: set[str], dex: dict[str, int], offline: bool) -> int:
    """Legends: Arceus rows still blank after the landmark pages: the Pokémon's range on its
    field's map (Serebii's landmark pages list only Pokémon tagged as caught there)."""
    blank = [(form, r) for form, by in data.items() for r in by.get("legends-arceus", [])
             if r.get("minLevel") is None and r["method"] not in ("Interact", "Gift", "NPC Trade")]
    wanted = {(f, dex[sp]) for form, r in blank
              if (f := la_field(r["area"], la)) and (sp := species_of(form, species) or form) in dex}
    tables = la_tables(wanted, offline)
    filled = 0
    for form, r in blank:
        field, sp = la_field(r["area"], la), species_of(form, species) or form
        got = tables.get((field, sp, r["area"].startswith("Space-Time")))
        if got:
            r["minLevel"], r["maxLevel"] = got
            filled += 1
    return filled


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


def honey_levels(offline: bool) -> dict[str, tuple[int, int]]:
    """BDSP honey trees: species -> level range, from Serebii's honey tree page."""
    html = (fetch(f"{SEREBII}/brilliantdiamondshiningpearl/honeytrees.shtml", "serebii_bdsp_honeytrees", offline) or "")
    html = html.replace("\n", "").replace("\r", "")
    out: dict[str, list[int]] = {}
    for body in re.findall(r"<table[^>]*>(.*?)</table>", html[html.find("List of Honey Tree"):]):
        slugs = re.findall(r'href="/pokedex-swsh/([a-z0-9-]+)"><img', body)
        lvs = re.findall(r'class="level">\s*(\d+)\s*-\s*(\d+)\s*<', body)
        if slugs and len(slugs) == len(lvs):
            for slug, (lo, hi) in zip(slugs, lvs):
                out.setdefault(slug, []).extend((int(lo), int(hi)))
    return {k: span(v) for k, v in out.items()}


def raid_range(conditions: list[str]) -> tuple[int, int] | None:
    for c in conditions:
        m = re.match(r"Raid: (\d)(?:–(\d))?★$", c)
        if m:
            lo, hi = int(m.group(1)), int(m.group(2) or m.group(1))
            return RAID_LEVEL[lo], RAID_LEVEL[hi]
    return None


# PokemonDB: Pokémon PokeAPI has nowhere in an older game ---------------------------

# PokemonDB game codes for the games PokeAPI's locations cover (Generations 1-7).
PDB_OLD = {"R1": "red", "B1": "blue", "Y1": "yellow", "G2": "gold", "S2": "silver", "C2": "crystal",
           "R3": "ruby", "S3": "sapphire", "E3": "emerald", "FR3": "firered", "LG3": "leafgreen",
           "D4": "diamond", "P4": "pearl", "Pt4": "platinum", "HG4": "heartgold", "SS4": "soulsilver",
           "B5": "black", "W5": "white", "B25": "black-2", "W25": "white-2", "X6": "x", "Y6": "y",
           "S7": "sun", "M7": "moon", "US7": "ultra-sun", "UM7": "ultra-moon",
           "LGP7": "lets-go-pikachu", "LGE7": "lets-go-eevee"}
PDB_OLD_REGIONS = ("kanto", "johto", "hoenn", "sinnoh", "unova", "kalos", "alola")
PDB_OLD_METHODS = {"Walking": "Walk", "Surfing": "Surf", "Interact": "Static", "Trade": "NPC Trade",
                   "PokeRadar": "Poké Radar", "Walking - Overworld": "Overworld", "Surfing - Overworld": "Overworld Water"}


def pdb_old_rows(offline: bool, forms) -> list[dict]:
    """Every Generation 1-7 row on PokemonDB's place pages (except ORAS, which
    pipeline.extra_locations already reads): species, form, version, place,
    sub-area, method, levels, rate, conditions."""
    idx = fetch("https://pokemondb.net/location", "pokemondb/location-index", offline) or ""
    out: list[dict] = []
    for region in PDB_OLD_REGIONS:
        for slug in sorted(set(re.findall(rf'href="/location/({region}-[^"]+)"', idx))):
            html = fetch(f"https://pokemondb.net/location/{slug}", f"pokemondb/location/{slug}", offline)
            if not html:
                continue
            page = re.sub(r"\s+", " ", html)
            h1 = re.search(r"<h1>(.*?)</h1>", page)
            place = re.sub(r", \w+$", "", text(h1.group(1)).replace("(location)", "").strip()) if h1 else slug
            gen = sub = method = ""
            for m in re.finditer(r"<h2[^>]*>(.*?)</h2>|<h3[^>]*>(.*?)</h3>|<tr>(.*?)</tr>", page):
                if m.group(1) is not None:
                    g = re.match(r"Generation (\d+)(?: - (.*))?$", text(m.group(1)))
                    gen, sub = (g.group(1), g.group(2) or "") if g else ("", "")
                    continue
                if m.group(2) is not None:
                    method = text(m.group(2))
                    continue
                row = m.group(3)
                if "cell-name" not in row or gen not in ("1", "2", "3", "4", "5", "6", "7"):
                    continue
                link = re.search(r'href="/pokedex/([a-z0-9-]+)"', row)
                species = forms.species(link.group(1)) if link else None
                versions = [PDB_OLD[c] for c in re.findall(r"cell-loc-game-([A-Za-z0-9]+)", row) if c in PDB_OLD]
                if not species or not versions:
                    continue
                icon = re.search(r"icon/(?:avif/)?([a-z0-9-]+)\.(?:avif|png)", row)
                label = re.search(r'<small class="text-muted">(.*?)</small>', row)
                nums = [text(c) for c in re.findall(r'<td class="cell-num">(.*?)</td>', row)]
                chance = next((int(n[:-1]) for n in nums if re.fullmatch(r"\d+%", n)), None)
                lv = next((n for n in reversed(nums) if re.fullmatch(r"\d+(?:-\d+)?", n)), "")
                lo, hi = levels(lv)
                rarity = (re.search(r'class="icon-loc"[^>]*title="(Common|Uncommon|Rare|Very rare|Limited)"', row) or [None, None])[1]
                times = [t for t in re.findall(r'<img class="icon-loc"[^>]*title="([^"]+)"', row) if t in ("Morning", "Day", "Night")]
                blank = re.findall(r'icon-loc-blank" title="Not in the ([^"]+)"', row)
                detail = text(re.findall(r"<td[^>]*>(.*?)</td>", row)[-1])
                for v in versions:
                    out.append({
                        "species": species, "form": forms.match(species, text(label.group(1)) if label else "", icon.group(1) if icon else "", v),
                        "version": v, "place": place, "sub": sub, "method": PDB_OLD_METHODS.get(method, method),
                        "minLevel": lo, "maxLevel": hi, "chance": chance, "rarity": rarity.title() if rarity and chance is None else None,
                        "conditions": [f"Time {t}" for t in times] if times and blank else [],
                        "detail": detail, "region": region,
                    })
    return out


# Forms you can't catch as such: they exist in battle or by fusion (PokemonDB's
# icon can show them); the row is for the normal form.
NOT_CAUGHT = {"kyurem-black", "kyurem-white", "necrozma-dusk", "necrozma-dawn", "calyrex-ice", "calyrex-shadow"}


# One-off ways to get a Pokémon: PokemonDB's row is added when that place lacks it,
# even if PokeAPI has the Pokémon elsewhere in the version (X / Y's weekday trades
# in six towns, Ambrette's fossil revivals).
ONE_OFF = ("Gift", "NPC Trade", "Static")
# PokeAPI's names for one-off encounters: one of these at the place already covers
# PokemonDB's row (Route 34's Gift Egg, the Poké Flute Snorlax, Kecleon by Devon Scope).
ONE_OFF_LIKE = {"Gift", "Gift Egg", "NPC Trade", "Static", "Pokeflute", "Devon Scope", "Squirt Bottle",
                "Wailmer Pail", "Shadow Gift", "Snag", "Pokemon Ranger"}


# PokemonDB's name -> PokeAPI's, where they differ ((version or None, place) -> place).
PLACE_ALIASES = {
    (None, "Tin Tower"): "Bell Tower", (None, "Liberty Island"): "Liberty Garden",
    (None, "Nature Preserve"): "Nature Sanctuary", (None, "Team Flare HQ"): "Team Flare Secret HQ",
    (None, "Silph Co."): "Saffron City Silph Co.", (None, "Underground Path 5-6"): "Underground Path",
    (None, "Route 226"): "Sea Route 226", ("emerald", "Battle Tower"): "Battle Frontier",
    ("ruby", "Team Magma/Aqua Hideout"): "Team Magma Hideout", ("sapphire", "Team Magma/Aqua Hideout"): "Team Aqua Hideout",
    ("emerald", "Team Magma/Aqua Hideout"): "Team Aqua Hideout",
}


def gap_rows(facts: list[dict], have: dict[str, set[str]], areas: dict[str, set[str]],
             default: dict[str, str] | None = None, battle_only: set[str] | None = None,
             have_at: set[tuple[str, str, str, str]] | None = None) -> tuple[list[tuple[str, str, dict]], list[str]]:
    """Rows for (form, version) pairs PokeAPI has nothing for, and one-off rows
    (ONE_OFF) at places PokeAPI doesn't list them, put on an area name the version
    already uses (so the maps place them). ``have_at``: (form, version, area,
    method) PokeAPI already has. Returns the rows and the places that matched no area."""
    out, unplaced = [], []
    for f in facts:
        if f["form"] in NOT_CAUGHT or f["form"] in (battle_only or set()):
            f = {**f, "form": (default or {}).get(f["species"], f["species"])}
        one_off = f["method"] in ONE_OFF and have_at is not None
        if f["version"] in have.get(f["form"], set()) and not one_off:
            continue
        names = areas.get(f["version"], set())
        place = re.sub(r"\s*\(.*\)$", "", f["place"])  # "Route 12 (Fourrage Road)"
        place = PLACE_ALIASES.get((f["version"], place)) or PLACE_ALIASES.get((None, place)) or place
        f = {**f, "place": place}
        want = [compact(f"{f['region']} {f['place']} {f['sub']}"), compact(f"{f['place']} {f['sub']}"),
                compact(f"{f['region']} {f['place']}"), compact(f["place"])]
        area = None
        for w in want:
            hits = sorted(a for a in names if compact(a) == w or compact(a) == w + "area" or compact(a).startswith(w))
            if hits:
                area = hits[0]
                break
        if not area:
            # A place PokeAPI has no area for in this version (White Forest, X / Y's
            # Camphrier Town): PokemonDB's name is the area; the maps list it on that spot.
            area = f["place"]
            unplaced.append(f"{f['version']}: {f['place']}")
        # PokeAPI has a one-off for it at this place already, maybe on a floor ("Whirl Islands B2F").
        if f["version"] in have.get(f["form"], set()) and any(
                fm == f["form"] and fv == f["version"] and m in ONE_OFF_LIKE and
                # A static encounter happens once a game: anywhere in it counts (Emerald's
                # Regice is "Island Cave" to PokeAPI, "Route 105" to PokemonDB).
                (f["method"] == "Static" or any(compact(a).startswith(w) for w in want))
                for fm, fv, a, m in (have_at or set())):
            continue
        row = {"area": area, "method": f["method"], "minLevel": f["minLevel"], "maxLevel": f["maxLevel"],
               "chance": f["chance"], "conditions": [*f["conditions"], *([f["detail"]] if f["detail"] else [])],
               "source": "pokemondb"}
        if f["rarity"]:
            row["rarity"] = f["rarity"]
        out.append((f["form"], f["version"], row))
    return out, sorted(set(unplaced))


# Putting it together -------------------------------------------------------------------

SV_VERSIONS = ("scarlet", "violet", "the-teal-mask-scarlet", "the-teal-mask-violet",
               "the-indigo-disk-scarlet", "the-indigo-disk-violet")


def species_of(form: str, species: set[str]) -> str:
    """The species slug of a form slug ("growlithe-hisui" -> "growlithe")."""
    while form and form not in species:
        form = form.rsplit("-", 1)[0] if "-" in form else ""
    return form


def fill(data: dict, la: dict, sv: dict, species: set[str], honey: dict | None = None) -> dict[str, int]:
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
                elif r["method"] == "Honey Tree" and honey:
                    got, kind = honey.get(sp), "bdsp honey trees"
                    counts.setdefault(kind, 0)
                elif v == "legends-arceus":
                    place = key(r["area"])
                    field = la.get(("field-of", place, ""))
                    got = la.get((place, sp, r["method"])) or la.get((place, sp, "*")) or \
                        (la.get((key(field), sp, "*")) if field else None)
                    kind = "legends-arceus"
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


TERARIUM_AREAS = {"Coastal Biome", "Polar Biome", "Canyon Biome", "Savanna Biome", "Torchlit Labyrinth",
                  "Chargestone Cavern", "Central Plaza", "Blueberry Academy"}
def spawn_table_ids(offline: bool) -> dict[str, list[int]]:
    """Per region, every grid spawn table: those on the map, and those the Pokémon filters name.
    No one page shows them all, so this reads each of the region's place pages."""
    out: dict[str, list[int]] = {}
    for region, seed in PLACE_REGIONS["sv"]:
        ids: set[int] = set()
        for path in place_pages(region, seed, offline):
            got = page_of(path, offline)
            if not got:
                continue
            html = got[1]
            ids |= {int(n) for icon, n in re.findall(r"icon: (\w+), tableID: (\d+)", html) if icon == "pokeballIcon"}
            for listed in re.findall(r"tableIDs: \[([^\]]*)\]", html):
                ids |= {int(n) for n in re.findall(r"\d+", listed)}
        out[region] = sorted(i for i in ids if i < 6000)  # 6000+ are fixed spawns, read elsewhere
    return out


def spawn_tables(offline: bool) -> dict[str, dict[tuple[str, str], tuple[int, int]]]:
    """Per region, (Serebii slug, form code) -> the widest level range across its grid spawn tables."""
    out: dict[str, dict[tuple[str, str], tuple[int, int]]] = {}
    for region, ids in spawn_table_ids(offline).items():
        got: dict[tuple[str, str], tuple[int, int]] = {}
        for i in ids:
            html = fetch(f"{SEREBII}/pokearth/{region}/spawntable/{i}.txt", f"serebii_pokearth_{region}_spawntable_{i}", offline)
            if not html:
                continue
            html = html.replace("\n", "").replace("\r", "")
            mons = re.findall(r'href="/pokedex-sv/([^"]+)"><img src="[^"]*/small/\d+(-[a-z0-9]+)?\.png"', html)
            lvls = re.findall(r"<b>Level</b><br />\s*(\d+)\s*-\s*(\d+)", html)
            if len(mons) != len(lvls):
                continue  # a table this parser doesn't understand: skip rather than misalign
            for (slug, code), (lo, hi) in zip(mons, lvls):
                k = (compact(slug), code.lstrip("-"))
                old = got.get(k)
                got[k] = (min(int(lo), old[0]), max(int(hi), old[1])) if old else (int(lo), int(hi))
        out[region] = got
    return out


def fixed_levels(data: dict, species: set[str], dex: dict[str, int], offline: bool) -> int:
    """Fixed spawns still blank after the place pages: the Pokémon's own map spawns
    (Serebii's symbol tables, 6000+), whole region. One spot each, mostly; with more,
    the range across them."""
    blank = [(form, v, r) for form, by in data.items() for v, rows in by.items() if v in SV_VERSIONS
             for r in rows if r["method"] == "Fixed" and r.get("minLevel") is None]
    if not blank:
        return 0
    filt: dict[str, dict[int, set[int]]] = {}
    for region, seed in PLACE_REGIONS["sv"]:
        f = filt.setdefault(region, {})
        for path in place_pages(region, seed, offline):
            got = page_of(path, offline)
            for n, ids in re.findall(r"(\d+): \{ tableIDs: \[([^\]]*)\]", got[1] if got else ""):
                f.setdefault(int(n) // 10, set()).update(int(i) for i in re.findall(r"\d+", ids) if int(i) >= 6000)
    cache: dict[tuple[str, int], list[tuple[str, int, int]]] = {}

    def table(region: str, i: int) -> list[tuple[str, int, int]]:
        if (region, i) not in cache:
            html = (fetch(f"{SEREBII}/pokearth/{region}/spawntable/{i}.txt", f"serebii_pokearth_{region}_spawntable_{i}", offline) or "").replace("\n", "")
            slugs = re.findall(r'href="/pokedex-sv/([^"]+)"><img', html)
            lvs = re.findall(r"<b>Level</b><br\s*/>\s*Lv\.\s*(\d+)(?:\s*-\s*(\d+))?", html)
            cache[region, i] = [(compact(s), int(a), int(b or a)) for s, (a, b) in zip(slugs, lvs)] if len(slugs) == len(lvs) else []
        return cache[region, i]

    filled = 0
    for form, v, r in blank:
        sp = species_of(form, species) or form
        region = sv_region(v, r["area"])
        hits = [(lo, hi) for i in sorted(filt.get(region, {}).get(dex.get(sp, -1), ()))
                for slug, lo, hi in table(region, i) if slug == compact(sp)]
        if hits:
            r["minLevel"], r["maxLevel"] = min(a for a, _ in hits), max(b for _, b in hits)
            filled += 1
    return filled


def za_levels(data: dict, forms: Forms, offline: bool) -> int:
    """Legends: Z-A rows still blank: the Pokémon's levels on Serebii's page for that place,
    whichever of the page's parts (a floor, its map) lists it. Alphas left out."""
    blank = [(form, r) for form, by in data.items() for v in ("legends-za", "mega-dimension")
             for r in by.get(v, []) if r.get("minLevel") is None]
    if not blank:
        return 0
    found: dict[tuple[str, str], list[int]] = {}
    for path in serebii_za_pages(offline):
        html = fetch(SEREBII + path, "serebii" + path.removesuffix(".shtml"), offline)
        if not html:
            continue
        h1 = re.search(r"<h1>(.*?)</h1>", html)
        place = key(text(h1.group(1))) if h1 else ""
        for row in parse_serebii_za_place(html, path, forms):
            if row["minLevel"] is None or "Alpha" in row["conditions"]:
                continue
            for where in {place, key(row["place"])}:
                found.setdefault((where, row["form"]), []).extend((row["minLevel"], row["maxLevel"]))
    filled = 0
    for form, r in blank:
        got = found.get((key(r["area"]), form))
        if got:
            r["minLevel"], r["maxLevel"] = span(got)
            filled += 1
    return filled


def sv_region(version: str, area: str) -> str:
    if area in TERARIUM_AREAS:
        return "terarium"
    if version.startswith("the-teal-mask") or (version.startswith("the-indigo-disk") and area != "Area Zero"):
        return "kitakami"
    return "paldea"


def wild_levels(data: dict, tables: dict, species: set[str]) -> int:
    """Fill blank wandering rows in Scarlet / Violet and the DLCs (see the module notes)."""
    pdb: dict[tuple[str, str], tuple[int, int]] = {}
    for form, versions in data.items():
        for v, rows in versions.items():
            for r in rows:
                if v in ("scarlet", "violet") and r["method"] == "Overworld" and r.get("minLevel") is not None:
                    k, old = (form, r["area"]), pdb.get((form, r["area"]))
                    pdb[k] = (min(r["minLevel"], old[0]), max(r["maxLevel"], old[1])) if old else (r["minLevel"], r["maxLevel"])
    filled = 0
    for form, versions in data.items():
        sp = species_of(form, species) or form
        for v, rows in versions.items():
            if v not in SV_VERSIONS:
                continue
            for r in rows:
                # Serebii's rows come without levels, so a level on one is this step's own: redo it.
                if r["method"] != "Overworld" or (r.get("minLevel") is not None and r.get("source") != "serebii"):
                    continue
                region = sv_region(v, r["area"])
                got = pdb.get((form, r["area"])) if region == "paldea" else None
                if not got:
                    t = tables.get(region, {})
                    hits = [rng for (slug, code), rng in t.items() if slug == compact(sp)]
                    want = "p" if "-paldea" in form else ""
                    exact = [rng for (slug, code), rng in t.items() if slug == compact(sp) and code == want]
                    pick = exact or hits
                    if pick:
                        got = (min(a for a, _ in pick), max(b for _, b in pick))
                if got:
                    r["minLevel"], r["maxLevel"] = got
                    filled += 1
    return filled


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--offline", action="store_true", help="the cache only; fetch nothing")
    args = ap.parse_args()
    root = Path(__file__).resolve().parent.parent
    species = {s["slug"] for s in json.loads((root / "data" / "species.json").read_text(encoding="utf-8"))}
    data = json.loads(OUT.read_text(encoding="utf-8"))
    la = la_levels(args.offline)
    counts = fill(data, la, sv_levels(args.offline), species, honey_levels(args.offline))
    counts["sv wandering"] = wild_levels(data, spawn_tables(args.offline), species)
    dex = {s["slug"]: s["id"] for s in json.loads((root / "data" / "species.json").read_text(encoding="utf-8"))}
    counts["legends-arceus field maps"] = la_field_levels(data, la, species, dex, args.offline)
    counts["sv fixed (map)"] = fixed_levels(data, species, dex, args.offline)
    counts["legends-za"] = za_levels(data, Forms(load_species()), args.offline)

    # Older games: PokemonDB rows for Pokémon PokeAPI has nowhere in that version.
    species_list = load_species()
    forms = Forms(species_list)
    have: dict[str, set[str]] = {}
    have_at: set[tuple[str, str, str, str]] = set()
    areas: dict[str, set[str]] = {}
    battle_only: set[str] = set()
    for path in (root / "data" / "pokemon").glob("*.json"):
        p = json.loads(path.read_text(encoding="utf-8"))
        if p.get("isBattleOnly"):
            battle_only.add(p["slug"])
        for v, rows in p["encounters"].items():
            if any(not r.get("source") for r in rows):
                have.setdefault(p["slug"], set()).add(v)
            have_at.update((p["slug"], v, r["area"], r["method"]) for r in rows if not r.get("source"))
            areas.setdefault(v, set()).update(r["area"] for r in rows if not r.get("source"))
    default = {s["slug"]: s["varieties"][0]["pokemon"] for s in species_list}
    rows, unplaced = gap_rows(pdb_old_rows(args.offline, forms), have, areas, default, battle_only, have_at)
    added = 0
    for form, version, row in rows:
        table = data.setdefault(form, {}).setdefault(version, [])
        if row not in table:
            table.append(row)
            added += 1
    counts["older-game gaps"] = added
    data = {f: {v: data[f][v] for v in sorted(data[f])} for f in sorted(data)}
    OUT.write_text(dump(data), encoding="utf-8", newline="\n")
    print("filled:", counts)
    if unplaced:
        print("PokemonDB places PokeAPI has no area for (kept under PokemonDB's name):", ", ".join(unplaced))


if __name__ == "__main__":
    main()
