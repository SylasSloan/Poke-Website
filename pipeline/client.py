"""Cached, polite PokeAPI client.

Every response is stored gzip-compressed under ``pipeline/.cache/``, keyed by
its URL path, so a rerun only touches the network for resources it has never
seen. PokeAPI asks clients to cache; this is how the pipeline honours that.
"""
from __future__ import annotations

import gzip
import json
import os
import sys
import threading
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from typing import Any, Iterable

import requests

BASE = "https://pokeapi.co/api/v2/"
CACHE_DIR = Path(__file__).resolve().parent / ".cache"
USER_AGENT = "pokedex-site-pipeline/2.0"
RETRIES = 4


class NotFound(Exception):
    """PokeAPI answered 404 for a resource."""


def to_url(ref: str) -> str:
    """Accept a full PokeAPI URL or a path like ``pokemon/6``."""
    return ref if ref.startswith("http") else BASE + ref.lstrip("/")


def cache_path(ref: str) -> Path:
    rel = to_url(ref)[len(BASE):].strip("/")
    rel = rel.replace("?", "@").replace("&", "+")
    return CACHE_DIR / (rel + ".json.gz")


def read_cached(ref: str) -> Any | None:
    path = cache_path(ref)
    if not path.exists():
        return None
    with gzip.open(path, "rt", encoding="utf-8") as fh:
        return json.load(fh)


def write_cached(ref: str, data: Any) -> None:
    path = cache_path(ref)
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + f".{os.getpid()}.{threading.get_ident()}.tmp")
    with gzip.open(tmp, "wt", encoding="utf-8") as fh:
        json.dump(data, fh, separators=(",", ":"))
    os.replace(tmp, path)


class Client:
    def __init__(self, workers: int = 8, offline: bool = False):
        self.workers = workers
        self.offline = offline
        self.fetched = 0
        self._local = threading.local()

    def _session(self) -> requests.Session:
        s = getattr(self._local, "session", None)
        if s is None:
            s = requests.Session()
            s.headers["User-Agent"] = USER_AGENT
            self._local.session = s
        return s

    def get(self, ref: str) -> Any:
        cached = read_cached(ref)
        if cached is not None:
            return cached
        if self.offline:
            raise NotFound(f"not cached (offline mode): {ref}")
        url = to_url(ref)
        delay = 1.0
        for attempt in range(RETRIES):
            try:
                resp = self._session().get(url, timeout=30)
            except requests.RequestException as exc:
                if attempt == RETRIES - 1:
                    raise
                print(f"  retry {url}: {exc}", file=sys.stderr)
            else:
                if resp.status_code == 404:
                    raise NotFound(url)
                if resp.status_code == 200:
                    data = resp.json()
                    write_cached(ref, data)
                    self.fetched += 1
                    time.sleep(0.02)
                    return data
                if attempt == RETRIES - 1:
                    resp.raise_for_status()
                print(f"  retry {url}: HTTP {resp.status_code}", file=sys.stderr)
            time.sleep(delay)
            delay *= 2
        raise RuntimeError(f"unreachable: {url}")

    def get_many(self, refs: Iterable[str], label: str = "", missing_ok: bool = False) -> dict[str, Any]:
        refs = list(dict.fromkeys(refs))
        out: dict[str, Any] = {}
        todo = []
        for ref in refs:
            cached = read_cached(ref)
            if cached is not None:
                out[ref] = cached
            else:
                todo.append(ref)
        if todo:
            print(f"{label or 'fetch'}: {len(refs) - len(todo)} cached, fetching {len(todo)}", flush=True)
            with ThreadPoolExecutor(max_workers=self.workers) as pool:
                futures = {pool.submit(self.get, ref): ref for ref in todo}
                for i, fut in enumerate(as_completed(futures), 1):
                    ref = futures[fut]
                    try:
                        out[ref] = fut.result()
                    except NotFound:
                        if not missing_ok:
                            raise
                    if i % 200 == 0:
                        print(f"  {label}: {i}/{len(todo)}", flush=True)
        else:
            print(f"{label or 'fetch'}: all {len(refs)} cached", flush=True)
        return {ref: out[ref] for ref in refs if ref in out}

    def list_all(self, resource: str) -> list[dict]:
        return self.get(f"{resource}?limit=100000")["results"]
