"""Export best.pt to ONNX + model.json (class order, input size) and smoke-test the result.

    python export.py --weights runs/dinar/weights/best.pt --out ../demo/model
"""
import argparse
import hashlib
import json
import shutil
from pathlib import Path

import numpy as np

from _catalog import class_ids

ap = argparse.ArgumentParser()
ap.add_argument("--weights", required=True)
ap.add_argument("--out", default="model")
ap.add_argument("--imgsz", type=int, default=640)
a = ap.parse_args()

from ultralytics import YOLO  # noqa: E402

model = YOLO(a.weights)
names = [model.names[i] for i in sorted(model.names)]
ids = class_ids()
if names != ids:
    raise SystemExit(f"Model classes differ from the catalog.\nmodel:   {names}\ncatalog: {ids}\nRetrain with data.yaml from make_data_yaml.py.")

onnx_path = Path(model.export(format="onnx", imgsz=a.imgsz, opset=12, simplify=True, dynamic=False, nms=False))
out = Path(a.out)
out.mkdir(parents=True, exist_ok=True)
dst = out / "dinar.onnx"
shutil.copy(onnx_path, dst)

import onnxruntime as ort  # noqa: E402

sess = ort.InferenceSession(str(dst), providers=["CPUExecutionProvider"])
o = sess.run(None, {sess.get_inputs()[0].name: np.zeros((1, 3, a.imgsz, a.imgsz), np.float32)})[0]
assert o.shape[1] == 4 + len(ids), f"unexpected output shape {o.shape}"

meta = {"format": "yolo-onnx", "imgsz": a.imgsz, "classes": ids, "sha256": hashlib.sha256(dst.read_bytes()).hexdigest(), "output_shape": list(o.shape)}
(out / "model.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
print(f"OK: {dst} ({dst.stat().st_size/1e6:.1f} MB), output {o.shape}")
