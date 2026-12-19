import test from 'node:test';
import assert from 'node:assert/strict';
import { DENOMINATIONS, CLASS_IDS, summarize, formatNumber, formatAmount, nameOf, overrideNames, getDenomination } from '../src/catalog.js';
import { LANGS } from '../src/types.js';

test('13 denominations, unique ids, id matches kind and value', () => {
  assert.equal(DENOMINATIONS.length, 13);
  assert.equal(new Set(CLASS_IDS).size, 13);
  for (const d of DENOMINATIONS) {
    assert.equal(d.id, `${d.kind === 'coin' ? 'coin' : 'note'}_${d.value}`);
  }
  const coins = DENOMINATIONS.filter((d) => d.kind === 'coin').map((d) => d.value);
  const notes = DENOMINATIONS.filter((d) => d.kind === 'banknote').map((d) => d.value);
  assert.deepEqual(coins, [1, 2, 5, 10, 20, 50, 100, 200]);
  assert.deepEqual(notes, [100, 200, 500, 1000, 2000]);
});

test('every denomination is named in ar, fr, en, kab (short + full)', () => {
  for (const d of DENOMINATIONS) {
    for (const l of LANGS) {
      assert.ok(d.names[l].short.trim().length > 0, `${d.id}/${l}/short`);
      assert.ok(d.names[l].full.trim().length > 0, `${d.id}/${l}/full`);
    }
    assert.match(d.names.ar.full, /[؀-ۿ]/);
    assert.ok(d.variants.length > 0);
  }
});

test('Latin-script names carry the numeral (digits for fr/en, Kabyle numeral for kab)', () => {
  const kabNumerals: Record<number, string> = {
    1: 'yiwen', 2: 'sin', 5: 'xemsa', 10: 'ɛecṛa', 20: 'ɛecrin', 50: 'xemsin', 100: 'mya', 200: 'mitin',
    500: 'xems-mya', 1000: 'alef', 2000: 'juǧ alaf',
  };
  for (const d of DENOMINATIONS) {
    assert.ok(d.names.fr.short.startsWith(String(d.value)), d.id);
    assert.ok(d.names.en.short.startsWith(String(d.value)), d.id);
    assert.ok(d.names.kab.short.startsWith(kabNumerals[d.value]), `${d.id}: ${d.names.kab.short}`);
  }
});

test('summarize: totals, grouping, ordering and speech', () => {
  const s = summarize(['note_500', 'note_500', 'coin_50', 'note_2000'], 'fr');
  assert.equal(s.total, 3050);
  assert.deepEqual(s.groups.map((g) => [g.id, g.count]), [['note_2000', 1], ['note_500', 2], ['coin_50', 1]]);
  assert.equal(s.totalText, '3 050 DA');
  assert.match(s.spoken, /^Total: 3 050 dinars algériens$/);
  assert.equal(summarize(['coin_100'], 'en').spoken, '100-dinar coin');
  assert.equal(summarize([], 'ar').total, 0);
  assert.equal(summarize([], 'ar').spoken, '');
});

test('same face value, different kind stays distinct (100 DA coin vs note)', () => {
  const s = summarize(['coin_100', 'note_100'], 'en');
  assert.equal(s.total, 200);
  assert.equal(s.groups.length, 2);
});

test('number formatting', () => {
  assert.equal(formatNumber(1234567, 'en'), '1,234,567');
  assert.equal(formatNumber(1500, 'fr'), '1 500');
  assert.equal(formatNumber(250, 'ar', true), '٢٥٠');
  assert.equal(formatAmount(750, 'ar'), '750 د.ج');
});

test('overrideNames lets a reviewer fix a Kabyle label', () => {
  const before = nameOf('coin_5', 'kab', 'short');
  overrideNames('kab', 'coin_5', { short: 'xemsa n idinaren' });
  assert.equal(getDenomination('coin_5').names.kab.short, 'xemsa n idinaren');
  overrideNames('kab', 'coin_5', { short: before });
});
