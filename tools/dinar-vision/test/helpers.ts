import { CLASS_IDS } from '../src/catalog.js';

export interface FakeObj { cx: number; cy: number; w: number; h: number; cls: number; score: number }

/** Build a YOLOv8-style channels-first output [1, 4+nc, N] in letterboxed (model) coordinates. */
export function yoloChannelsFirst(objs: FakeObj[], N = 8400) {
  const nc = CLASS_IDS.length;
  const data = new Float32Array((4 + nc) * N);
  objs.forEach((o, i) => {
    data[0 * N + i] = o.cx; data[1 * N + i] = o.cy; data[2 * N + i] = o.w; data[3 * N + i] = o.h;
    data[(4 + o.cls) * N + i] = o.score;
  });
  return { data, dims: [1, 4 + nc, N] };
}

/** Same objects as rows [1, N, 4+nc]. */
export function yoloRows(objs: FakeObj[], N = 8400) {
  const nc = CLASS_IDS.length;
  const stride = 4 + nc;
  const data = new Float32Array(N * stride);
  objs.forEach((o, i) => {
    const b = i * stride;
    data[b] = o.cx; data[b + 1] = o.cy; data[b + 2] = o.w; data[b + 3] = o.h;
    data[b + 4 + o.cls] = o.score;
  });
  return { data, dims: [1, N, stride] };
}

export function solidRGBA(w: number, h: number, rgb: [number, number, number]) {
  const a = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) { a[i * 4] = rgb[0]; a[i * 4 + 1] = rgb[1]; a[i * 4 + 2] = rgb[2]; a[i * 4 + 3] = 255; }
  return a;
}
