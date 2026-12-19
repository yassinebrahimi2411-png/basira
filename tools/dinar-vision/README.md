# dinar-vision

Detects **Algerian dinar coins and banknotes** from a camera or a photo, and names them in
**Arabic, French, English and Kabyle (Taqbaylit)**. Counts every object once and gives the total.

- **13 classes**: coins 1, 2, 5, 10, 20, 50, 100, 200 DA · banknotes 100, 200, 500, 1000, 2000 DA
  (a 100 DA coin and a 100 DA note are different classes; old and new designs share a class).
- **Runs on the device** (no server, no upload): ONNX model + ONNX Runtime.
- **Runtimes**: browser / PWA, Node / Electron, React Native (TypeScript), Python (desktop, Raspberry Pi, server).
  Flutter / native Android / iOS: use `catalog/catalog.json` + the exported model (see "Other platforms").

> ## Status: the code is complete, the model is yours to train
> No dataset of Algerian money photos exists in this package, so **no trained model is bundled**.
> Everything around it is built and tested: pre-processing, YOLO decoding, NMS, multi-frame voting,
> totals, multilingual names, speech, camera loop, dataset validation, training and export scripts.
> Until you train `dinar.onnx` the library cannot recognise anything. Plan on ~300 labelled instances
> per common class (see `training/make_data_yaml.py` → `CHECKLIST.md`). Accuracy claims are only
> meaningful after you measure them on photos taken by a different session than the training ones.

## Quick start (browser)

```bash
npm install            # dev tools only
npm run build          # -> dist/ (ESM + .d.ts) and dist/dinar-vision.min.js (18 kB)
```

```js
import * as ort from 'onnxruntime-web';
import { DinarVision } from 'dinar-vision';

const meta = await (await fetch('/model/model.json')).json();
const vision = await DinarVision.create({ ort, model: '/model/dinar.onnx', meta, lang: 'kab' });

// one photo
const dets = await vision.detectImage(document.querySelector('img'));
console.log(vision.describe(dets, 'fr'));      // { total, totalText, groups, spoken }

// live camera (needs https:// or localhost)
const session = vision.startCamera(videoEl, {
  onFrame: ({ tracks, summary }) => { /* tracks = stable objects, summary = names + total */ },
});
session.stop();
```

`npm run demo` serves `demo/` (camera, overlay, language switch, speech). Put `dinar.onnx` and `model.json` in `demo/model/`.

## Node / Electron / React Native / workers

The core only needs raw RGBA pixels and a runtime you inject:

```js
import * as ort from 'onnxruntime-node';            // or 'onnxruntime-react-native'
const vision = await DinarVision.create({ ort, model: 'dinar.onnx', ortOptions: { executionProviders: ['cpu'] } });
const { tracks, summary } = await vision.detectFrameRGBA(rgba, width, height);
```

Any other runtime (TF.js, TFLite, ncnn…): implement `InferenceRunner { run(input, size) }` and pass it as `runner`.

## Python

```bash
pip install ./python
python -m dinar_vision photo.jpg --model dinar.onnx --lang kab
```
```python
from dinar_vision import DinarDetector
det = DinarDetector("dinar.onnx")
dets = det.detect(rgb_array)            # [{class_id, score, box}]
print(det.describe(dets, "ar")["spoken"])
```

## Train the model

```bash
cd training && pip install -r requirements.txt
python make_data_yaml.py --dataset dataset     # data.yaml + CHECKLIST.md (variants to photograph)
# put photos in dataset/images/{train,val}, YOLO labels in dataset/labels/{train,val}
python validate_dataset.py --dataset dataset   # catches bad labels / missing classes
python train.py --data dataset/data.yaml       # yolov8n (phones) or --model yolov8s.pt
python export.py --weights runs/dinar/weights/best.pt --out ../demo/model   # dinar.onnx + model.json
```

Class order comes from `catalog/catalog.json`; `export.py` and `DinarVision.create` both refuse a model
whose class order differs. (`train.py`/`export.py` need `ultralytics`; they were not executed in the
build environment — everything else was.)

## Languages

| code | language | status |
|---|---|---|
| `ar` | العربية | names written per grammatical case; have a native reader check them |
| `fr`, `en` | Français, English | done |
| `kab` | Taqbaylit (Latin script) | **draft**: numerals taken from published Kabyle number lists; the words for *dinar* (`adinar`), *coin* (`tadrimt`), *banknote* (`tawriqt`) and the linking `n` are unverified |

Correct names at runtime without touching the model:

```js
import { overrideNames } from 'dinar-vision';
overrideNames('kab', 'coin_5', { short: '…', full: '…' });
```
or edit `catalog/catalog.json` and run `npm run gen`. Kabyle has no text-to-speech voice on most devices:
`speak()` stays silent for it unless you pass `{ fallback: 'fr' }` (or `'ar'`).

## Accuracy tips

- The tracker needs 3 consecutive frames to confirm an object, votes the class across frames and counts
  each physical object once, so a single misread frame does not change the total. Tune with `tracker: { minHits, maxMisses }`.
- Class-agnostic NMS is on (one object = one class). Raise `confThreshold` (default 0.45) for fewer false positives.
- 20/50/100 DA coins and the 10 DA coin look alike at a distance: collect close-ups and mixed piles.
- This detects *denominations*, not authenticity: it cannot tell a counterfeit from a real note.

## Other platforms

`catalog/catalog.json` is the language/class source of truth (class index = array position).
Export the same weights to the format you need (`yolo export model=best.pt format=tflite` for
Flutter/Android, `coreml` for iOS) and decode with the same YOLOv8 head logic as `src/detector.ts`.

## Layout

```
catalog/catalog.json      13 denominations, names ar/fr/en/kab, variants checklist
src/                      TypeScript library (detector, tracker, camera, speech, catalog)
python/dinar_vision/      Python runtime (same decoding, same catalog)
training/                 data.yaml, dataset validation, train, ONNX export
demo/index.html           camera demo
test/                     21 tests: npm test
```

Sources used for the denomination list: Bank of Algeria (new 2020–2023 series: 2000 DA note, 50/100/200/10 DA coins),
Wikipedia/Numista (circulating coins 5–200 DA, rare 1–2 DA), languagesandnumbers.com (Kabyle numerals).
