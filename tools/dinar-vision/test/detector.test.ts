import test from 'node:test';
import assert from 'node:assert/strict';
import { computeLetterbox, preprocessRGBA, decodeYolo, detectLayout, nms, iou, DinarDetector } from '../src/detector.js';
import { CLASS_IDS } from '../src/catalog.js';
import { yoloChannelsFirst, yoloRows, solidRGBA } from './helpers.js';

const NC = CLASS_IDS.length;
const idx = (id: string) => CLASS_IDS.indexOf(id);

test('computeLetterbox: 1280x720 into 640', () => {
  const lb = computeLetterbox(1280, 720, 640);
  assert.equal(lb.scale, 0.5);
  assert.equal(lb.newW, 640);
  assert.equal(lb.newH, 360);
  assert.equal(lb.padX, 0);
  assert.equal(lb.padY, 140);
});

test('preprocessRGBA: colours land in the right channels, padding is grey', () => {
  const rgba = solidRGBA(100, 50, [255, 0, 128]);
  const { tensor, letterbox } = preprocessRGBA(rgba, 100, 50, 64);
  const plane = 64 * 64;
  assert.equal(letterbox.padY, 16);
  const centre = 32 * 64 + 32;
  assert.ok(Math.abs(tensor[centre] - 1) < 1e-6);
  assert.ok(Math.abs(tensor[plane + centre] - 0) < 1e-6);
  assert.ok(Math.abs(tensor[2 * plane + centre] - 128 / 255) < 1e-6);
  assert.ok(Math.abs(tensor[0] - 114 / 255) < 1e-6); // top-left is padding
});

test('detectLayout recognises the three YOLO layouts', () => {
  assert.equal(detectLayout([1, 4 + NC, 8400], NC), 'channels-first');
  assert.equal(detectLayout([1, 8400, 4 + NC], NC), 'rows');
  assert.equal(detectLayout([1, 300, 6], NC), 'end2end');
  assert.throws(() => detectLayout([1, 7, 9], NC));
});

test('decodeYolo (channels-first and rows agree) maps boxes back to source pixels', () => {
  // source 1280x720 -> 640 letterbox: scale .5, padY 140
  const lb = computeLetterbox(1280, 720, 640);
  // object in model space: centre (320,320) size 100x60  => source centre (640,360) size 200x120
  const objs = [{ cx: 320, cy: 320, w: 100, h: 60, cls: idx('note_500'), score: 0.9 }];
  for (const out of [yoloChannelsFirst(objs), yoloRows(objs)]) {
    const d = decodeYolo(out.data, out.dims, NC, lb, 1280, 720, 0.45, CLASS_IDS);
    assert.equal(d.length, 1);
    assert.equal(d[0].classId, 'note_500');
    assert.ok(Math.abs(d[0].box.x - 540) < 1e-3, String(d[0].box.x));
    assert.ok(Math.abs(d[0].box.y - 300) < 1e-3);
    assert.ok(Math.abs(d[0].box.w - 200) < 1e-3);
    assert.ok(Math.abs(d[0].box.h - 120) < 1e-3);
  }
});

test('decodeYolo supports end-to-end [N,6] output', () => {
  const lb = computeLetterbox(640, 640, 640);
  const data = new Float32Array([100, 100, 200, 200, 0.8, idx('coin_20'), 0, 0, 0, 0, 0.1, 0]);
  const d = decodeYolo(data, [1, 2, 6], NC, lb, 640, 640, 0.45, CLASS_IDS);
  assert.equal(d.length, 1);
  assert.equal(d[0].classId, 'coin_20');
  assert.deepEqual([d[0].box.x, d[0].box.w], [100, 100]);
});

test('NMS: class-agnostic removes a duplicate with a different class', () => {
  const a = { classIndex: 1, classId: 'coin_2', score: 0.9, box: { x: 0, y: 0, w: 100, h: 100 } };
  const b = { classIndex: 2, classId: 'coin_5', score: 0.6, box: { x: 5, y: 5, w: 100, h: 100 } };
  assert.equal(nms([a, b], 0.5, true, 10).length, 1);
  assert.equal(nms([a, b], 0.5, false, 10).length, 2);
  assert.ok(iou(a.box, b.box) > 0.8);
});

test('DinarDetector end to end with a fake runner: conf filter + two objects', async () => {
  const objs = [
    { cx: 200, cy: 320, w: 160, h: 160, cls: idx('coin_50'), score: 0.88 },
    { cx: 480, cy: 320, w: 120, h: 200, cls: idx('note_1000'), score: 0.95 },
    { cx: 320, cy: 100, w: 50, h: 50, cls: idx('coin_5'), score: 0.2 }, // below threshold
  ];
  const det = new DinarDetector({ run: async () => yoloChannelsFirst(objs) });
  const out = await det.detectRGBA(solidRGBA(640, 480, [10, 20, 30]), 640, 480);
  assert.deepEqual(out.map((o) => o.classId), ['note_1000', 'coin_50']); // sorted by score
  // 640x480 -> scale 1, padY 80. Model (200,320) -> source (200,240)
  const coin = out[1].box;
  assert.ok(Math.abs(coin.x + coin.w / 2 - 200) < 1e-3);
  assert.ok(Math.abs(coin.y + coin.h / 2 - 240) < 1e-3);
});
