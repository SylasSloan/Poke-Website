"""Turn raw PokeAPI responses into the site's normalized records.

Every function here is pure: it takes already-fetched JSON (plus lookup
tables) and returns plain dicts. All text is English except species names,
which keep every language for the "In other languages" section.
"""
from __future__ import annotations

import json
import re
from pathlib import Path
from collections import OrderedDict

ROMAN = {"i": 1, "ii": 2, "iii": 3, "iv": 4, "v": 5, "vi": 6, "vii": 7, "viii": 8, "ix": 9, "x": 10}

TYPES = ["normal", "fire", "water", "electric", "grass", "ice", "fighting", "poison", "ground",
         "flying", "psychic", "bug", "rock", "ghost", "dragon", "dark", "steel", "fairy"]

STAT_KEYS = {"hp": "hp", "attack": "atk", "defense": "def", "special-attack": "spa",
             "special-defense": "spd", "speed": "spe"}

REGIONAL_FORMS = ("alola", "galar", "hisui", "paldea")

# PokeAPI item categories merged into the item dex's filter groups.
ITEM_GROUP_BY_CATEGORY = {
    "mega-stones": "Mega Stones", "z-crystals": "Z-Crystals", "evolution": "Evolution",
    "vitamins": "Training", "effort-drop": "Training", "species-candies": "Training",
    "training": "Training", "dynamax-crystals": "Training", "nature-mints": "Training",
    "tera-shard": "Training",
}
ITEM_GROUP_BY_POCKET = {
    "pokeballs": "Poké Balls", "medicine": "Medicine", "berries": "Berries",
    "machines": "TMs and TRs", "battle": "Battle items", "key": "Key items", "mail": "Mail",
}
HELD_CATEGORIES = {"held-items", "choice", "bad-held-items", "type-enhancement", "plates",
                   "species-specific", "effort-training", "jewels", "memories", "type-protection",
                   "in-a-pinch", "picky-healing", "scarves"}


# ---------------------------------------------------------------- helpers

def slug_of(url: str) -> str:
    return url.rstrip("/").split("/")[-1]


def id_of(url: str) -> int:
    return int(slug_of(url))


def gen_num(name: str | None) -> int | None:
    if not name:
        return None
    return ROMAN.get(name.split("-")[-1])


def en(entries: list[dict] | None, key: str = "name") -> str | None:
    for e in entries or []:
        if e.get("language", {}).get("name") == "en":
            return e.get(key)
    return None


def clean_text(text: str | None) -> str | None:
    if text is None:
        return None
    text = text.replace("­\n", "").replace("­ ", "").replace("­", "")
    text = re.sub(r"\n\s*\n: *", " ", text)  # a definition with no term (after a blank line)
    text = re.sub(r"\s*\n: *", ": ", text)  # definition lists: "Held\n: ..." -> "Held: ..."
    text = re.sub(r"[\f\n\r\t]+", " ", text)
    text = text.replace("POKéMON", "Pokémon").replace("POKé", "Poké")
    return re.sub(r"\s{2,}", " ", text).strip()


def clean_markdown(text: str | None) -> str | None:
    """Like clean_text, but keeps line breaks: PokeAPI's long effect texts are
    markdown (paragraphs, "* " lists, pipe tables) and the site renders them."""
    if text is None:
        return None
    text = text.replace("\u00ad", "").replace("\r", "")
    text = text.replace("POK\u00e9MON", "Pok\u00e9mon").replace("POK\u00e9", "Pok\u00e9")
    lines = [re.sub(r"[ \t\f]+", " ", line).strip() for line in text.split("\n")]
    text = re.sub(r"\n{3,}", "\n\n", "\n".join(lines)).strip()
    # Definition lists ("Held\n: Heals the holder...") read as "Held: Heals...".
    # A definition after a blank line (Fast Ball) has no term: drop its colon.
    text = re.sub(r"\n\n: *", "\n\n", text)
    return re.sub(r"\n: *", ": ", text)


# Same rules as titleCase() in src/lib/pokemon.ts: "hall-of-fame" -> "Hall of Fame".
SMALL_WORDS = {"a", "an", "and", "as", "at", "by", "for", "from", "in", "of", "on", "or", "the", "to", "with"}
SPECIAL_WORDS = {"sos": "SOS", "tm": "TM", "hm": "HM", "tr": "TR", "pp": "PP", "hp": "HP", "npc": "NPC", "pwt": "PWT", "ss": "S.S."}


def titleize(slug: str) -> str:
    words = [w for w in slug.replace("--", "-").split("-") if w]
    return " ".join(SPECIAL_WORDS.get(w) or (w if i and w in SMALL_WORDS else w.capitalize()) for i, w in enumerate(words))


# Scarlet/Violet give moves and items they dropped a stock text ("This move
# can't be used. It's recommended that this move is forgotten..."). It says
# nothing about the move, so an older game's text is used instead.
PLACEHOLDER_FLAVOR = re.compile(r"^This (move|item) can[’']t be used", re.I)


def latest_en_flavor(entries: list[dict], version_key: str, order: dict[str, int]) -> str | None:
    best, best_rank = None, -1
    for e in entries or []:
        if e.get("language", {}).get("name") != "en":
            continue
        text = clean_text(e.get("flavor_text") or e.get("text"))
        if not text or PLACEHOLDER_FLAVOR.match(text):
            continue
        rank = order.get(e.get(version_key, {}).get("name"), 0)
        if rank >= best_rank:
            best, best_rank = text, rank
    return best


def effect_texts(raw: dict, chance: int | None = None) -> tuple[str | None, str | None]:
    short = clean_text(en(raw.get("effect_entries"), "short_effect"))
    full = clean_markdown(en(raw.get("effect_entries"), "effect"))
    if chance is not None:
        short = short.replace("$effect_chance", str(chance)) if short else short
        full = full.replace("$effect_chance", str(chance)) if full else full
    return short, full


# ---------------------------------------------------------------- reference data

def version_group(raw: dict, version_names: dict[str, str]) -> dict:
    versions = [v["name"] for v in raw["versions"]]
    return {
        "slug": raw["name"],
        "name": " · ".join(version_names.get(v, titleize(v)) for v in versions),
        "generation": gen_num(raw["generation"]["name"]),
        "order": raw["order"],
        "versions": versions,
        "pokedexes": [p["name"] for p in raw.get("pokedexes", [])],
    }


def pokedex(raw: dict) -> dict:
    return {
        "slug": raw["name"],
        "name": en(raw.get("names")) or titleize(raw["name"]),
        "isMainSeries": raw.get("is_main_series", True),
        "region": raw["region"]["name"] if raw.get("region") else None,
        "versionGroups": [v["name"] for v in raw.get("version_groups", [])],
    }


def type_record(raw: dict) -> dict:
    rel = raw["damage_relations"]
    to = {t: 1.0 for t in TYPES}
    for key, mult in (("double_damage_to", 2.0), ("half_damage_to", 0.5), ("no_damage_to", 0.0)):
        for t in rel[key]:
            if t["name"] in to:
                to[t["name"]] = mult
    return {
        "slug": raw["name"],
        "name": en(raw.get("names")) or titleize(raw["name"]),
        "generation": gen_num(raw["generation"]["name"]),
        "damageTo": to,
    }


# ---------------------------------------------------------------- species and forms

def species(raw: dict, version_order: dict[str, int]) -> dict:
    flavor: "OrderedDict[str, list[str]]" = OrderedDict()
    entries = sorted(
        (e for e in raw.get("flavor_text_entries", []) if e["language"]["name"] == "en"),
        key=lambda e: version_order.get(e["version"]["name"], 999),
    )
    for e in entries:
        text = clean_text(e["flavor_text"])
        if text:
            flavor.setdefault(text, []).append(e["version"]["name"])
    return {
        "id": raw["id"],
        "slug": raw["name"],
        "name": en(raw.get("names")) or titleize(raw["name"]),
        "genus": en(raw.get("genera"), "genus"),
        "generation": gen_num(raw["generation"]["name"]),
        "isLegendary": raw.get("is_legendary", False),
        "isMythical": raw.get("is_mythical", False),
        "isBaby": raw.get("is_baby", False),
        "captureRate": raw.get("capture_rate"),
        "baseHappiness": raw.get("base_happiness"),
        "hatchCounter": raw.get("hatch_counter"),
        "genderRate": raw.get("gender_rate"),
        "growthRate": raw["growth_rate"]["name"] if raw.get("growth_rate") else None,
        "eggGroups": [g["name"] for g in raw.get("egg_groups", [])],
        "evolvesFrom": raw["evolves_from_species"]["name"] if raw.get("evolves_from_species") else None,
        "evolutionChain": id_of(raw["evolution_chain"]["url"]) if raw.get("evolution_chain") else None,
        "dexNumbers": {d["pokedex"]["name"]: d["entry_number"] for d in raw.get("pokedex_numbers", [])},
        "varieties": [{"pokemon": v["pokemon"]["name"], "isDefault": v["is_default"]} for v in raw.get("varieties", [])],
        "names": {n["language"]["name"]: n["name"] for n in raw.get("names", [])},
        "flavor": [{"text": t, "versions": v} for t, v in flavor.items()],
    }


def _stats(raw_stats: list[dict]) -> tuple[dict, dict]:
    stats, ev = {}, {}
    for s in raw_stats:
        key = STAT_KEYS.get(s["stat"]["name"])
        if key:
            stats[key] = s["base_stat"]
            if s.get("effort"):
                ev[key] = s["effort"]
    return stats, ev


def _past_stats(raw: dict) -> list[dict]:
    """Stats a form had in earlier games: PokeAPI's past_stats, oldest first. Each
    entry holds the changed stats only, as used up to and including its
    generation; Generation I's single Special stat is "special"."""
    out = []
    for p in raw.get("past_stats") or []:
        stats = {("special" if s["stat"]["name"] == "special" else STAT_KEYS.get(s["stat"]["name"])): s["base_stat"]
                 for s in p["stats"]}
        stats.pop(None, None)
        if stats:
            out.append({"generation": gen_num(p["generation"]["name"]), "stats": stats})
    return sorted(out, key=lambda e: e["generation"])


def _past_abilities(raw: dict) -> list[dict]:
    """Abilities a form had in earlier games, oldest first: the whole list as it
    was up to and including that generation (PokeAPI gives the changed slots;
    an empty slot means the ability didn't exist yet)."""
    current = {a["slot"]: {"slug": a["ability"]["name"], "hidden": a["is_hidden"]} for a in raw["abilities"]}
    out = []
    # Newest change first, so each older list builds on the one after it.
    later = dict(current)
    for p in sorted(raw.get("past_abilities") or [], key=lambda e: -gen_num(e["generation"]["name"])):
        slots = dict(later)
        for a in p["abilities"]:
            if a.get("ability"):
                slots[a["slot"]] = {"slug": a["ability"]["name"], "hidden": a["is_hidden"]}
            else:
                slots.pop(a["slot"], None)
        out.append({"generation": gen_num(p["generation"]["name"]), "abilities": [slots[k] for k in sorted(slots)]})
        later = slots
    return sorted(out, key=lambda e: e["generation"])


def _sprites_by_gen(sprites: dict) -> dict:
    out: dict = {}
    for gen_key, games in (sprites.get("versions") or {}).items():
        gen = gen_num(gen_key)
        for game, data in (games or {}).items():
            if not isinstance(data, dict) or not data.get("front_default"):
                continue
            out.setdefault(str(gen), {})[game] = {"normal": data["front_default"], "shiny": data.get("front_shiny")}
    return out


def learnset(raw_moves: list[dict], machine_labels: dict[tuple[str, str], str], vg_rank: dict[str, int]) -> dict:
    by_vg: dict[str, dict] = {}
    for m in raw_moves:
        move = m["move"]["name"]
        for d in m["version_group_details"]:
            vg = d["version_group"]["name"]
            method = d["move_learn_method"]["name"]
            entry = by_vg.setdefault(vg, {"levelUp": [], "machine": [], "egg": [], "tutor": [], "other": []})
            if method == "level-up":
                entry["levelUp"].append([d["level_learned_at"], move])
            elif method == "evolution":
                entry["levelUp"].append([0, move])
            elif method == "machine":
                entry["machine"].append([machine_labels.get((move, vg), "TM"), move])
            elif method == "egg":
                entry["egg"].append(move)
            elif method == "tutor":
                entry["tutor"].append(move)
            else:
                entry["other"].append([method, move])

    def machine_key(row):
        label = row[0]
        kind = {"TM": 0, "HM": 1, "TR": 2}.get(label[:2], 3)
        digits = re.sub(r"\D", "", label)
        return (kind, int(digits) if digits else 9999, row[1])

    out = {}
    for vg in sorted(by_vg, key=lambda v: vg_rank.get(v, 999)):
        e = by_vg[vg]
        out[vg] = {
            "levelUp": sorted({tuple(x) for x in e["levelUp"]}, key=lambda x: (x[0], x[1])),
            "machine": sorted({tuple(x) for x in e["machine"]}, key=machine_key),
            "egg": sorted(set(e["egg"])),
            "tutor": sorted(set(e["tutor"])),
            **({"other": sorted({tuple(x) for x in e["other"]})} if e["other"] else {}),
        }
        for k in ("levelUp", "machine", "other"):
            if k in out[vg]:
                out[vg][k] = [list(x) for x in out[vg][k]]
    return out


# Place names PokeAPI spells without their apostrophe or punctuation.
AREA_PHRASES = [
    ("Axews Eye", "Axew's Eye"), ("Bills House", "Bill's House"), ("Brawlers Cave", "Brawlers' Cave"),
    ("Challengers Cave", "Challenger's Cave"), ("Digletts", "Diglett's"), ("Dragons Den", "Dragon's Den"),
    ("Dukings House", "Duking's House"), ("Giants", "Giant's"), ("Kirks House", "Kirk's House"),
    ("Leons Room", "Leon's Room"), ("Mayors House", "Mayor's House"), ("Mirors Hideout", "Miror B.'s Hideout"),
    ("Team Rockets Castle", "Team Rocket's Castle"), ("Stevens House", "Steven's House"),
    ("Totems Den", "Totem's Den"), ("Zygardes Chamber", "Zygarde's Chamber"), ("Manias House", "Mania's House"),
    ("Trainers School", "Trainers' School"), ("Sea Spirits Den", "Sea Spirit's Den"),
    ("Pokespot", "Poké Spot"), ("Pokecenter", "Pokémon Center"), ("Pokemart", "Poké Mart"),
    ("Poke Pelago", "Poké Pelago"), ("Poke Mart", "Poké Mart"), ("Pokemon", "Pokémon"),
    ("Silph Co", "Silph Co."), ("Mt ", "Mt. "), (" Hq", " HQ"), ("Onbs", "ONBS"),
]
FLOOR = re.compile(r"^(?:b(\d+)f|bf(\d+)|(\d+)f)$", re.I)


def area_name(slug: str) -> str:
    """'pyrite-cave-mirors-hideout' -> "Pyrite Cave Miror B.'s Hideout"; '1f' -> '1F', 'bf2' -> 'B2F'."""
    words = []
    for i, w in enumerate(titleize(slug).split(" ")):
        m = FLOOR.match(w)
        if m:
            words.append(f"B{m[1] or m[2]}F" if (m[1] or m[2]) else f"{m[3]}F")
        elif len(w) == 1 and i:
            words.append(w.upper())  # "Max Den a" -> "Max Den A"
        else:
            words.append(w)
    name = " ".join(words)
    for old, new in AREA_PHRASES:
        name = name.replace(old, new)
    return re.sub(r" Oras$", "", name)  # "Hoenn Route 104 North Oras": the ORAS map's half of the route


def encounters(raw: list[dict], version_rank: dict[str, int]) -> dict:
    by_version: dict[str, list] = {}
    for area in raw or []:
        area_name_ = area_name(area["location_area"]["name"])
        for vd in area["version_details"]:
            version = vd["version"]["name"]
            for d in vd["encounter_details"]:
                by_version.setdefault(version, []).append({
                    "area": area_name_,
                    "method": titleize(d["method"]["name"]),
                    "minLevel": d["min_level"],
                    "maxLevel": d["max_level"],
                    "chance": d["chance"],
                    "conditions": [titleize(c["name"]) for c in d.get("condition_values", [])],
                })
    out = {}
    for version in sorted(by_version, key=lambda v: version_rank.get(v, 999)):
        merged: dict[tuple, dict] = {}
        for row in by_version[version]:
            key = (row["area"], row["method"], tuple(row["conditions"]))
            cur = merged.get(key)
            if cur is None:
                merged[key] = dict(row)
            else:
                cur["minLevel"] = min(cur["minLevel"], row["minLevel"])
                cur["maxLevel"] = max(cur["maxLevel"], row["maxLevel"])
                cur["chance"] = min(100, cur["chance"] + row["chance"])
        out[version] = list(merged.values())
    return out


EXTRA_ENCOUNTERS = Path(__file__).resolve().parent / "extra-encounters.json"


def load_extra_encounters(path: Path = EXTRA_ENCOUNTERS) -> dict:
    """{form slug: {version: [rows]}} from pipeline.extra_locations, or {} if absent."""
    if not path.exists():
        return {}
    return json.loads(path.read_text(encoding="utf-8"))


def merge_extra_encounters(records: list[dict], extra: dict, version_rank: dict[str, int]) -> int:
    """Adds PokemonDB / Serebii rows to a form's encounters in a version.

    PokeAPI wins: an extra row is dropped when PokeAPI has the same area and
    method for that form and version (ORAS, where PokeAPI has the hordes and
    PokemonDB the rest). Returns the number of form / version tables changed."""
    added = 0
    for p in records:
        mine = extra.get(p["slug"])
        if not mine:
            continue
        enc = p["encounters"]
        for version, rows in mine.items():
            have = {(e["area"], e["method"]) for e in enc.get(version, [])}
            new = [r for r in rows if (r["area"], r["method"]) not in have]
            if not new:
                continue
            enc[version] = [*enc.get(version, []), *new]
            added += 1
        p["encounters"] = {v: enc[v] for v in sorted(enc, key=lambda v: version_rank.get(v, 999))}
    return added


# Colosseum's "Card E Room" Shadow Pokémon (Togepi, Mareep, Scizor) came only
# from Japanese e-Reader cards; XD's Togepi is a Shadow Pokémon given by
# Hordel. PokeAPI records neither, so they are marked here.
JAPAN_ONLY = "Japan only (e-Reader)"


def orre_fixes(version: str, species: str, row: dict) -> dict:
    if version == "colosseum" and row["area"] == "Phenac City Card E Room":
        row["conditions"] = [*row["conditions"], JAPAN_ONLY]
    if version == "xd" and species == "togepi" and row["method"] == "Gift":
        row["method"] = "Shadow Gift"
    return row


def sprite_games(p: dict, intro_gen: int, default_learnset: dict, vg_gen: dict[str, int],
                 version_vg: dict[str, str]) -> None:
    """Drop game sprites from games a form isn't in.

    PokeAPI/sprites fills some game folders (Black / White above all) with
    sprites for Pokémon added later, so Sprigatito had a "Black / White"
    sprite. A game's sprite is kept only if the form existed by then and has
    moves in that game (its default form's, if it has none of its own:
    Gigantamax). Games whose PokeAPI learnsets are partial are only held to
    the generation rule.
    """
    own = p["learnset"] if any(p["learnset"].values()) else default_learnset
    out: dict = {}
    for gen, games in p["spritesByGen"].items():
        if int(gen) < intro_gen:
            continue
        for key, s in games.items():
            vg = version_vg.get(key, key)
            if vg in vg_gen and vg not in PARTIAL_LEARNSETS:
                if not any(own.get(g) for g in [vg, *SPRITE_ALSO.get(vg, [])]):
                    continue
            out.setdefault(gen, {})[key] = s
    p["spritesByGen"] = out


# Version groups whose PokeAPI learnsets are incomplete (see PLAN.md).
PARTIAL_LEARNSETS = {"legends-za", "mega-dimension", "champions"}
# A game's sprites also cover its DLC and its sequel that reuses them.
SPRITE_ALSO = {
    "black-white": ["black-2-white-2"],
    "sword-shield": ["the-isle-of-armor", "the-crown-tundra"],
    "scarlet-violet": ["the-teal-mask", "the-indigo-disk"],
}


def pokemon(raw: dict, form_raw: dict | None, species_name: str, machine_labels: dict,
            vg_rank: dict[str, int], version_rank: dict[str, int], encounter_raw: list | None) -> dict:
    stats, ev = _stats(raw["stats"])
    sprites = raw.get("sprites") or {}
    other = sprites.get("other") or {}
    art = (other.get("official-artwork") or {})
    form_slug = (form_raw or {}).get("form_name") or ""
    form_name = None
    if not raw.get("is_default", True):
        form_name = en((form_raw or {}).get("names")) or (
            f"{species_name} ({titleize(form_slug)})" if form_slug else titleize(raw["name"]))
    return {
        "id": raw["id"],
        "slug": raw["name"],
        "species": raw["species"]["name"],
        "speciesId": id_of(raw["species"]["url"]),
        "isDefault": raw.get("is_default", True),
        "formSlug": form_slug or None,
        "formName": form_name,
        "isMega": bool((form_raw or {}).get("is_mega")),
        "isGmax": form_slug == "gmax" or form_slug.endswith("-gmax"),
        "isRegional": form_slug.startswith(REGIONAL_FORMS),
        "isBattleOnly": bool((form_raw or {}).get("is_battle_only")),
        "types": [t["type"]["name"] for t in sorted(raw["types"], key=lambda t: t["slot"])],
        "pastTypes": [
            {"generation": gen_num(p["generation"]["name"]),
             "types": [t["type"]["name"] for t in sorted(p["types"], key=lambda t: t["slot"])]}
            for p in raw.get("past_types", [])
        ],
        "abilities": [
            {"slug": a["ability"]["name"], "hidden": a["is_hidden"]}
            for a in sorted(raw["abilities"], key=lambda a: a["slot"])
        ],
        "pastAbilities": _past_abilities(raw),
        "stats": stats,
        "pastStats": _past_stats(raw),
        "evYield": ev,
        "height": raw.get("height"),
        "weight": raw.get("weight"),
        "baseExperience": raw.get("base_experience"),
        "art": art.get("front_default"),
        "artShiny": art.get("front_shiny"),
        "sprite": sprites.get("front_default"),
        "spriteShiny": sprites.get("front_shiny"),
        "spritesByGen": _sprites_by_gen(sprites),
        "learnset": learnset(raw.get("moves", []), machine_labels, vg_rank),
        "encounters": {
            v: [orre_fixes(v, raw["species"]["name"], r) for r in rows]
            for v, rows in (encounters(encounter_raw, version_rank) if encounter_raw is not None else {}).items()
        },
    }


def evolution_chain(raw: dict) -> dict:
    def node(n: dict) -> dict:
        details = []
        for d in n.get("evolution_details", []):
            cond = {}
            for k, v in d.items():
                if v in (None, "", False) or k == "trigger":
                    continue
                cond[k] = v["name"] if isinstance(v, dict) and "name" in v else v
            details.append({"trigger": d["trigger"]["name"] if d.get("trigger") else None, **cond})
        return {
            "species": n["species"]["name"],
            "details": details,
            # A link with no evolution details isn't an evolution: PokeAPI chains
            # Manaphy under Phione because Manaphy's eggs hatch into Phione.
            "evolvesTo": [node(c) for c in n.get("evolves_to", []) if c.get("evolution_details")],
        }

    return {"id": raw["id"], "chain": node(raw["chain"])}


# ---------------------------------------------------------------- moves, abilities, items

def machine_label(item_slug: str) -> str:
    m = re.match(r"(tm|hm|tr)(\d+)", item_slug)
    return f"{m.group(1).upper()}{m.group(2)}" if m else item_slug.upper()


def move(raw: dict, vg_order: dict[str, int]) -> dict:
    chance = raw.get("effect_chance")
    short, full = effect_texts(raw, chance)
    return {
        "id": raw["id"],
        "slug": raw["name"],
        "name": en(raw.get("names")) or titleize(raw["name"]),
        "type": raw["type"]["name"],
        "category": raw["damage_class"]["name"] if raw.get("damage_class") else None,
        "power": raw.get("power"),
        "accuracy": raw.get("accuracy"),
        "pp": raw.get("pp"),
        "priority": raw.get("priority", 0),
        "effectChance": chance,
        "target": raw["target"]["name"] if raw.get("target") else None,
        "generation": gen_num(raw["generation"]["name"]) if raw.get("generation") else None,
        "shortEffect": short,
        "effect": full,
        "flavor": latest_en_flavor(raw.get("flavor_text_entries", []), "version_group", vg_order),
    }


def ability(raw: dict, vg_order: dict[str, int]) -> dict:
    short, full = effect_texts(raw)
    return {
        "id": raw["id"],
        "slug": raw["name"],
        "name": en(raw.get("names")) or titleize(raw["name"]),
        "generation": gen_num(raw["generation"]["name"]) if raw.get("generation") else None,
        "isMainSeries": raw.get("is_main_series", True),
        "shortEffect": short,
        "effect": full,
        "flavor": latest_en_flavor(raw.get("flavor_text_entries", []), "version_group", vg_order),
    }


def item_group(category: str | None, pocket: str | None) -> str:
    if category in ITEM_GROUP_BY_CATEGORY:
        return ITEM_GROUP_BY_CATEGORY[category]
    if category in HELD_CATEGORIES:
        return "Held items"
    return ITEM_GROUP_BY_POCKET.get(pocket or "", "Other")


def item(raw: dict, pocket_by_category: dict[str, str], vg_order: dict[str, int]) -> dict:
    category = raw["category"]["name"] if raw.get("category") else None
    short, full = effect_texts(raw)
    return {
        "id": raw["id"],
        "slug": raw["name"],
        "name": en(raw.get("names")) or titleize(raw["name"]),
        "category": category,
        "group": item_group(category, pocket_by_category.get(category or "")),
        "cost": raw.get("cost"),
        "flingPower": raw.get("fling_power"),
        "shortEffect": short,
        "effect": full,
        "flavor": latest_en_flavor(raw.get("flavor_text_entries", []), "version_group", vg_order),
        "sprite": (raw.get("sprites") or {}).get("default"),
        "heldBy": sorted({h["pokemon"]["name"] for h in raw.get("held_by_pokemon", [])}),
    }
