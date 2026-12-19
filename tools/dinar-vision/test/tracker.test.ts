import test from 'node:test';
import assert from 'node:assert/strict';
import { TemporalTracker } from '../src/tracker.js';
import { CLASS_IDS } from '../src/catalog.js';
import type { Detection } from '../src/types.js';

const idx = (id: string) => CLASS_IDS.indexOf(id);
const det = (id: string, x: number, y: number, s = 0.8, w = 100, h = 100): Detection => ({
  classIndex: idx(id), classId: id, score: s, box: { x, y, w, h },
});

test('an object is confirmed only after minHits frames', () => {
  const t = new TemporalTracker({ minHits: 3 });
  assert.equal(t.update([det('coin_50', 0, 0)], CLASS_IDS).length, 0);
  assert.equal(t.update([det('coin_50', 1, 0)], CLASS_IDS).length, 0);
  assert.equal(t.update([det('coin_50', 2, 0)], CLASS_IDS).length, 1);
});

test('class flicker is voted away and the object is counted once', () => {
  const t = new TemporalTracker({ minHits: 3 });
  const seq = ['coin_50', 'coin_20', 'coin_50', 'coin_50', 'coin_20', 'coin_50'];
  let tracks: ReturnType<typeof t.update> = [];
  seq.forEach((c, i) => (tracks = t.update([det(c, i, 0, c === 'coin_50' ? 0.9 : 0.5)], CLASS_IDS)));
  assert.equal(tracks.length, 1);
  assert.equal(tracks[0].classId, 'coin_50');
});

test('two separate objects stay two tracks while moving', () => {
  const t = new TemporalTracker({ minHits: 2 });
  let tracks: ReturnType<typeof t.update> = [];
  for (let i = 0; i < 5; i++) {
    tracks = t.update([det('note_500', 10 + i * 3, 10, 0.9, 300, 150), det('coin_100', 500 - i * 3, 400, 0.85, 80, 80)], CLASS_IDS);
  }
  assert.equal(tracks.length, 2);
  assert.deepEqual(tracks.map((x) => x.classId).sort(), ['coin_100', 'note_500']);
  assert.equal(new Set(tracks.map((x) => x.id)).size, 2);
});

test('an object that leaves the scene stops being counted, then is forgotten', () => {
  const t = new TemporalTracker({ minHits: 2, visibleGrace: 1, maxMisses: 3 });
  t.update([det('coin_10', 0, 0)], CLASS_IDS);
  assert.equal(t.update([det('coin_10', 0, 0)], CLASS_IDS).length, 1);
  assert.equal(t.update([], CLASS_IDS).length, 1);  // grace
  assert.equal(t.update([], CLASS_IDS).length, 0);  // gone from the visible set
  t.update([], CLASS_IDS); t.update([], CLASS_IDS);
  // forgotten: reappearing starts a new track that needs to be confirmed again
  assert.equal(t.update([det('coin_10', 0, 0)], CLASS_IDS).length, 0);
});
