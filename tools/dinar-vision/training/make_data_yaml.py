"""Write data.yaml (class order = catalog order) and a data-collection checklist.

    python make_data_yaml.py --dataset ./dataset
"""
import argparse
from pathlib import Path

from _catalog import load

ap = argparse.ArgumentParser()
ap.add_argument("--dataset", default="dataset", help="dataset root containing images/{train,val} and labels/{train,val}")
a = ap.parse_args()

cat = load()
root = Path(a.dataset).resolve()
root.mkdir(parents=True, exist_ok=True)

lines = [f"path: {root}", "train: images/train", "val: images/val", "names:"]
lines += [f"  {i}: {d['id']}" for i, d in enumerate(cat["denominations"])]
(root / "data.yaml").write_text("\n".join(lines) + "\n", encoding="utf-8")

md = ["# Data collection checklist", "", "Class = denomination (`id`). Designs/series are listed so every variant is photographed.", "",
      "| class | kind | value (DA) | variants to photograph | min. instances |", "|---|---|---|---|---|"]
for i, d in enumerate(cat["denominations"]):
    md.append(f"| {i} `{d['id']}` | {d['kind']} | {d['value']} | {'; '.join(d['variants'])} | {300 if d['circulation']=='common' else 150} |")
md += ["", "Per class: both faces, many backgrounds (wood, tile, hand, wallet, dark table, patterned cloth),",
       "daylight / warm bulb / flash / shade, 20-60 cm, tilted up to 30 deg, crumpled or folded notes, worn coins,",
       "partial overlaps, mixed piles. Take photos with the phone that will run the app.",
       "Label every coin/note box (YOLO txt). Hold out a *different session/background* as `val`."]
(root / "CHECKLIST.md").write_text("\n".join(md) + "\n", encoding="utf-8")
print(f"wrote {root/'data.yaml'} and {root/'CHECKLIST.md'} ({len(cat['denominations'])} classes)")
