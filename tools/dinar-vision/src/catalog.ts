import { CATALOG_DATA } from './catalog.data.js';
import type { Denomination, Lang, LocalizedName, Summary, Group } from './types.js';
import { LANGS } from './types.js';

/** All denominations in model class order (class index = position in this array). */
export const DENOMINATIONS: readonly Denomination[] = CATALOG_DATA.denominations;

/** Class ids in model class order. Training and runtime MUST use the same order. */
export const CLASS_IDS: readonly string[] = DENOMINATIONS.map((d) => d.id);

const byId = new Map(DENOMINATIONS.map((d) => [d.id, d] as const));

export function getDenomination(id: string): Denomination {
  const d = byId.get(id);
  if (!d) throw new Error(`Unknown denomination id: ${id}`);
  return d;
}

export function isLang(x: string): x is Lang {
  return (LANGS as readonly string[]).includes(x);
}

export function languageInfo(lang: Lang) {
  return CATALOG_DATA.languages[lang];
}

/** Correct or add names at runtime (e.g. after a native speaker reviewed the Kabyle). */
export function overrideNames(lang: Lang, id: string, names: Partial<LocalizedName>): void {
  const d = getDenomination(id);
  d.names[lang] = { ...d.names[lang], ...names };
}

export function nameOf(id: string, lang: Lang, form: 'short' | 'full' = 'full'): string {
  return getDenomination(id).names[lang][form];
}

export function currencySymbol(lang: Lang): string {
  return CATALOG_DATA.currency.symbol[lang];
}

/** 1500 -> "1 500" (fr/ar/kab) or "1,500" (en). Western digits unless `arabicDigits`. */
export function formatNumber(n: number, lang: Lang, arabicDigits = false): string {
  const sep = lang === 'en' ? ',' : ' ';
  let s = Math.trunc(Math.abs(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, sep);
  if (n < 0) s = '-' + s;
  if (arabicDigits) s = s.replace(/\d/g, (c) => String.fromCharCode(0x0660 + Number(c)));
  return s;
}

export function formatAmount(value: number, lang: Lang, arabicDigits = false): string {
  const num = formatNumber(value, lang, arabicDigits);
  return `${num} ${currencySymbol(lang)}`;
}

/** Build the totals/summary from a list of class ids (one entry per physical item). */
export function summarize(classIds: string[], lang: Lang, opts: { arabicDigits?: boolean } = {}): Summary {
  const counts = new Map<string, number>();
  for (const id of classIds) counts.set(id, (counts.get(id) ?? 0) + 1);

  const groups: Group[] = [...counts.entries()]
    .map(([id, count]) => {
      const d = getDenomination(id);
      return { id, count, value: d.value, kind: d.kind, label: d.names[lang].full };
    })
    .sort((a, b) => b.value - a.value || (a.kind === 'banknote' ? -1 : 1));

  const total = groups.reduce((s, g) => s + g.value * g.count, 0);
  const totalText = formatAmount(total, lang, opts.arabicDigits);
  const totalWord = CATALOG_DATA.currency.totalWord[lang];

  let spoken: string;
  if (groups.length === 0) {
    spoken = '';
  } else if (groups.length === 1 && groups[0].count === 1) {
    spoken = groups[0].label;
  } else {
    const unit = CATALOG_DATA.currency.unit[lang];
    spoken = `${totalWord}: ${formatNumber(total, lang, opts.arabicDigits)} ${unit}`;
  }
  return { lang, total, totalText, groups, spoken };
}
