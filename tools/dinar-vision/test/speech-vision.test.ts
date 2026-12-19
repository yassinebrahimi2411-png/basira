import test from 'node:test';
import assert from 'node:assert/strict';
import { selectVoice } from '../src/speech.js';
import { DinarVision } from '../src/vision.js';
import { CLASS_IDS } from '../src/catalog.js';
import { yoloChannelsFirst, solidRGBA } from './helpers.js';

test('selectVoice prefers exact tag then language prefix; Kabyle has none', () => {
  const voices = [{ lang: 'fr_FR' }, { lang: 'ar-SA' }, { lang: 'en-US' }];
  assert.equal(selectVoice(voices, 'fr')?.lang, 'fr_FR');
  assert.equal(selectVoice(voices, 'ar')?.lang, 'ar-SA');
  assert.equal(selectVoice(voices, 'kab'), undefined);
  assert.equal(selectVoice([{ lang: 'ar-DZ' }, { lang: 'ar-SA' }], 'ar')?.lang, 'ar-DZ');
});

test('DinarVision rejects a model whose class order differs from the catalog', async () => {
  await assert.rejects(
    DinarVision.create({ runner: { run: async () => ({ data: new Float32Array(1), dims: [1, 1, 1] }) }, meta: { classes: [...CLASS_IDS].reverse() } }),
    /class order differs/,
  );
});

test('DinarVision: 6 video frames -> stable total in each language', async () => {
  const i500 = CLASS_IDS.indexOf('note_500'), i50 = CLASS_IDS.indexOf('coin_50');
  let frame = 0;
  const runner = {
    run: async () => {
      frame++;
      // frame 3 misreads the coin once; everything else is correct
      const coinCls = frame === 3 ? CLASS_IDS.indexOf('coin_20') : i50;
      return yoloChannelsFirst([
        { cx: 200, cy: 320, w: 300, h: 160, cls: i500, score: 0.9 },
        { cx: 500, cy: 320, w: 90, h: 90, cls: coinCls, score: 0.8 },
      ]);
    },
  };
  const v = await DinarVision.create({ runner, lang: 'fr', meta: { classes: [...CLASS_IDS], imgsz: 640 } });
  const rgba = solidRGBA(640, 640, [90, 90, 90]);
  let r!: Awaited<ReturnType<typeof v.detectFrameRGBA>>;
  for (let i = 0; i < 6; i++) r = await v.detectFrameRGBA(rgba, 640, 640);
  assert.equal(r.tracks.length, 2);
  assert.equal(r.summary.total, 550);
  assert.equal(v.describe(r.tracks, 'ar').totalText, '550 د.ج');
  assert.equal(v.describe(r.tracks, 'en').totalText, '550 DA');
  assert.match(v.describe(r.tracks, 'kab').spoken, /^Meṛṛa: 550 idinaren n Lezzayer$/);
});
