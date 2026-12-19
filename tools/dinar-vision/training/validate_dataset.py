"""Sanity-check a YOLO dataset against the catalog before training.

    python validate_dataset.py --dataset ./dataset [--min-instances 150]
Exit code 1 if labels are malformed or a class is missing from train/val.
"""
import argparse
import sys
from collections import Counter
from pathlib import Path

from _catalog import class_ids

IMG = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}
ap = argparse.ArgumentParser()
ap.add_argument("--dataset", default="dataset")
ap.add_argument("--min-instances", type=int, default=150)
a = ap.parse_args()

ids = class_ids()
root = Path(a.dataset)
problems, warnings = [], []
counts = {s: Counter() for s in ("train", "val")}

for split in ("train", "val"):
    imgs = [p for p in (root / "images" / split).glob("*") if p.suffix.lower() in IMG]
    if not imgs:
        problems.append(f"no images in images/{split}")
    for img in imgs:
        lab = root / "labels" / split / (img.stem + ".txt")
        if not lab.exists():
            warnings.append(f"{split}/{img.name}: no label file (treated as background image)")
            continue
        for n, line in enumerate(lab.read_text().splitlines(), 1):
            if not line.strip():
                continue
            parts = line.split()
            try:
                c = int(parts[0]); vals = [float(v) for v in parts[1:]]
            except ValueError:
                problems.append(f"{lab}:{n}: not a number"); continue
            if len(parts) != 5:
                problems.append(f"{lab}:{n}: expected 'class cx cy w h' (detection boxes), got {len(parts)} fields"); continue
            if not 0 <= c < len(ids):
                problems.append(f"{lab}:{n}: class {c} out of range 0..{len(ids)-1}"); continue
            if not all(0.0 <= v <= 1.0 for v in vals) or vals[2] <= 0 or vals[3] <= 0:
                problems.append(f"{lab}:{n}: box values must be normalised to 0..1 with w,h > 0"); continue
            counts[split][ids[c]] += 1

print(f"{'class':<10} {'train':>6} {'val':>5}")
for cid in ids:
    tr, va = counts["train"][cid], counts["val"][cid]
    flag = ""
    if tr == 0 or va == 0:
        problems.append(f"{cid}: missing from {'train' if tr == 0 else 'val'}"); flag = "  <-- MISSING"
    elif tr < a.min_instances:
        warnings.append(f"{cid}: only {tr} train instances (< {a.min_instances})"); flag = "  <-- low"
    print(f"{cid:<10} {tr:>6} {va:>5}{flag}")

for w in warnings[:20]: print("warning:", w)
for p in problems[:50]: print("ERROR:", p)
sys.exit(1 if problems else 0)
