import { describe, expect, it } from 'vitest';
import { RHYTHM_CLASSES } from '../../src/domain/classes';
import { en, type Helpers } from '../../src/i18n/en';
import { createFormatter } from '../../src/i18n/format';
import type { LogMessage } from '../../src/i18n/messages';
import { uk } from '../../src/i18n/uk';

/** Shape of a dictionary: keys and value kinds (string / function / nested). */
function shape(o: unknown): unknown {
  if (typeof o === 'function') return 'fn';
  if (Array.isArray(o)) return o.map(shape);
  if (o && typeof o === 'object') return Object.fromEntries(Object.keys(o).sort().map((k) => [k, shape((o as Record<string, unknown>)[k])]));
  return typeof o;
}

const LOGS: LogMessage[] = [
  { key: 'genStarted', total: 360, seed: 42 },
  { key: 'genDone', count: 360, elapsedMs: 1.2, counts: { normal: 120, tachycardia: 120, bradycardia: 120 }, modelDiscarded: true },
  { key: 'genCancelled', produced: 3 },
  { key: 'genCancelForced' },
  { key: 'genFailed', message: 'x' },
  { key: 'importStarted', file: 'a.csv', bytes: 2048 },
  { key: 'imported', count: 1, file: 'a.csv', counts: { normal: 1, tachycardia: 0, bradycardia: 0 }, skipped: 2 },
  { key: 'importFailed', file: 'a.png', reason: { code: 'unsupportedType' } },
  { key: 'classToggled', cls: 'normal', included: false },
  { key: 'trainStarted', count: 288, classes: ['normal', 'bradycardia'], iterations: 10000, learningRate: 0.3, errorThresh: 0.005, hiddenLayers: [8, 6], testRatio: 0.2 },
  { key: 'trainSplit', trainCount: 288, testCount: 72 },
  { key: 'trainCancelled', epoch: 1200, error: 0.02 },
  { key: 'trainDiverged', epoch: 5 },
  { key: 'trainFinished', stoppedEarly: true, epoch: 9442, errorThresh: 0.005, finalError: 0.0049, trainMs: 2400, evalMs: 1, accuracy: 0.931, correct: 67, total: 72 },
  { key: 'trainCancelForced' },
  { key: 'trainFailed', message: 'x' },
  { key: 'inferencePreset', rr: [820, 840, 810, 830], source: { kind: 'example', cls: 'normal' } },
  { key: 'predicted', rr: [820, 840, 810, 830], label: 'normal', confidence: 0.98, elapsedMs: 0.3 },
  { key: 'predictFailed', message: 'x' },
  { key: 'saved', file: 'a.csv' },
  { key: 'saveFailed', message: 'x' },
];

describe('localization', () => {
  it('has the same keys in English and Ukrainian', () => {
    expect(shape(uk)).toEqual(shape(en));
  });

  it('renders every log message in both languages', () => {
    for (const [dict, locale] of [[en, 'en'], [uk, 'uk']] as const) {
      const h: Helpers = { f: createFormatter(locale, dict.units), cls: (c) => dict.classes[c] };
      for (const m of LOGS) {
        const text = dict.log(m, h);
        expect(text.length, `${locale}:${m.key}`).toBeGreaterThan(5);
        expect(text, `${locale}:${m.key}`).not.toMatch(/undefined|\[object/);
        // A broken number renders as "NaN"; only the divergence message mentions NaN on purpose.
        if (m.key !== 'trainDiverged') expect(text, `${locale}:${m.key}`).not.toMatch(/NaN/);
      }
    }
  });

  it('formats numbers the Ukrainian way', () => {
    const f = createFormatter('uk', uk.units);
    expect(f.pct(0.958)).toBe('95,8%');
    expect(f.duration(2370)).toBe('2,37 с');
    expect(f.int(10000).replace(/\s/g, ' ')).toBe('10 000');
    expect(f.dec(0.001)).toBe('0,001');
  });

  it('uses the Ukrainian plural forms', () => {
    const f = createFormatter('uk', uk.units);
    const forms = { one: 'послідовність', few: 'послідовності', many: 'послідовностей', other: 'послідовності' };
    expect([1, 3, 5, 21, 360].map((n) => f.plural(n, forms))).toEqual(['послідовність', 'послідовності', 'послідовностей', 'послідовність', 'послідовностей']);
  });

  it('names every class in both languages', () => {
    for (const c of RHYTHM_CLASSES) {
      expect(en.classes[c]).toBeTruthy();
      expect(uk.classes[c]).toBeTruthy();
    }
  });
});
