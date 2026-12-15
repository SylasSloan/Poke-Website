"""Which sprite files really exist.

PokeAPI lists sprite URLs in PokeAPI/sprites for games whose folders are
missing or incomplete (Omega Ruby / Alpha Sapphire, Ultra Sun / Ultra Moon,
Brilliant Diamond / Shining Pearl, Scarlet / Violet, the Gen 8 icons): about
one in seven of them 404. This lists each sprite folder once through the
GitHub API, caches the listing under ``pipeline/.cache/sprite-dirs/``, and
drops URLs whose file is not there, so the site never shows a broken image.

Unauthenticated, GitHub allows 60 requests an hour, enough for the ~50
folders. Set GITHUB_TOKEN (or GH_TOKEN) to raise that. With --offline, or if
GitHub can't be reached, a folder that isn't cached is trusted as it is.
"""
from __future__ import annotations

import json
import os
import sys
from urllib.parse import quote

import requests

from .client import CACHE_DIR, USER_AGENT

REPO_RAW = "https://raw.githubusercontent.com/PokeAPI/sprites/master/"
TREES_API = "https://api.github.com/repos/PokeAPI/sprites/git/trees/"
DIR_CACHE = CACHE_DIR / "sprite-dirs"


class SpriteIndex:
    def __init__(self, offline: bool = False):
        self.offline = offline
        self.listings: dict[str, set[str] | None] = {}
        self.dropped = 0
        self.session = requests.Session()
        self.session.headers["User-Agent"] = USER_AGENT
        token = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN")
        if token:
            self.session.headers["Authorization"] = f"Bearer {token}"

    def _listing(self, folder: str) -> set[str] | None:
        if folder in self.listings:
            return self.listings[folder]
        path = DIR_CACHE / (folder.replace("/", "__") + ".json")
        names: set[str] | None = None
        if path.exists():
            names = set(json.loads(path.read_text(encoding="utf-8")))
        elif not self.offline:
            try:
                r = self.session.get(TREES_API + quote(f"master:{folder}", safe=":/"), timeout=60)
                if r.status_code == 404:
                    names = set()  # the whole folder is missing
                elif r.ok and not r.json().get("truncated"):
                    names = {e["path"] for e in r.json()["tree"] if e["type"] == "blob"}
                else:
                    print(f"  sprites: can't list {folder} ({r.status_code}); keeping its URLs", file=sys.stderr)
            except requests.RequestException as e:
                print(f"  sprites: can't list {folder} ({e}); keeping its URLs", file=sys.stderr)
            if names is not None:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(json.dumps(sorted(names)), encoding="utf-8")
        self.listings[folder] = names
        return names

    def check(self, url: str | None) -> str | None:
        """The URL if its file exists (or can't be checked), else None."""
        if not url or not url.startswith(REPO_RAW):
            return url
        folder, _, name = url[len(REPO_RAW):].rpartition("/")
        names = self._listing(folder)
        if names is None or name in names:
            return url
        self.dropped += 1
        return None

    def prune_pokemon(self, p: dict) -> None:
        for key in ("art", "artShiny", "sprite", "spriteShiny"):
            p[key] = self.check(p.get(key))
        by_gen: dict = {}
        for gen, games in (p.get("spritesByGen") or {}).items():
            for game, s in games.items():
                normal = self.check(s.get("normal"))
                if normal:
                    by_gen.setdefault(gen, {})[game] = {"normal": normal, "shiny": self.check(s.get("shiny"))}
        p["spritesByGen"] = by_gen
