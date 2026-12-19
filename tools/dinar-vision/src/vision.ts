import { DinarDetector, type DetectorOptions, type InferenceRunner } from './detector.js';
import { TemporalTracker, type TrackerOptions } from './tracker.js';
import { createOrtRunner, type OrtLike, type OrtRunnerOptions } from './runner.js';
import { summarize, CLASS_IDS } from './catalog.js';
import { preprocessSource, type FrameSource, CameraSession, type CameraOptions } from './camera.js';
import { speak, type SpeakOptions } from './speech.js';
import type { Detection, Lang, Summary, Track } from './types.js';

export interface ModelMeta {
  imgsz?: number;
  /** Class ids in model order. If present it must equal the catalog order. */
  classes?: string[];
}

export interface CreateOptions extends DetectorOptions {
  /** Provide EITHER a ready runner... */
  runner?: InferenceRunner;
  /** ...OR onnxruntime + model URL/bytes. */
  ort?: OrtLike;
  model?: string | Uint8Array | ArrayBuffer;
  ortOptions?: OrtRunnerOptions;
  /** Optional model.json written by training/export.py. Validates class order. */
  meta?: ModelMeta;
  lang?: Lang;
  tracker?: TrackerOptions;
}

/**
 * High-level entry point.
 *
 *   const vision = await DinarVision.create({ ort, model: '/model/dinar.onnx', lang: 'fr' });
 *   const dets = await vision.detectImage(imgElement);        // one photo
 *   const session = vision.startCamera(videoEl, { onFrame }); // live camera
 */
export class DinarVision {
  lang: Lang;
  readonly detector: DinarDetector;
  private tracker: TemporalTracker;

  private constructor(detector: DinarDetector, lang: Lang, tracker: TemporalTracker) {
    this.detector = detector;
    this.lang = lang;
    this.tracker = tracker;
  }

  static async create(opts: CreateOptions): Promise<DinarVision> {
    if (opts.meta?.classes) {
      const same = opts.meta.classes.length === CLASS_IDS.length && opts.meta.classes.every((c, i) => c === CLASS_IDS[i]);
      if (!same) {
        throw new Error(
          'Model class order differs from the catalog. Re-export the model with training/export.py or pass the matching catalog version.\n' +
          `model: ${opts.meta.classes.join(',')}\ncatalog: ${CLASS_IDS.join(',')}`,
        );
      }
    }
    let runner = opts.runner;
    if (!runner) {
      if (!opts.ort || !opts.model) throw new Error('Pass `runner`, or both `ort` and `model`.');
      runner = await createOrtRunner(opts.ort, opts.model, opts.ortOptions);
    }
    const detector = new DinarDetector(runner, { ...opts, imgsz: opts.imgsz ?? opts.meta?.imgsz });
    return new DinarVision(detector, opts.lang ?? 'fr', new TemporalTracker(opts.tracker));
  }

  /** Single-image detection (no tracking). Works with <img>, <video>, <canvas>, ImageBitmap. */
  async detectImage(src: FrameSource): Promise<Detection[]> {
    const p = preprocessSource(src, this.detector.imgsz);
    return this.detector.detectPrepared(p.tensor, p.letterbox, p.width, p.height);
  }

  /** Single raw RGBA frame (Node, React Native, workers). */
  detectRGBA(rgba: Uint8Array | Uint8ClampedArray, w: number, h: number): Promise<Detection[]> {
    return this.detector.detectRGBA(rgba, w, h);
  }

  /** Video frame: detect + stabilise over time + summarise in the current language. */
  async detectFrame(src: FrameSource) {
    const detections = await this.detectImage(src);
    return this.stabilise(detections);
  }

  /** Same as detectFrame for raw RGBA input. */
  async detectFrameRGBA(rgba: Uint8Array | Uint8ClampedArray, w: number, h: number) {
    return this.stabilise(await this.detectRGBA(rgba, w, h));
  }

  /** Feed detections from any source into the tracker. */
  stabilise(detections: Detection[]): { detections: Detection[]; tracks: Track[]; summary: Summary } {
    const tracks = this.tracker.update(detections, this.detector.classIds);
    return { detections, tracks, summary: this.describe(tracks.map((t) => t.classId)) };
  }

  /** Totals and names for a list of class ids (or detections/tracks) in a language. */
  describe(items: Array<string | { classId: string }>, lang: Lang = this.lang): Summary {
    return summarize(items.map((i) => (typeof i === 'string' ? i : i.classId)), lang);
  }

  resetTracking(): void {
    this.tracker.reset();
  }

  startCamera(video: HTMLVideoElement, opts: CameraOptions): CameraSession {
    const s = new CameraSession(this, video, opts);
    void s.start().catch((e) => opts.onError?.(e));
    return s;
  }

  speak(text: string, opts?: SpeakOptions): Promise<boolean> {
    return speak(text, this.lang, opts);
  }
}
