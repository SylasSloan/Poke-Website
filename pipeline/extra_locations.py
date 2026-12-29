"""Locations PokeAPI lacks, from PokemonDB and Serebii (Phase 7.7). Run by hand:

    python -m pipeline.extra_locations             # fetch what isn't cached, then parse
    python -m pipeline.extra_locations --offline   # parse the cache only
    python -m pipeline.extra_locations --site pokemondb --only tagtree --fetch-only   # a trial
    python -m pipeline.extra_locations --game oras    # only Omega Ruby / Alpha Sapphire; other rows kept

PokeAPI has no encounters for Brilliant Diamond / Shining Pearl, Legends:
Arceus, Scarlet / Violet (+ The Teal Mask, The Indigo Disk) and Legends: Z-A
(+ Mega Dimension). The site owner allowed PokemonDB and Serebii to fill that
gap (2026-12-28). Pages fetched (about 1,100, ~45 minutes the first time):

- PokemonDB's place pages for Sinnoh, Hisui and Paldea: BDSP, Legends: Arceus
  and Scarlet / Violet rows with levels, rates and times (the primary source).
- Serebii's Scarlet / Violet Pokédex page for every species in the Paldea,
  Kitakami and Blueberry dexes: The Teal Mask / The Indigo Disk places, and
  Paldea places PokemonDB has no page for. Its Kitakami / Terarium place pages
  only tell regional forms apart (Kitakami's Wooper is Johtonian).
- Serebii's Lumiose City places (Z-A wild zones, districts, Hyperspace) and
  the gift / legendary / in-game trade pages for Z-A, BDSP and Legends: Arceus.
- Serebii's Sword / Shield Pokédex page for a BDSP or Legends: Arceus species
  that nothing above lists (honey trees, fossils, lake guardians...).
- PokemonDB's Hoenn place pages (78) for Omega Ruby / Alpha Sapphire, where
  PokeAPI has little more than hordes, legendaries and gifts: single walking
  encounters, surfing, fishing, underwater, DexNav and tall-grass rows, renamed
  to PokeAPI's ORAS area names (or the Gen 3 Hoenn ones). PokeAPI wins: a row
  is left out when PokeAPI has that form, version and method in the same place.

One request at a time per site, at least DELAY seconds apart (PokemonDB's
robots.txt asks for 2), with a generic user agent. Every raw page is cached
gzip-compressed under ``pipeline/.cache/extra/`` (git-ignored) and is never
fetched again; delete a file there to refetch it.

The parse keeps facts only (place, method, levels, rate or rarity, short
conditions), never prose, each row marked with its source, and writes
``pipeline/extra-encounters.json`` (committed). ``python -m pipeline.build``
merges that file (PokeAPI rows win) and never contacts these sites.
"""
from __future__ import annotations

import argparse
import gzip
import json
import re
import sys
import time
from pathlib import Path

import requests

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
CACHE = HERE / ".cache" / "extra"
OUT = HERE / "extra-encounters.json"
USER_AGENT = "pokedex-site-pipeline/1.0 (personal fan site)"
DELAY = 2.5  # seconds between requests; PokemonDB asks for 2

_last: dict[str, float] = {}  # host -> time of the last request


def cache_file(key: str) -> Path:
    return CACHE / (re.sub(r"[^a-z0-9._-]+", "_", key.lower()) + ".html.gz")


def fetch(url: str, key: str, offline: bool = False) -> str | None:
    """A page from the cache, else from the site (polite: one at a time, DELAY apart)."""
    host = url.split("/")[2] if "//" in url else url
    path = cache_file(key)
    if path.exists():
        with gzip.open(path, "rt", encoding="utf-8") as fh:
            return fh.read()
    if offline:
        return None
    wait = _last.get(host, 0.0) + DELAY - time.time()
    if wait > 0:
        time.sleep(wait)
    for attempt in range(3):
        try:
            resp = requests.get(url, headers={"User-Agent": USER_AGENT}, timeout=30)
        except requests.RequestException as exc:
            print(f"  retry {url}: {exc}", file=sys.stderr)
            time.sleep(10 * (attempt + 1))
            continue
        finally:
            _last[host] = time.time()
        if resp.status_code == 404:
            path.parent.mkdir(parents=True, exist_ok=True)
            with gzip.open(path, "wt", encoding="utf-8") as fh:
                fh.write("")
            return ""
        if resp.status_code == 200:
            path.parent.mkdir(parents=True, exist_ok=True)
            with gzip.open(path, "wt", encoding="utf-8") as fh:
                fh.write(resp.text)
            return resp.text
        if resp.status_code in (403, 429):
            sys.exit(f"{url}: HTTP {resp.status_code}. The site may be asking automated tools to stop; not retrying.")
        print(f"  retry {url}: HTTP {resp.status_code}", file=sys.stderr)
        time.sleep(10 * (attempt + 1))
    raise RuntimeError(f"giving up on {url}")


# Pages ---------------------------------------------------------------------

PDB = "https://pokemondb.net"
SEREBII = "https://www.serebii.net"
PDB_REGIONS = ("sinnoh-", "hisui-", "paldea-", "hoenn-")  # BDSP, Legends: Arceus, Scarlet / Violet, ORAS
ORAS = ("omega-ruby", "alpha-sapphire")


def load_species() -> list[dict]:
    return json.loads((ROOT / "data" / "species.json").read_text(encoding="utf-8"))


def pdb_location_pages(offline: bool, game: str = "all") -> list[str]:
    """PokemonDB location slugs for Sinnoh (BDSP), Hisui, Paldea and Hoenn (ORAS)."""
    index = fetch(PDB + "/location", "pokemondb/location-index", offline) or ""
    slugs = sorted(set(re.findall(r'href="/location/([a-z0-9-]+)"', index)))
    regions = ("hoenn-",) if game == "oras" else PDB_REGIONS
    return [s for s in slugs if s.startswith(regions)]


def serebii_sv_species(species: list[dict]) -> list[dict]:
    """Species in Scarlet / Violet's dexes (Paldea, Kitakami, Blueberry)."""
    return [s for s in species if any(k in s["dexNumbers"] for k in ("paldea", "kitakami", "blueberry"))]


def serebii_za_pages(offline: bool) -> list[str]:
    """Serebii's Lumiose City (Legends: Z-A) places, Hyperspace included."""
    index = fetch(SEREBII + "/pokearth/lumiosecity/", "serebii/pokearth/lumiosecity-index", offline) or ""
    paths = sorted(set(re.findall(r'(?:href|value)="(/pokearth/lumiosecity/[^"]+\.shtml)"', index)))
    return [p for p in paths if not p.endswith("/index.shtml")]


def crawl(site: str, offline: bool, only: list[str] | None = None, game: str = "all") -> None:
    species = load_species()
    if site in ("all", "pokemondb"):
        pages = pdb_location_pages(offline, game)
        if only:
            pages = [p for p in pages if any(o in p for o in only)]
        for i, slug in enumerate(pages, 1):
            fetch(f"{PDB}/location/{slug}", f"pokemondb/location/{slug}", offline)
            if i % 20 == 0:
                print(f"  pokemondb: {i}/{len(pages)}", flush=True)
    if site in ("all", "serebii") and game == "all":
        for path in serebii_za_pages(offline) + [p for ps in EVENT_PAGES.values() for p in ps]:
            fetch(SEREBII + path, "serebii" + path.removesuffix(".shtml"), offline)
        sv = serebii_sv_species(species)
        if only:
            sv = [s for s in sv if s["slug"] in only]
        for i, s in enumerate(sv, 1):
            fetch(f"{SEREBII}/pokedex-sv/{s['id']:03d}.shtml", f"serebii/pokedex-sv/{s['id']}", offline)
            if i % 25 == 0:
                print(f"  serebii: {i}/{len(sv)}", flush=True)


# Parsing helpers -------------------------------------------------------------

def text(html: str) -> str:
    """Tags stripped, entities decoded, whitespace collapsed."""
    import html as _html
    return re.sub(r"\s+", " ", _html.unescape(re.sub(r"<[^>]+>", " ", html))).strip()


def levels(s: str) -> tuple[int | None, int | None]:
    nums = [int(n) for n in re.findall(r"\d+", s)]
    return (min(nums), max(nums)) if nums else (None, None)


class Forms:
    """Finds our form slug for a species plus a form label or icon name."""

    SUFFIX = {"paldean": "paldea", "hisuian": "hisui", "alolan": "alola", "galarian": "galar"}

    def __init__(self, species: list[dict]):
        self.varieties = {s["slug"]: [v["pokemon"] for v in s["varieties"]] for s in species}
        self.names = {s["slug"]: s["name"] for s in species}
        self.by_name = {compact(s["name"]): s["slug"] for s in species}
        self.by_name.update({compact(s["slug"]): s["slug"] for s in species})
        self.form_names: dict[str, str] = {}
        for path in (ROOT / "data" / "pokemon").glob("*.json"):
            p = json.loads(path.read_text(encoding="utf-8"))
            self.form_names[p["slug"]] = p.get("formName") or ""

    def species(self, slug_or_name: str) -> str | None:
        if slug_or_name in self.varieties:
            return slug_or_name
        return self.by_name.get(compact(slug_or_name))

    def match(self, species: str, label: str = "", icon: str = "", version: str = "") -> str:
        vs = self.varieties.get(species, [species])
        default = vs[0]
        if len(vs) == 1:
            return default
        words = set(norm(label).split()) - set(norm(species.replace("-", " ")).split()) - {"form", "forme"}
        for w in list(words):
            if w in self.SUFFIX:
                words.add(self.SUFFIX[w])
        if words:
            best, score = None, 0
            for v in vs:
                have = set(norm(self.form_names.get(v, "") + " " + v.replace("-", " ")).split())
                hit = len(words & have)
                if hit > score and not self.form_names.get(v, "").startswith("Mega"):
                    best, score = v, hit
            if best:
                return best
        if icon and icon != species:
            suffix = icon[len(species) + 1:] if icon.startswith(species + "-") else icon.split("-", 1)[-1]
            suffix = self.SUFFIX.get(suffix, suffix)
            for v in vs:
                if v == f"{species}-{suffix}" or v.startswith(f"{species}-{suffix}"):
                    return v
        if version == "legends-arceus" and f"{species}-hisui" in vs:
            return f"{species}-hisui"
        return default


def compact(s: str) -> str:
    """'Farfetch’d', "farfetch'd", 'mimejr.' -> 'farfetchd', 'mimejr'."""
    return norm(s).replace(" ", "")


def norm(s: str) -> str:
    import unicodedata
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


# PokemonDB location pages ------------------------------------------------------

PDB_GAMES = {"BD8": "brilliant-diamond", "SP8": "shining-pearl", "LA8": "legends-arceus", "S9": "scarlet", "V9": "violet",
             "OR6": "omega-ruby", "AS6": "alpha-sapphire"}
# Hoenn pages: a row under one of these headings is a horde, a DexNav-only
# Pokémon, or one found in the tall grass (ORAS).
PDB_STATUS = {"Horde encounter": "Horde", "DexNav": "DexNav only", "Tall grass": "Tall grass"}
TIMES = ("Morning", "Day", "Evening", "Night")


def parse_pdb_location(html: str, forms: Forms, gens: tuple[str, ...] = ("6", "8", "9"), games: dict[str, str] | None = None) -> list[dict]:
    games = games or PDB_GAMES
    page = re.sub(r"\s+", " ", html)
    h1 = re.search(r"<h1>(.*?)</h1>", page)
    place = text(h1.group(1)).replace("(location)", "").strip() if h1 else "?"
    place = re.sub(r", (Sinnoh|Hisui|Paldea|Hoenn)$", "", place)
    main = page[page.find("<h1>"):page.find("</main")]
    out: list[dict] = []
    gen = sub = method = status = ""
    for m in re.finditer(r"<h2[^>]*>(.*?)</h2>|<h3[^>]*>(.*?)</h3>|<tr>(.*?)</tr>", main):
        if m.group(1) is not None:
            head = text(m.group(1))
            g = re.match(r"Generation (\d+)(?: - (.*))?$", head)
            gen, sub = (g.group(1), g.group(2) or "") if g else ("", "")
            method = status = ""
            continue
        if m.group(2) is not None:
            method, status = text(m.group(2)), ""
            continue
        row = m.group(3)
        st = re.search(r'class="cell-loc-status">(.*?)</th>', row)
        if st:
            status = text(st.group(1))
            continue
        # Generation 6 only on Hoenn pages (ORAS); 8 and 9 elsewhere.
        if "cell-name" not in row or gen not in gens:
            continue
        cells = re.findall(r"<td[^>]*>.*?</td>", row)
        link = re.search(r'href="/pokedex/([a-z0-9-]+)"', row)
        species = forms.species(link.group(1)) if link else None
        if not species:
            print(f"  ? unknown species on {place}: {link and link.group(1)}", file=sys.stderr)
            continue
        icon = re.search(r"icon/(?:avif/)?([a-z0-9-]+)\.(?:avif|png)", row)
        label = re.search(r'<small class="text-muted">(.*?)</small>', row)
        versions = [games[c] for c in re.findall(r"cell-loc-game-([A-Za-z0-9]+)", row) if c in games]
        if not versions:
            continue
        rest = [c for c in cells if "cell-name" not in c and "cell-loc-game" not in c]
        # rest: times, rarity, levels, details (Generation 6 tables have no times)
        if gen == "6":
            rest = [""] + rest
        times_cell, rarity_cell, level_cell, detail_cell = (rest + ["", "", "", ""])[:4]
        present = re.findall(r'<img class="icon-loc"[^>]*title="([^"]+)"', times_cell)
        absent = re.findall(r'icon-loc-blank" title="Not in the ([^"]+)"', times_cell)
        conds = []
        if present and absent:
            conds += [f"Time {t}" for t in present if t in TIMES]
        rarity_txt = text(rarity_cell) or (re.search(r'title="([^"]+)"', rarity_cell) or [None, ""])[1]
        chance = int(re.match(r"(\d+)%", rarity_txt).group(1)) if re.match(r"\d+%", rarity_txt) else None
        rarity = None if chance is not None or not rarity_txt else rarity_txt.title()
        lo, hi = levels(text(level_cell))
        detail = text(detail_cell)
        row_method = method
        if gen == "6" and status in PDB_STATUS:
            if PDB_STATUS[status] == "Horde":
                row_method = "Horde"
            else:
                conds.append(PDB_STATUS[status])
        for v in versions:
            out.append({
                "species": species,
                "form": forms.match(species, text(label.group(1)) if label else "", icon.group(1) if icon else "", v),
                "version": v, "place": place, "sub": sub, "method": row_method,
                "minLevel": lo, "maxLevel": hi, "chance": chance, "rarity": rarity,
                "conditions": conds, "detail": detail, "source": "pokemondb",
            })
    return out


# PokemonDB's Hoenn pages for Omega Ruby / Alpha Sapphire --------------------------

# PokeAPI's ORAS encounters are mostly hordes; PokemonDB adds the single
# walking encounters, surfing, fishing, underwater and DexNav rows. Its places
# are renamed to the area names PokeAPI already uses for ORAS, or else the
# Gen 3 Hoenn names, so one place on the map covers both games.
# (PokemonDB place, its sub-heading) -> area. Numbered sub-areas ("Area 3")
# that can't be tied to a floor share one area for the place.
ORAS_AREAS = {
    ("Granite Cave", "Area 1"): "Granite Cave 1F",  # its hordes match PokeAPI's floors
    ("Granite Cave", "Area 2"): "Granite Cave B1F",
    ("Granite Cave", "Area 3"): "Granite Cave B2F",
    ("Meteor Falls", "Area 1"): "Meteor Falls Area",
    ("Meteor Falls", "Area 2"): "Meteor Falls B1F",
    ("Meteor Falls", "Area 3"): "Meteor Falls Back",
    ("Meteor Falls", "Area 4"): "Meteor Falls Backsmall Room",  # Bagon
    ("Mt. Pyre", "Area 1"): "Mt. Pyre 1F", ("Mt. Pyre", "Area 2"): "Mt. Pyre 2F",
    ("Mt. Pyre", "Area 3"): "Mt. Pyre 3F", ("Mt. Pyre", "Area 4"): "Mt. Pyre 4F",
    ("Mt. Pyre", "Area 5"): "Mt. Pyre Outside",
    ("Mt. Pyre", "Area 6"): "Mt. Pyre Summit", ("Mt. Pyre", "Area 7"): "Mt. Pyre Summit",
    ("Route 104", "Area 1"): "Hoenn Route 104 North",  # Taillow hordes, as PokeAPI's north
    ("Route 104", "Area 2"): "Hoenn Route 104 South",
    ("Route 105", "Island Cave"): "Island Cave Area",
    ("Route 111", "Desert Ruins"): "Desert Ruins Area",
    ("Route 119", "Weather Institute"): "Hoenn Route 119 Weather Institute",
    ("Route 120", "Ancient Tomb"): "Ancient Tomb Area",
    ("Cave of Origin", "Basement"): "Cave of Origin B4F",
    ("Sky Pillar", "6F"): "Sky Pillar Apex", ("Sky Pillar", "Edge of Space"): "Sky Pillar Apex",
    ("Mossdeep City", "Steven's house"): "Mossdeep City Steven's House",
    ("Mossdeep City", "Space Center"): "Mossdeep Space Center Area",
    ("Rustboro City", "Devon Corporation"): "Rustboro City Area", ("Rustboro City", "House"): "Rustboro City Area",
    ("Mirage Spots", "Crescent Isle"): "Crescent Isle Area", ("Mirage Spots", "Pathless Plain"): "Pathless Plain Area",
}
# Whole places under one area name (PokemonDB's sub-headings ignored).
ORAS_PLACES = {
    "Victory Road": "Hoenn Victory Road Area", "Safari Zone": "Hoenn Safari Zone Area",
    "Shoal Cave": "Shoal Cave Area", "Seafloor Cavern": "Seafloor Cavern Area", "Sea Mauville": "Sea Mauville Area",
    "Sky Pillar": "Sky Pillar Area", "Cave of Origin": "Cave of Origin Area", "Sootopolis City": "Sootopolis City Area",
    "Ever Grande City": "Ever Grande City Area",
}


def oras_area(place: str, sub: str, version: str) -> str | None:
    """The area name for a PokemonDB Hoenn row in ORAS; None to leave it out."""
    if (place, sub) in ORAS_AREAS:
        return ORAS_AREAS[(place, sub)]
    if place == "Mirage Spots":
        return None  # numbered Mirage spots: PokeAPI has them all, by name
    if place in ORAS_PLACES:
        return ORAS_PLACES[place]
    if place == "Team Magma/Aqua Hideout":  # one page for each version's hideout, as PokeAPI splits it
        return "Team Magma Hideout Area" if version == "omega-ruby" else "Team Aqua Hideout Area"
    if place == "Scorched Slab":
        return f"Scorched Slab {sub}"
    route = re.fullmatch(r"Route (\d+)", place)
    if route:
        return f"Hoenn Route {route[1]} Underwater" if sub == "Underwater" else f"Hoenn Route {route[1]} Area"
    return f"{place} Area"


# Words after a place's name in an area ("Granite Cave B1F" is in Granite Cave).
_FAMILY_TAIL = re.compile(
    r" (Area|\d+F|B\d+F|Underwater|North|South|Inside|Outside|Summit|Entrance|Back|Backsmall Room|High Tide|Low Tide"
    r"|Apex|Sw|Se|Nwmach Bike Area|Neacro Bike Area|Steven's House|Contest Hall|Weather Institute)$")


def area_family(area: str) -> str:
    """'Hoenn Route 104 North' -> 'Route 104', 'Mt. Pyre 3F' -> 'Mt. Pyre': the place an area is in."""
    area = area.removeprefix("Hoenn ")
    while (m := _FAMILY_TAIL.search(area)):
        area = area[:m.start()]
    return area


SAME_METHOD = {"Devon Scope": "Static", "Gift Egg": "Gift"}
# PokemonDB's headings, in PokeAPI's words.
ORAS_METHODS = {"Interact": "Static", "Trade": "NPC Trade"}


def pokeapi_oras() -> set[tuple[str, str, str, str]]:
    """(form, version, method, place) of PokeAPI's own ORAS rows in data/pokemon (rows without a source)."""
    have = set()
    for path in (ROOT / "data" / "pokemon").glob("*.json"):
        p = json.loads(path.read_text(encoding="utf-8"))
        for v in ORAS:
            for e in p["encounters"].get(v, []):
                if "source" not in e:
                    have.add((p["slug"], v, SAME_METHOD.get(e["method"], e["method"]), area_family(e["area"])))
    return have


def oras_facts(facts: list[dict]) -> list[dict]:
    """PokemonDB's ORAS rows, renamed to PokeAPI's areas, without the ones PokeAPI has.

    PokeAPI wins by place: a horde of Zubat PokeAPI lists on Granite Cave 1F is
    not added again for another floor."""
    have = pokeapi_oras()
    out = []
    for f in facts:
        if f["version"] not in ORAS:
            out.append(f)
            continue
        area = oras_area(f["place"], f["sub"], f["version"])
        if area is None:
            continue
        f["area"] = area
        if f["sub"] == "Underwater":
            f["method"] = "Seaweed"  # Emerald's name for the same underwater encounters
        else:
            f["method"] = ORAS_METHODS.get(f["method"], f["method"])
        method = method_of(f)
        if (f["form"], f["version"], SAME_METHOD.get(method, method), area_family(area)) in have:
            continue
        out.append(f)
    return out


# Serebii: Legends: Z-A places (Lumiose City, Hyperspace) ------------------------

ZA_LETTER = {"a": "alola", "g": "galar", "h": "hisui", "p": "paldea", "f": "female", "m": "mega"}


def za_form(forms: Forms, species: str, code: str) -> str:
    """Serebii's sprite suffix ('052-g', '479-h') to one of our forms."""
    vs = forms.varieties.get(species, [species])
    suffix = code.split("-", 1)[1] if "-" in code else ""
    if not suffix or len(vs) == 1:
        return vs[0]
    want = ZA_LETTER.get(suffix)
    if want and f"{species}-{want}" in vs:
        return f"{species}-{want}"
    hits = [v for v in vs[1:] if v[len(species) + 1:].startswith(suffix) and "mega" not in v and "gmax" not in v]
    return hits[0] if len(hits) == 1 else vs[0]


def parse_serebii_za_place(html: str, path: str, forms: Forms) -> list[dict]:
    page = re.sub(r"<script.*?</script>", "", re.sub(r"\s+", " ", html))
    h1 = re.search(r"<h1>(.*?)</h1>", page)
    place = text(h1.group(1)) if h1 else path
    version = "mega-dimension" if "hyperspace" in path else "legends-za"
    out: list[dict] = []
    starts = [m.start() for m in re.finditer(r'class="interact"[^>]*>Wild Pok&eacute;mon<', page)]
    for n, start in enumerate(starts):
        heads = re.findall(r"<h[23][^>]*>(.*?)</h[23]>", page[:start])
        heads = [text(h) for h in heads if text(h) not in ("Spawns",)]
        sub = heads[-1] if heads else ""
        end = page.find('class="interact"', start + 30)
        block = page[start:end if end > 0 else len(page)]
        block = block[:block.find("<h2") if "<h2" in block else len(block)]
        area, conds = place, []
        if re.search(r"Star", sub):
            conds.append(f"Hyperspace rank: {sub}")
        elif sub and sub not in ("Main Area", place) and not sub.startswith("Items"):
            area = sub
        current: list[tuple[str, str]] = []
        for row in re.findall(r"<tr>(.*?)</tr>", block):
            sprites = re.findall(r'<a href="/pokedex-sv/([^"/]+)/?"><img src="/legendsz-a/pokemon/([0-9a-z-]+)\.png"', row)
            if sprites:
                current = []
                for name, code in sprites:
                    sp = forms.species(name) or forms.species(name.replace("-", " "))
                    if not sp:
                        print(f"  ? Z-A species {name} on {place}", file=sys.stderr)
                    current.append((sp, code))
                rows_for = []
                continue
            cells = re.findall(r"<td[^>]*>(.*?)</td>", row)
            if "<b>Level</b>" in row:
                for (sp, code), cell in zip(current, cells):
                    if not sp:
                        continue
                    lo, hi = levels(text(cell).replace("Level", ""))
                    rows_for.append({
                        "species": sp, "form": za_form(forms, sp, code), "version": version,
                        "place": area, "sub": "", "method": "Wild", "minLevel": lo, "maxLevel": hi,
                        "chance": None, "rarity": None, "conditions": list(conds), "detail": "", "source": "serebii",
                    })
                out.extend(rows_for)
            elif "Alpha Chance" in row:
                for r, cell in zip(rows_for, cells):
                    if re.search(r"\b100%", text(cell)):
                        r["conditions"].append("Alpha")
    return out


# Gift, Legendary and in-game trade pages of each game's section on Serebii.
EVENT_PAGES = {
    "za": ["/legendsz-a/giftpokemon.shtml", "/legendsz-a/legendary.shtml", "/legendsz-a/ingametrades.shtml"],
    "bdsp": ["/brilliantdiamondshiningpearl/gift.shtml", "/brilliantdiamondshiningpearl/legendary.shtml",
             "/brilliantdiamondshiningpearl/ingametrades.shtml"],
    "pla": ["/legendsarceus/gift.shtml", "/legendsarceus/legendary.shtml"],
}
EVENT_METHOD = {"gift": "Gift", "giftpokemon": "Gift", "legendary": "Static", "ingametrades": "NPC Trade"}
# BDSP's version-exclusive legendaries share one section ("Dialga & Palkia").
ONLY_IN = {("bdsp", "dialga"): ["brilliant-diamond"], ("bdsp", "palkia"): ["shining-pearl"]}


def event_versions(game: str, species: str, place: str) -> list[str]:
    if (game, species) in ONLY_IN:
        return ONLY_IN[(game, species)]
    if game == "bdsp":
        return ["brilliant-diamond", "shining-pearl"]
    if game == "pla":
        return ["legends-arceus"]
    return ["mega-dimension" if "Hyperspace" in place else "legends-za"]


def parse_serebii_events(html: str, path: str, forms: Forms, game: str) -> list[dict]:
    """One section per Pokémon (or group): its place, then a card per Pokémon with its level."""
    page = re.sub(r"<script.*?</script>", "", re.sub(r"\s+", " ", html))
    method = EVENT_METHOD[path.rsplit("/", 1)[1].removesuffix(".shtml")]
    out = []
    for part in re.split(r'<td class="fooleft"[^>]*><h2>', page)[1:]:
        title = text(part[:part.find("</h2>")])
        loc = re.search(r"<b>Location</b>:\s*(.*?)</p>", part)
        place = re.sub(r", (Roaming )?(Sinnoh|Hisui)$", "", text(loc.group(1))) if loc else ""
        place = place.split(" - ")[0] if method == "NPC Trade" else place
        if not place:
            continue
        for name, lv in re.findall(r'<td class="pkmn"><a href="/pokedex-[a-z0-9]+/([^"/]+)/?">.*?<td class="label">Level (\d+)', part):
            sp = forms.species(name)
            if not sp:
                print(f"  ? event species {name} on {path}", file=sys.stderr)
                continue
            # A section titled with one other Pokémon (BDSP's "Darkrai" also shows Arceus) isn't this one's.
            if compact(forms.names.get(sp, sp)) not in compact(title) and not re.search(r"[,&/]| and ", title) and method != "NPC Trade":
                continue
            for v in event_versions(game, sp, place):
                out.append({
                    "species": sp, "form": forms.match(sp, title), "version": v,
                    "place": place, "sub": "", "method": method, "minLevel": int(lv), "maxLevel": int(lv),
                    "chance": None, "rarity": None, "conditions": [], "detail": "", "source": "serebii",
                })
    return out


# Serebii: Scarlet / Violet Pokédex pages (DLC and Z-A place lists) --------------

SV_ROW = {"ttm": "the-teal-mask", "tid": "the-indigo-disk"}
# Serebii's Sword / Shield Pokédex pages also list BDSP and Legends: Arceus.
GEN8_ROW = {"diamond": "brilliant-diamond", "pearl": "shining-pearl", "fooeevee": "legends-arceus"}
PROVINCE = re.compile(r"^(North|South|East|West) Province Area (\w+)$")


def serebii_place(name: str) -> str:
    """'North Province Area One' -> 'North Province (Area One)', PokemonDB's spelling."""
    m = PROVINCE.match(name)
    return f"{m[1]} Province (Area {m[2]})" if m else name


def parse_serebii_sv(html: str, species: str, forms: Forms) -> list[dict]:
    i = html.find("<h2>Locations</h2>")
    if i < 0:
        return []
    table = re.sub(r"\s+", " ", html[i:html.find("</table>", i)])
    out: list[dict] = []
    dlc, left = "", 0
    for row in re.findall(r"<tr>(.*?)</tr>", table):
        heads = re.findall(r'<td class="([a-z]+)"[^>]*>', row)
        version = None
        if heads and heads[0] in SV_ROW:
            dlc, left = SV_ROW[heads[0]], 2
        if "fooza" in heads:
            version, dlc, left = "legends-za", "", 0
        elif "foozamd" in heads:
            version, dlc, left = "mega-dimension", "", 0
        elif any(h in GEN8_ROW for h in heads):
            version, dlc, left = GEN8_ROW[next(h for h in heads if h in GEN8_ROW)], "", 0
        else:
            game = next((h for h in heads if h in ("scarlet", "violet")), None)
            if not game:
                continue
            if left > 0:
                version = f"{dlc}-{game}"
                left -= 1
            else:
                version = game
        info = re.search(r'<td class="fooinfo"\s*>(.*?)</td>', row)
        if not info:
            continue
        bold = ""  # "<b>Alolan Form</b>" heads the lines after it
        wild_places: dict[str, set[str]] = {}
        for line in re.split(r"<br\s*/?>", info.group(1)):
            b = re.fullmatch(r"\s*<b>(.*?)</b>\s*", line)
            if b:
                bold = text(b.group(1))
                continue
            label, method, conds = "", "Wild", []
            while True:
                pm = re.match(r"\s*([A-Za-z' ]{2,40}?):\s*", line)
                if not pm:
                    break
                pre = pm.group(1).strip()
                if pre == "Fixed":
                    method = "Fixed"
                elif pre.startswith("Tera Raid"):
                    method = "Tera Raid"
                else:
                    label = pre  # "Paldean Form", "Blaze Breed"
                line = line[pm.end():]
            places = [text(a) for a in re.findall(r'<a href="/pokearth/[^"]*">(.*?)</a>', line)]
            plain = text(line)
            if version == "legends-arceus":
                # "<b>Obsidian Fieldlands</b>: Grueling Grove or nearby", or a Mass Outbreak there.
                region = re.match(r"\s*(?:<a [^>]*>)?<b>(.*?)</b>", line)
                region = text(region.group(1)) if region else ""
                places = [p for p in places if p != region and "Outbreak" not in p]
                if "Outbreak" in plain:
                    places, method = [region], "Mass Outbreak"
                line = re.sub(r"^\s*(?:<a [^>]*>)?<b>.*?</b>(?:</a>)?:?", "", line)
            if method == "Tera Raid":
                stars = re.findall(r"(\d) Star Raid", plain)
                if not stars:
                    continue
                places = ["Tera Raid Battles"]
                lo, hi = min(stars), max(stars)
                conds = [f"Raid: {lo}★" if lo == hi else f"Raid: {lo}–{hi}★"]
            elif not places and re.match(r"All over (Paldea|Kitakami)$", plain):
                # Gimmighoul's Roaming Form, the only Pokémon listed this way.
                places, label = [plain.split()[-1]], ("Roaming Form" if species == "gimmighoul" else label)
            elif not places:
                gift = re.match(r"Gift from .+? in (.+)$", plain)
                trade = re.match(r"Trade in ([A-Z][\w' ]+)$", plain)
                club = re.match(r"League Club Trade with \w+(?: \((.+)\))?$", plain)
                if gift:
                    places, method = [gift.group(1)], "Gift"
                elif trade:
                    places, method = [trade.group(1)], "NPC Trade"
                elif club:
                    places, method, label = ["Blueberry Academy League Club"], "NPC Trade", club.group(1) or label
            if version == "mega-dimension":
                zones = sorted(set(re.findall(r"<u>(.*?)</u>", line)))
                if zones:
                    conds.append("Hyperspace wild zone: " + ", ".join(zones))
            if method == "Wild":
                label = label or bold
                wild_places.setdefault(label, set()).update(places)
            default = forms.varieties.get(species, [species])[0]
            for p in dict.fromkeys(places):
                lab = label
                if method == "Fixed" and not lab:
                    # A fixed spawn belongs to the form found wild in the same place.
                    lab = next((k for k, ps in wild_places.items() if k and p in ps), "")
                form = forms.match(species, lab) if lab and method != "Tera Raid" else default
                out.append({
                    "species": species, "form": form, "version": version, "place": serebii_place(p), "sub": "",
                    "method": method, "minLevel": None, "maxLevel": None, "chance": None, "rarity": None,
                    "conditions": conds, "detail": "", "source": "serebii", "label": lab,
                })
    return out


# Serebii: Kitakami / Terarium places, only to tell regional forms apart ----------

def serebii_dlc_pages(offline: bool) -> list[str]:
    """Kitakami and Terarium place pages (their Pokémon filter carries form ids)."""
    paths: list[str] = []
    for region, seed in (("kitakami", "/pokearth/kitakami/mossfellconfluence.shtml"), ("terarium", "/pokearth/terarium/index.shtml")):
        html = fetch(SEREBII + seed, "serebii" + seed.removesuffix(".shtml"), offline) or ""
        paths += re.findall(rf'(?:href|value)="(/pokearth/{region}/[^"]+\.shtml)"', html)
    return sorted({p for p in paths if not p.endswith("/index.shtml")})


def dlc_place_forms(offline: bool) -> dict[str, dict[int, set[int]]]:
    """Place name -> national dex number -> Serebii form indexes seen there."""
    out: dict[str, dict[int, set[int]]] = {}
    for path in serebii_dlc_pages(offline):
        html = fetch(SEREBII + path, "serebii" + path.removesuffix(".shtml"), offline)
        if not html:
            continue
        h1 = re.search(r"<h1>(.*?)</h1>", html)
        if not h1:
            continue
        seen = out.setdefault(text(h1.group(1)), {})
        for pid in re.findall(r"pokeToggle\((\d+),", html):
            seen.setdefault(int(pid) // 10, set()).add(int(pid) % 10)
    return out


# Putting it together ---------------------------------------------------------------

METHODS = {
    "Walking": "Walk", "Walking - Overworld": "Overworld", "Surfing": "Surf", "Surfing - Overworld": "Overworld Water",
    "PokeRadar": "Poké Radar",
}
SV_BIOMES = {"River", "Flower Patch", "Rocky", "Mountain", "Forest", "Lake", "Ocean", "Grass", "Cave", "Near Town",
             "Beach", "Ruins", "Snow", "Desert", "Bamboo Forest", "Swamp", "Underground", "Main", "East", "West"}
REGIONAL = ("-alola", "-galar", "-hisui", "-paldea")


def area_of(f: dict) -> str:
    if "area" in f:  # ORAS: already PokeAPI's name
        return f["area"]
    return fix_area(_area_of(f))


def fix_area(name: str) -> str:
    """Spell place names the way the PokeAPI ones are cleaned (transform.AREA_PHRASES)."""
    from .transform import AREA_PHRASES
    for old, new in AREA_PHRASES:
        if old.strip() in ("Mt", "Hq", "Silph Co"):
            continue
        name = name.replace(old, new)
    return name


def _area_of(f: dict) -> str:
    sub = "" if f["sub"] == "Main" or "caught" in f["sub"] else f["sub"]
    if f["version"] in ("scarlet", "violet"):
        sub = " - ".join(p for p in sub.split(" - ") if p not in SV_BIOMES)
    if sub and sub != f["place"]:
        return f"{f['place']} {sub}"  # "Great Marsh Area 1", like PokeAPI's "Mt. Coronet 1F"
    return f["place"]


def detail_conditions(detail: str) -> list[str]:
    """PokemonDB's details column, kept as short facts: 'Post-game', 'Request: The Sea's Legend'."""
    if not detail:
        return []
    return [detail.split(";")[0].strip()]


def method_of(f: dict) -> str:
    if f["method"] == "Wild":  # Serebii's place lists don't say how; every game after BDSP is overworld
        return "Wild" if f["version"] in ("brilliant-diamond", "shining-pearl") else "Overworld"
    return METHODS.get(f["method"], f["method"])


def row_of(f: dict) -> dict:
    conds = [*f["conditions"], *detail_conditions(f.get("detail", ""))]
    if "Unown caught" in f["sub"]:  # Solaceon Ruins: which Unown appear depends on how many you have
        conds.append(f["sub"])
    row = {
        "area": area_of(f), "method": method_of(f),
        "minLevel": f["minLevel"], "maxLevel": f["maxLevel"], "chance": f["chance"],
        "conditions": conds, "source": f["source"],
    }
    rarity = f.get("rarity")
    if rarity and not rarity.isdigit():
        row["rarity"] = rarity
    return row


def collect(offline: bool, game: str = "all") -> list[dict]:
    species = load_species()
    forms = Forms(species)
    facts: list[dict] = []
    for slug in pdb_location_pages(offline, game):
        html = fetch(f"{PDB}/location/{slug}", f"pokemondb/location/{slug}", offline)
        if html:
            for f in parse_pdb_location(html, forms):
                # The details column names a form PokemonDB's icon doesn't ("Curly Form").
                if f["detail"] and f["form"] == forms.varieties[f["species"]][0]:
                    better = forms.match(f["species"], f["detail"], version=f["version"])
                    if better != f["form"]:
                        f["form"], f["detail"] = better, ""
                facts.append(f)
    facts = oras_facts(facts)
    if game == "oras":
        return facts
    pdb_keys = {(f["form"], f["version"], compact(f["place"])) for f in facts}
    pdb_methods = {(f["form"], f["version"], f["method"]) for f in facts}

    for path in serebii_za_pages(offline):
        html = fetch(SEREBII + path, "serebii" + path.removesuffix(".shtml"), offline)
        if html:
            facts += parse_serebii_za_place(html, path, forms)
    for game, paths in EVENT_PAGES.items():
        for path in paths:
            html = fetch(SEREBII + path, "serebii" + path.removesuffix(".shtml"), offline)
            for f in parse_serebii_events(html or "", path, forms, game):
                # PokemonDB may have it already, under a broader place ("Jubilife Village").
                if (f["form"], f["version"], compact(f["place"])) not in pdb_keys and \
                        (f["form"], f["version"], f["method"]) not in pdb_methods:
                    facts.append(f)
    za_keys = {(f["form"], f["version"], compact(f["place"])) for f in facts if f["version"] in ("legends-za", "mega-dimension")}

    # BDSP / Legends: Arceus species PokemonDB's place pages never mention (gifts,
    # legendaries, honey trees, fossils...): Serebii's Pokédex page for them.
    have = {(f["species"], f["version"]) for f in facts}
    for s in species:
        for dex, versions in (("original-sinnoh", ("brilliant-diamond", "shining-pearl")), ("hisui", ("legends-arceus",))):
            if dex not in s["dexNumbers"] or all((s["slug"], v) in have for v in versions):
                continue
            html = fetch(f"{SEREBII}/pokedex-swsh/{s['id']:03d}.shtml", f"serebii/pokedex-swsh/{s['id']}", offline)
            for f in parse_serebii_sv(html or "", s["slug"], forms):
                if f["version"] in versions and (s["slug"], f["version"]) not in have:
                    facts.append(f)

    dlc_forms = dlc_place_forms(offline)
    for s in serebii_sv_species(species):
        html = fetch(f"{SEREBII}/pokedex-sv/{s['id']:03d}.shtml", f"serebii/pokedex-sv/{s['id']}", offline)
        if not html:
            continue
        for f in parse_serebii_sv(html, s["slug"], forms):
            v = f["version"]
            key = (f["form"], v, compact(f["place"]))
            if v.startswith("the-") and not f["label"]:
                # Unlabelled DLC rows: the place page's form ids tell Kitakami Wooper from Paldean.
                idx = dlc_forms.get(f["place"], {}).get(s["id"], set())
                vs = forms.varieties[s["slug"]]
                if len(idx) == 1 and 0 < (i := next(iter(idx))) < len(vs) and vs[i].endswith(REGIONAL):
                    f["form"] = vs[i]
            if v in ("scarlet", "violet") and f["method"] != "Tera Raid":
                # PokemonDB has these with levels and rates; Serebii fills the places it lacks.
                if key in pdb_keys or any(k[0] == f["form"] and k[1] == v and k[2].startswith(compact(f["place"])) for k in pdb_keys):
                    continue
            if v in ("legends-za", "mega-dimension") and key in za_keys:
                continue
            facts.append(f)
    return raid_forms(facts, forms)


def raid_forms(facts: list[dict], forms: Forms) -> list[dict]:
    """Serebii doesn't say which form a Tera Raid is. Put it on the form that is
    found in that version if the default one isn't (base-game Wooper raids are
    Paldean Wooper)."""
    found = {(f["form"], f["version"]) for f in facts if f["method"] not in ("Tera Raid", "NPC Trade", "Gift")}
    for f in facts:
        if f["method"] != "Tera Raid" or (f["form"], f["version"]) in found:
            continue
        other = [v for v in forms.varieties.get(f["species"], [])[1:] if (v, f["version"]) in found]
        if other:
            f["form"] = other[0]
    return facts


def assemble(facts: list[dict]) -> dict:
    out: dict[str, dict[str, list[dict]]] = {}
    for f in facts:
        rows = out.setdefault(f["form"], {}).setdefault(f["version"], [])
        row = row_of(f)
        if row not in rows:
            rows.append(row)
    return {form: {v: out[form][v] for v in sorted(out[form])} for form in sorted(out)}


def dump(data: dict) -> str:
    """JSON with one encounter row per line, so a re-run's diff is readable."""
    j = lambda x: json.dumps(x, ensure_ascii=False, separators=(",", ":"))
    forms = []
    for form, versions in data.items():
        vs = [f"  {j(v)}: [\n" + ",\n".join(f"    {j(r)}" for r in rows) + "\n  ]" for v, rows in versions.items()]
        forms.append(f"{j(form)}: {{\n" + ",\n".join(vs) + "\n}")
    return "{\n" + ",\n".join(forms) + "\n}\n"


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--offline", action="store_true", help="parse the cache only; fetch nothing")
    ap.add_argument("--site", choices=["all", "pokemondb", "serebii"], default="all")
    ap.add_argument("--only", nargs="*", help="a trial: only these species / location slugs")
    ap.add_argument("--fetch-only", action="store_true", help="fill the cache, don't write the output")
    ap.add_argument("--game", choices=["all", "oras"], default="all",
                    help="oras: only Omega Ruby / Alpha Sapphire (PokemonDB's Hoenn pages); other games' rows are kept")
    args = ap.parse_args()
    if not args.offline:
        crawl(args.site, offline=False, only=args.only, game=args.game)
    if args.fetch_only:
        return
    data = assemble(collect(offline=args.offline, game=args.game))
    if args.game == "oras" and OUT.exists():
        # Keep every other game's rows as they are.
        old = json.loads(OUT.read_text(encoding="utf-8"))
        for form, versions in old.items():
            for v, rows in versions.items():
                if v not in ORAS:
                    data.setdefault(form, {})[v] = rows
        data = {form: {v: data[form][v] for v in sorted(data[form])} for form in sorted(data)}
    OUT.write_text(dump(data), encoding="utf-8")
    counts: dict[str, int] = {}
    for versions in data.values():
        for v in versions:
            counts[v] = counts.get(v, 0) + 1
    print(f"Wrote {OUT.relative_to(ROOT)}: {len(data)} forms. Forms per version: {dict(sorted(counts.items()))}")


if __name__ == "__main__":
    main()
