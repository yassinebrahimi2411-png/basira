import json
from pathlib import Path

CATALOG = Path(__file__).resolve().parents[1] / "catalog" / "catalog.json"


def load():
    return json.loads(CATALOG.read_text(encoding="utf-8"))


def class_ids():
    return [d["id"] for d in load()["denominations"]]
