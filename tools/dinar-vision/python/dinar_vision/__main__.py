"""python -m dinar_vision photo.jpg --model dinar.onnx --lang kab"""
import argparse

import numpy as np
from PIL import Image

from . import DinarDetector, LANGS

p = argparse.ArgumentParser(description="Detect Algerian dinar coins and banknotes in a photo.")
p.add_argument("image")
p.add_argument("--model", required=True)
p.add_argument("--lang", default="fr", choices=LANGS)
p.add_argument("--conf", type=float, default=0.45)
a = p.parse_args()

det = DinarDetector(a.model, conf=a.conf)
dets = det.detect(np.asarray(Image.open(a.image).convert("RGB")))
s = det.describe(dets, a.lang)
for g in s["groups"]:
    print(f'{g["count"]} x {g["label"]}')
print(s["total_text"])
