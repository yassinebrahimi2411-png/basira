"""ONNX Runtime detector (desktop / server / Raspberry Pi). Mirrors src/detector.ts."""
from __future__ import annotations

import numpy as np

from .catalog import class_ids, summarize


def _letterbox(img: np.ndarray, size: int):
    from PIL import Image

    h, w = img.shape[:2]
    scale = min(size / w, size / h)
    nw, nh = round(w * scale), round(h * scale)
    pad_x, pad_y = (size - nw) // 2, (size - nh) // 2
    canvas = np.full((size, size, 3), 114, dtype=np.uint8)
    canvas[pad_y : pad_y + nh, pad_x : pad_x + nw] = np.asarray(Image.fromarray(img).resize((nw, nh), Image.BILINEAR))
    return canvas, scale, pad_x, pad_y


def _iou(a, b) -> float:
    x1, y1 = max(a[0], b[0]), max(a[1], b[1])
    x2, y2 = min(a[0] + a[2], b[0] + b[2]), min(a[1] + a[3], b[1] + b[3])
    inter = max(0.0, x2 - x1) * max(0.0, y2 - y1)
    union = a[2] * a[3] + b[2] * b[3] - inter
    return inter / union if union > 0 else 0.0


class DinarDetector:
    def __init__(self, model_path: str, conf: float = 0.45, iou: float = 0.5, imgsz: int = 640, providers=None):
        import onnxruntime as ort

        self.session = ort.InferenceSession(model_path, providers=providers or ["CPUExecutionProvider"])
        self.input_name = self.session.get_inputs()[0].name
        self.conf, self.iou, self.imgsz = conf, iou, imgsz
        self.classes = class_ids()

    def detect(self, rgb: np.ndarray) -> list[dict]:
        """`rgb`: HxWx3 uint8 array (RGB). Returns boxes in source pixels, sorted by score."""
        h, w = rgb.shape[:2]
        canvas, scale, pad_x, pad_y = _letterbox(rgb, self.imgsz)
        x = (canvas.astype(np.float32) / 255.0).transpose(2, 0, 1)[None]
        out = self.session.run(None, {self.input_name: x})[0]
        nc = len(self.classes)
        o = out[0]
        if o.shape[0] == 4 + nc:        # [4+nc, N]
            o = o.T
        elif o.shape[1] != 4 + nc:
            raise ValueError(f"Unexpected output shape {out.shape} for {nc} classes")
        scores = o[:, 4:]
        cls = scores.argmax(1)
        conf = scores[np.arange(len(o)), cls]
        keep = conf >= self.conf
        o, cls, conf = o[keep], cls[keep], conf[keep]
        boxes = []
        for (cx, cy, bw, bh) in o[:, :4]:
            x1 = min(max((cx - bw / 2 - pad_x) / scale, 0), w)
            y1 = min(max((cy - bh / 2 - pad_y) / scale, 0), h)
            x2 = min(max((cx + bw / 2 - pad_x) / scale, 0), w)
            y2 = min(max((cy + bh / 2 - pad_y) / scale, 0), h)
            boxes.append((x1, y1, x2 - x1, y2 - y1))
        res: list[dict] = []
        for i in np.argsort(-conf):  # class-agnostic NMS
            if all(_iou(boxes[i], r["box"]) <= self.iou for r in res):
                res.append({"class_id": self.classes[cls[i]], "score": float(conf[i]), "box": tuple(float(v) for v in boxes[i])})
        return res

    def describe(self, detections: list[dict], lang: str = "fr") -> dict:
        return summarize([d["class_id"] for d in detections], lang)
