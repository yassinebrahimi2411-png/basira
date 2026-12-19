/** Languages supported by the library. `kab` = Kabyle (Taqbaylit, Tamazight family). */
export type Lang = 'ar' | 'fr' | 'en' | 'kab';
export const LANGS: readonly Lang[] = ['ar', 'fr', 'en', 'kab'];

export type Kind = 'coin' | 'banknote';

export interface LocalizedName {
  /** Short spoken/printed label, e.g. "500 dinars". */
  short: string;
  /** Full label including the object kind, e.g. "500-dinar banknote". */
  full: string;
}

export interface Denomination {
  /** Stable class id, e.g. "coin_50" or "note_2000". Also the training label. */
  id: string;
  kind: Kind;
  /** Face value in DA. */
  value: number;
  bimetallic: boolean;
  circulation: 'common' | 'rare';
  names: Record<Lang, LocalizedName>;
  /** Known designs/series: a checklist for collecting training data. */
  variants: string[];
}

export interface CatalogData {
  schemaVersion: number;
  currency: {
    code: string;
    symbol: Record<Lang, string>;
    unit: Record<Lang, string>;
    totalWord: Record<Lang, string>;
  };
  languages: Record<Lang, { name: string; dir: 'ltr' | 'rtl'; status: string; note?: string }>;
  denominations: Denomination[];
}

/** Axis-aligned box in source-image pixels. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Detection {
  /** Index in the model output / catalog order. */
  classIndex: number;
  classId: string;
  score: number;
  box: Box;
}

export interface Track {
  id: number;
  classId: string;
  classIndex: number;
  /** Mean score of the winning class over the track's lifetime. */
  score: number;
  box: Box;
  hits: number;
  misses: number;
  confirmed: boolean;
}

export interface Group {
  id: string;
  count: number;
  value: number;
  kind: Kind;
  label: string;
}

export interface Summary {
  lang: Lang;
  /** Sum of face values in DA. */
  total: number;
  /** e.g. "750 DA" / "750 د.ج" */
  totalText: string;
  groups: Group[];
  /** Sentence suited for text-to-speech. */
  spoken: string;
}
