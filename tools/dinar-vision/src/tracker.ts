import type { Box, Detection, Track } from './types.js';
import { iou } from './detector.js';

export interface TrackerOptions {
  /** Minimum IoU to match a detection to an existing track. Default 0.3. */
  matchIou?: number;
  /** Frames an object must be seen before it is confirmed. Default 3. */
  minHits?: number;
  /** Frames a track survives without a match. Default 8. */
  maxMisses?: number;
  /** A confirmed track that was not seen in the last N frames is not counted as "visible". Default 2. */
  visibleGrace?: number;
  /** Box smoothing, 0..1 (1 = no smoothing). Default 0.6. */
  boxAlpha?: number;
}

interface Internal {
  id: number;
  box: Box;
  votes: Map<number, { sum: number; n: number }>;
  hits: number;
  misses: number;
}

/**
 * Greedy IoU tracker with per-track class voting.
 * A single frame can misread a 50 DA as a 20 DA; voting over several frames
 * and counting each *physical object once* makes the total stable.
 */
export class TemporalTracker {
  private tracks: Internal[] = [];
  private nextId = 1;
  private o: Required<TrackerOptions>;

  constructor(opts: TrackerOptions = {}) {
    this.o = {
      matchIou: opts.matchIou ?? 0.3,
      minHits: opts.minHits ?? 3,
      maxMisses: opts.maxMisses ?? 8,
      visibleGrace: opts.visibleGrace ?? 2,
      boxAlpha: opts.boxAlpha ?? 0.6,
    };
  }

  reset(): void {
    this.tracks = [];
    this.nextId = 1;
  }

  /** Feed one frame of detections. Returns the confirmed, currently visible tracks. */
  update(dets: Detection[], classIds: readonly string[]): Track[] {
    // greedy matching by descending IoU (class-agnostic: class flicker must not spawn new objects)
    const pairs: { t: number; d: number; v: number }[] = [];
    this.tracks.forEach((t, ti) =>
      dets.forEach((d, di) => {
        const v = iou(t.box, d.box);
        if (v >= this.o.matchIou) pairs.push({ t: ti, d: di, v });
      }),
    );
    pairs.sort((a, b) => b.v - a.v);
    const usedT = new Set<number>(), usedD = new Set<number>();
    for (const p of pairs) {
      if (usedT.has(p.t) || usedD.has(p.d)) continue;
      usedT.add(p.t);
      usedD.add(p.d);
      const t = this.tracks[p.t], d = dets[p.d];
      const a = this.o.boxAlpha;
      t.box = {
        x: t.box.x + a * (d.box.x - t.box.x),
        y: t.box.y + a * (d.box.y - t.box.y),
        w: t.box.w + a * (d.box.w - t.box.w),
        h: t.box.h + a * (d.box.h - t.box.h),
      };
      const v = t.votes.get(d.classIndex) ?? { sum: 0, n: 0 };
      v.sum += d.score;
      v.n += 1;
      t.votes.set(d.classIndex, v);
      t.hits += 1;
      t.misses = 0;
    }
    this.tracks.forEach((t, ti) => {
      if (!usedT.has(ti)) t.misses += 1;
    });
    dets.forEach((d, di) => {
      if (usedD.has(di)) return;
      this.tracks.push({
        id: this.nextId++,
        box: { ...d.box },
        votes: new Map([[d.classIndex, { sum: d.score, n: 1 }]]),
        hits: 1,
        misses: 0,
      });
    });
    this.tracks = this.tracks.filter((t) => t.misses <= this.o.maxMisses);

    return this.tracks
      .filter((t) => t.hits >= this.o.minHits && t.misses <= this.o.visibleGrace)
      .map((t) => this.toTrack(t, classIds));
  }

  private toTrack(t: Internal, classIds: readonly string[]): Track {
    // class = highest accumulated score; reported score = its mean confidence
    let bestIdx = -1, bestSum = -1;
    for (const [idx, v] of t.votes) {
      if (v.sum > bestSum) {
        bestSum = v.sum;
        bestIdx = idx;
      }
    }
    const v = t.votes.get(bestIdx)!;
    return {
      id: t.id,
      classIndex: bestIdx,
      classId: classIds[bestIdx],
      score: v.sum / v.n,
      box: t.box,
      hits: t.hits,
      misses: t.misses,
      confirmed: true,
    };
  }
}
