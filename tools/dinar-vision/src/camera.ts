import type { Detection, Lang, Track, Summary } from './types.js';
import { computeLetterbox, rgbaToChw } from './detector.js';
import type { DinarVision } from './vision.js';
import { nameOf } from './catalog.js';

export type FrameSource = HTMLVideoElement | HTMLImageElement | HTMLCanvasElement | ImageBitmap;

function dims(src: FrameSource): [number, number] {
  const s = src as any;
  return [s.videoWidth || s.naturalWidth || s.width, s.videoHeight || s.naturalHeight || s.height];
}

let scratch: HTMLCanvasElement | OffscreenCanvas | null = null;

/** Browser fast path: draw the frame letterboxed into an imgsz x imgsz canvas and read it back as a tensor. */
export function preprocessSource(src: FrameSource, size: number) {
  const [sw, sh] = dims(src);
  if (!sw || !sh) throw new Error('Frame source has no size yet (video not ready?)');
  if (!scratch || (scratch as any).width !== size) {
    scratch = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(size, size) : Object.assign(document.createElement('canvas'), { width: size, height: size });
  }
  const ctx = scratch.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
  const lb = computeLetterbox(sw, sh, size);
  ctx.fillStyle = 'rgb(114,114,114)';
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(src as CanvasImageSource, lb.padX, lb.padY, lb.newW, lb.newH);
  const img = ctx.getImageData(0, 0, size, size);
  return { tensor: rgbaToChw(img.data, size), letterbox: lb, width: sw, height: sh };
}

export interface CameraFrame {
  detections: Detection[];
  tracks: Track[];
  summary: Summary;
  /** Inference time in ms for this frame. */
  ms: number;
}

export interface CameraOptions {
  facingMode?: 'environment' | 'user';
  /** Minimum delay between inferences, in ms. Default 100 (~10 fps max). */
  intervalMs?: number;
  /** Ideal capture width. Default 1280. */
  width?: number;
  onFrame: (f: CameraFrame) => void;
  onError?: (e: unknown) => void;
}

/** Opens the camera, runs detection in a loop and reports stabilised results. */
export class CameraSession {
  private stream: MediaStream | null = null;
  private running = false;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(private vision: DinarVision, private video: HTMLVideoElement, private opts: CameraOptions) {}

  async start(): Promise<void> {
    if (this.running) return;
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera API unavailable (HTTPS or localhost is required).');
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: this.opts.facingMode ?? 'environment' }, width: { ideal: this.opts.width ?? 1280 } },
    });
    this.video.srcObject = this.stream;
    this.video.playsInline = true;
    this.video.muted = true;
    await this.video.play();
    this.running = true;
    this.vision.resetTracking();
    this.loop();
  }

  stop(): void {
    this.running = false;
    if (this.timer) clearTimeout(this.timer);
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.video.srcObject = null;
  }

  private loop = async () => {
    if (!this.running) return;
    const t0 = performance.now();
    try {
      if (this.video.readyState >= 2) {
        const r = await this.vision.detectFrame(this.video);
        this.opts.onFrame({ ...r, ms: performance.now() - t0 });
      }
    } catch (e) {
      this.opts.onError?.(e);
    }
    const wait = Math.max(0, (this.opts.intervalMs ?? 100) - (performance.now() - t0));
    this.timer = setTimeout(this.loop, wait);
  };
}

/** Draw boxes + labels over a canvas that has the same size as the video's native resolution. */
export function drawOverlay(canvas: HTMLCanvasElement, tracks: Track[], lang: Lang): void {
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const fs = Math.max(14, Math.round(canvas.width / 45));
  ctx.font = `600 ${fs}px system-ui, "Noto Naskh Arabic", sans-serif`;
  ctx.textBaseline = 'top';
  ctx.lineWidth = Math.max(2, fs / 6);
  for (const t of tracks) {
    const { x, y, w, h } = t.box;
    ctx.strokeStyle = '#18a558';
    ctx.strokeRect(x, y, w, h);
    const label = `${nameOf(t.classId, lang, 'short')}  ${Math.round(t.score * 100)}%`;
    const tw = ctx.measureText(label).width + 12;
    ctx.fillStyle = '#18a558';
    ctx.fillRect(x, Math.max(0, y - fs - 8), tw, fs + 8);
    ctx.fillStyle = '#fff';
    ctx.direction = lang === 'ar' ? 'rtl' : 'ltr';
    ctx.fillText(label, lang === 'ar' ? x + tw - 6 : x + 6, Math.max(0, y - fs - 8) + 4);
  }
}
