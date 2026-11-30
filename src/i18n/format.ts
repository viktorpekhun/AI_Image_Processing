export type Locale = 'en' | 'uk';

export const LOCALES: readonly Locale[] = ['en', 'uk'];

const BCP47: Record<Locale, string> = { en: 'en-US', uk: 'uk-UA' };

export interface Units {
  ms: string;
  s: string;
  min: string;
  B: string;
  KB: string;
  MB: string;
}

export interface PluralForms {
  one: string;
  few?: string;
  many?: string;
  other: string;
}

/** Locale-aware formatting. "—" stands for a missing or undefined value. */
export interface Fmt {
  locale: Locale;
  int(n: number): string;
  /** Fixed number of decimals, e.g. num(0.3, 3) -> "0.300" / "0,300". */
  num(v: number | null | undefined, digits?: number): string;
  /** Up to 6 decimals, no trailing zeros, e.g. 0.001 -> "0.001" / "0,001". */
  dec(v: number): string;
  /** Scientific notation for very small values, e.g. 6.0E-3 / 6,0E-3. */
  sci(v: number): string;
  pct(v: number | null | undefined, digits?: number): string;
  duration(ms: number | null | undefined): string;
  bytes(bytes: number): string;
  clock(epochMs: number): string;
  dateTime(epochMs: number): string;
  time(epochMs: number): string;
  /** "Normal, Tachycardia and Bradycardia" / "Норма, Тахікардія і Брадикардія" */
  list(items: readonly string[]): string;
  /** Picks the plural form for n (Ukrainian has one / few / many). */
  plural(n: number, forms: PluralForms): string;
}

const DASH = '—';

export function createFormatter(locale: Locale, units: Units): Fmt {
  const tag = BCP47[locale];
  const intF = new Intl.NumberFormat(tag, { maximumFractionDigits: 0 });
  const decF = new Intl.NumberFormat(tag, { maximumFractionDigits: 6 });
  const sciF = new Intl.NumberFormat(tag, { notation: 'scientific', minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const fixed = new Map<number, Intl.NumberFormat>();
  const pctF = new Map<number, Intl.NumberFormat>();
  const listF = new Intl.ListFormat(tag, { style: 'long', type: 'conjunction' });
  const rules = new Intl.PluralRules(tag);

  const num = (v: number | null | undefined, digits = 3) => {
    if (v == null || !Number.isFinite(v)) return DASH;
    let f = fixed.get(digits);
    if (!f) fixed.set(digits, (f = new Intl.NumberFormat(tag, { minimumFractionDigits: digits, maximumFractionDigits: digits })));
    return f.format(v);
  };

  return {
    locale,
    int: (n) => intF.format(Math.round(n)),
    num,
    dec: (v) => decF.format(v),
    sci: (v) => sciF.format(v),
    pct: (v, digits = 1) => {
      if (v == null || !Number.isFinite(v)) return DASH;
      let f = pctF.get(digits);
      if (!f) pctF.set(digits, (f = new Intl.NumberFormat(tag, { style: 'percent', minimumFractionDigits: digits, maximumFractionDigits: digits })));
      return f.format(v);
    },
    duration: (ms) => {
      if (ms == null || !Number.isFinite(ms)) return DASH;
      if (ms < 1000) return `${num(ms, ms < 10 ? 1 : 0)} ${units.ms}`;
      if (ms < 60_000) return `${num(ms / 1000, 2)} ${units.s}`;
      const m = Math.floor(ms / 60_000);
      const s = Math.floor((ms % 60_000) / 1000);
      return `${m} ${units.min} ${String(s).padStart(2, '0')} ${units.s}`;
    },
    bytes: (b) => (b < 1024 ? `${b} ${units.B}` : b < 1024 * 1024 ? `${num(b / 1024, 1)} ${units.KB}` : `${num(b / 1024 / 1024, 2)} ${units.MB}`),
    clock: (epochMs) => {
      const d = new Date(epochMs);
      const p = (n: number, w = 2) => String(n).padStart(w, '0');
      return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}.${p(d.getMilliseconds(), 3)}`;
    },
    dateTime: (epochMs) => new Date(epochMs).toLocaleString(tag),
    time: (epochMs) => new Date(epochMs).toLocaleTimeString(tag),
    list: (items) => listF.format(items),
    plural: (n, forms) => {
      const rule = rules.select(n);
      return (rule === 'one' ? forms.one : rule === 'few' ? forms.few : rule === 'many' ? forms.many : undefined) ?? forms.other;
    },
  };
}
