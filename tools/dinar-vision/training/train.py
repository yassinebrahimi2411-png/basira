"""Fine-tune YOLO on the dinar dataset.

    python make_data_yaml.py --dataset dataset
    python validate_dataset.py --dataset dataset
    python train.py --data dataset/data.yaml --model yolov8n.pt --epochs 120

Choices that matter for money:
 * fliplr/flipud = 0   -> mirrored digits/Arabic text are not valid training samples
 * small hue jitter    -> colour is a key cue between notes (do not randomise it)
 * rotation + scale    -> coins/notes appear at any angle and distance
"""
import argparse

from ultralytics import YOLO

ap = argparse.ArgumentParser()
ap.add_argument("--data", required=True)
ap.add_argument("--model", default="yolov8n.pt", help="yolov8n.pt (phones) / yolov8s.pt (more accurate)")
ap.add_argument("--epochs", type=int, default=120)
ap.add_argument("--imgsz", type=int, default=640)
ap.add_argument("--batch", type=int, default=16)
ap.add_argument("--project", default="runs")
ap.add_argument("--name", default="dinar")
a = ap.parse_args()

YOLO(a.model).train(
    data=a.data, epochs=a.epochs, imgsz=a.imgsz, batch=a.batch, project=a.project, name=a.name,
    patience=30, close_mosaic=15, mosaic=1.0, mixup=0.0,
    fliplr=0.0, flipud=0.0, degrees=25.0, translate=0.1, scale=0.5, perspective=0.0005,
    hsv_h=0.01, hsv_s=0.5, hsv_v=0.4,
)
print("best weights:", f"{a.project}/{a.name}/weights/best.pt")
