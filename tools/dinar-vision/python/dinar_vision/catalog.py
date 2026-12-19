"""Catalog access shared with the TypeScript library (catalog/catalog.json is the single source of truth)."""
from __future__ import annotations

import json
import os
from functools import lru_cache
from pathlib import Path

LANGS = ("ar", "fr", "en", "kab")


@lru_cache(maxsize=1)
def load_catalog() -> dict:
    env = os.environ.get("DINAR_CATALOG")
    candidates = [Path(env)] if env else []
    here = Path(__file__).resolve()
    candidates += [here.parent / "catalog.json", here.parents[2] / "catalog" / "catalog.json"]
    for p in candidates:
        if p.is_file():
            return json.loads(p.read_text(encoding="utf-8"))
    raise FileNotFoundError("catalog.json not found; set DINAR_CATALOG")


def class_ids() -> list[str]:
    """Class ids in model class order (index = class number used in training labels)."""
    return [d["id"] for d in load_catalog()["denominations"]]


def denomination(class_id: str) -> dict:
    for d in load_catalog()["denominations"]:
        if d["id"] == class_id:
            return d
    raise KeyError(class_id)


def name(class_id: str, lang: str = "fr", form: str = "full") -> str:
    return denomination(class_id)["names"][lang][form]


def _fmt(n: int, lang: str) -> str:
    sep = "," if lang == "en" else " "
    return f"{n:,}".replace(",", sep)


def summarize(ids: list[str], lang: str = "fr") -> dict:
    cat = load_catalog()
    counts: dict[str, int] = {}
    for i in ids:
        counts[i] = counts.get(i, 0) + 1
    groups = []
    for cid, n in counts.items():
        d = denomination(cid)
        groups.append({"id": cid, "count": n, "value": d["value"], "kind": d["kind"], "label": d["names"][lang]["full"]})
    groups.sort(key=lambda g: (-g["value"], g["kind"] != "banknote"))
    total = sum(g["value"] * g["count"] for g in groups)
    cur = cat["currency"]
    if not groups:
        spoken = ""
    elif len(groups) == 1 and groups[0]["count"] == 1:
        spoken = groups[0]["label"]
    else:
        spoken = f'{cur["totalWord"][lang]}: {_fmt(total, lang)} {cur["unit"][lang]}'
    return {"lang": lang, "total": total, "total_text": f'{_fmt(total, lang)} {cur["symbol"][lang]}', "groups": groups, "spoken": spoken}
