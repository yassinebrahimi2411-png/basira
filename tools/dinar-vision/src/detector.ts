import type { Box, Detection } from './types.js';
import { CLASS_IDS } from './catalog.js';

/** What a model runtime must provide. Implement it for onnxruntime-web / -node / -react-native, TF.js, etc. */
export interface InferenceRunner {
  /** `input` is float32 CHW RGB in [0,1], shape [1,3,size,size]. */
  run(input: Float32Array, size: number): Promise<{ data: Float32Array; dims: number[] }>;
}

export interface DetectorOptions {
  /** Square model input size (must match the exported model). Default 640. */
  imgsz?: number;
  /** Minimum class score. Default 0.45. */
  confThreshold?: number;
  /** NMS IoU threshold. Default 0.5. */
  iouThreshold?: number;
  /** Class-agnostic NMS: a physical object has only one class. Default true. */
  agnosticNms?: boolean;
  /** Max detections per frame. Default 50. */
  maxDetections?: number;
  /** Class ids in model order. Default: catalog order. */
  classIds?: readonly string[];
}

export interface Letterbox {
  scale: number;
  padX: number;
  padY: number;
  newW: number;
  newH: number;
}

/** Geometry of resizing sw x sh into a size x size square keeping the aspect ratio (centered padding). */
export function computeLetterbox(sw: number, sh: number, size: number): Letterbox {
  const scale = Math.min(size / sw, size / sh);
  const newW = Math.round(sw * scale);
  const newH = Math.round(sh * scale);
  return { scale, padX: Math.floor((size - newW) / 2), padY: Math.floor((size - newH) / 2), newW, newH };
}

/** RGBA (any size) -> letterboxed float32 CHW RGB tensor. Pure JS bilinear resize: works in Node, RN, workers. */
export function preprocessRGBA(rgba: Uint8Array | Uint8ClampedArray, sw: number, sh: number, size: number) {
  const lb = computeLetterbox(sw, sh, size);
  const plane = size * size;
  const out = new Float32Array(3 * plane).fill(114 / 255);
  const { scale, padX, padY, newW, newH } = lb;
  for (let y = 0; y < newH; y++) {
    const fy = Math.min(Math.max((y + 0.5) / scale - 0.5, 0), sh - 1);
    const y0 = Math.floor(fy), y1 = Math.min(y0 + 1, sh - 1), wy = fy - y0;
    for (let x = 0; x < newW; x++) {
      const fx = Math.min(Math.max((x + 0.5) / scale - 0.5, 0), sw - 1);
      const x0 = Math.floor(fx), x1 = Math.min(x0 + 1, sw - 1), wx = fx - x0;
      const i00 = (y0 * sw + x0) * 4, i01 = (y0 * sw + x1) * 4;
      const i10 = (y1 * sw + x0) * 4, i11 = (y1 * sw + x1) * 4;
      const o = (y + padY) * size + (x + padX);
      for (let c = 0; c < 3; c++) {
        const top = rgba[i00 + c] * (1 - wx) + rgba[i01 + c] * wx;
        const bot = rgba[i10 + c] * (1 - wx) + rgba[i11 + c] * wx;
        out[c * plane + o] = (top * (1 - wy) + bot * wy) / 255;
      }
    }
  }
  return { tensor: out, letterbox: lb };
}

/** Already-letterboxed RGBA (size x size, e.g. drawn on a canvas) -> CHW float tensor. */
export function rgbaToChw(rgba: Uint8Array | Uint8ClampedArray, size: number): Float32Array {
  const plane = size * size;
  const out = new Float32Array(3 * plane);
  for (let i = 0; i < plane; i++) {
    out[i] = rgba[i * 4] / 255;
    out[plane + i] = rgba[i * 4 + 1] / 255;
    out[2 * plane + i] = rgba[i * 4 + 2] / 255;
  }
  return out;
}

export function iou(a: Box, b: Box): number {
  const x1 = Math.max(a.x, b.x), y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.w, b.x + b.w), y2 = Math.min(a.y + a.h, b.y + b.h);
  const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  const union = a.w * a.h + b.w * b.h - inter;
  return union <= 0 ? 0 : inter / union;
}

export function nms(dets: Detection[], iouThreshold: number, agnostic: boolean, max: number): Detection[] {
  const sorted = [...dets].sort((a, b) => b.score - a.score);
  const keep: Detection[] = [];
  for (const d of sorted) {
    let ok = true;
    for (const k of keep) {
      if ((agnostic || k.classIndex === d.classIndex) && iou(k.box, d.box) > iouThreshold) {
        ok = false;
        break;
      }
    }
    if (ok) {
      keep.push(d);
      if (keep.length >= max) break;
    }
  }
  return keep;
}

export type OutputLayout = 'channels-first' | 'rows' | 'end2end';

/** Work out the YOLO output layout from its dims. */
export function detectLayout(dims: number[], numClasses: number): OutputLayout {
  const d = dims.filter((_, i) => !(i === 0 && dims[0] === 1));
  // d is now 2-D: [a, b]
  const [a, b] = d.length === 2 ? d : [dims[dims.length - 2], dims[dims.length - 1]];
  if (b === 6 && a !== 4 + numClasses) return 'end2end'; // [N,6] = x1,y1,x2,y2,score,class
  if (a === 4 + numClasses) return 'channels-first'; // YOLOv8/11 ONNX: [4+nc, N]
  if (b === 4 + numClasses) return 'rows'; // [N, 4+nc]
  throw new Error(`Unexpected model output dims [${dims.join(',')}] for ${numClasses} classes`);
}

/** Decode raw YOLO output into detections in source-image pixels (before NMS for v8 layouts). */
export function decodeYolo(
  data: Float32Array,
  dims: number[],
  numClasses: number,
  lb: Letterbox,
  srcW: number,
  srcH: number,
  confThreshold: number,
  classIds: readonly string[],
): Detection[] {
  const layout = detectLayout(dims, numClasses);
  const res: Detection[] = [];
  const toBox = (x1: number, y1: number, x2: number, y2: number): Box => {
    const bx1 = Math.max(0, Math.min(srcW, (x1 - lb.padX) / lb.scale));
    const by1 = Math.max(0, Math.min(srcH, (y1 - lb.padY) / lb.scale));
    const bx2 = Math.max(0, Math.min(srcW, (x2 - lb.padX) / lb.scale));
    const by2 = Math.max(0, Math.min(srcH, (y2 - lb.padY) / lb.scale));
    return { x: bx1, y: by1, w: bx2 - bx1, h: by2 - by1 };
  };

  if (layout === 'end2end') {
    const n = data.length / 6;
    for (let i = 0; i < n; i++) {
      const o = i * 6;
      const score = data[o + 4];
      const ci = Math.round(data[o + 5]);
      if (score < confThreshold || ci < 0 || ci >= numClasses) continue;
      res.push({ classIndex: ci, classId: classIds[ci], score, box: toBox(data[o], data[o + 1], data[o + 2], data[o + 3]) });
    }
    return res;
  }

  const stride = 4 + numClasses;
  const n = data.length / stride;
  const at = layout === 'channels-first' ? (i: number, c: number) => data[c * n + i] : (i: number, c: number) => data[i * stride + c];
  for (let i = 0; i < n; i++) {
    let best = -1, bestScore = confThreshold;
    for (let c = 0; c < numClasses; c++) {
      const s = at(i, 4 + c);
      if (s >= bestScore) {
        bestScore = s;
        best = c;
      }
    }
    if (best < 0) continue;
    const cx = at(i, 0), cy = at(i, 1), w = at(i, 2), h = at(i, 3);
    res.push({ classIndex: best, classId: classIds[best], score: bestScore, box: toBox(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2) });
  }
  return res;
}

export class DinarDetector {
  readonly imgsz: number;
  readonly classIds: readonly string[];
  private conf: number;
  private iouThr: number;
  private agnostic: boolean;
  private maxDet: number;

  constructor(private runner: InferenceRunner, opts: DetectorOptions = {}) {
    this.imgsz = opts.imgsz ?? 640;
    this.conf = opts.confThreshold ?? 0.45;
    this.iouThr = opts.iouThreshold ?? 0.5;
    this.agnostic = opts.agnosticNms ?? true;
    this.maxDet = opts.maxDetections ?? 50;
    this.classIds = opts.classIds ?? CLASS_IDS;
  }

  /** Detect on a raw RGBA frame of any size. */
  async detectRGBA(rgba: Uint8Array | Uint8ClampedArray, w: number, h: number): Promise<Detection[]> {
    if (rgba.length < w * h * 4) throw new Error('RGBA buffer smaller than w*h*4');
    const { tensor, letterbox } = preprocessRGBA(rgba, w, h, this.imgsz);
    return this.infer(tensor, letterbox, w, h);
  }

  /** Detect on a frame already letterboxed to imgsz x imgsz (browser canvas fast path). */
  async detectPrepared(tensor: Float32Array, letterbox: Letterbox, srcW: number, srcH: number): Promise<Detection[]> {
    return this.infer(tensor, letterbox, srcW, srcH);
  }

  private async infer(tensor: Float32Array, lb: Letterbox, w: number, h: number): Promise<Detection[]> {
    const { data, dims } = await this.runner.run(tensor, this.imgsz);
    const raw = decodeYolo(data, dims, this.classIds.length, lb, w, h, this.conf, this.classIds);
    return nms(raw, this.iouThr, this.agnostic, this.maxDet);
  }
}
