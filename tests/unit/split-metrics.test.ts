import { describe, expect, it } from 'vitest';
import { RHYTHM_CLASSES, type Sample } from '../../src/domain/classes';
import { evaluate } from '../../src/domain/metrics';
import { stratifiedSplit } from '../../src/domain/split';
import { dataset } from './helpers';

describe('stratified split', () => {
  const samples = dataset(100);
  const { train, test } = stratifiedSplit(samples, 0.2, 42);

  it('keeps every sample exactly once', () => {
    const ids = [...train, ...test].map((s) => s.id).sort((a, b) => a - b);
    expect(ids).toEqual(samples.map((s) => s.id).sort((a, b) => a - b));
    const trainIds = new Set(train.map((s) => s.id));
    expect(test.some((s) => trainIds.has(s.id))).toBe(false);
  });

  it('splits every class in the requested proportion', () => {
    for (const c of RHYTHM_CLASSES) {
      expect(test.filter((s) => s.label === c)).toHaveLength(20);
      expect(train.filter((s) => s.label === c)).toHaveLength(80);
    }
  });

  it('is deterministic for a seed', () => {
    expect(stratifiedSplit(samples, 0.2, 42)).toEqual({ train, test });
  });

  it('always leaves at least one training sample per class (edge case: 1 sample)', () => {
    const one: Sample[] = [{ id: 0, rr: [800, 800, 800, 800], label: 'normal' }];
    const r = stratifiedSplit(one, 0.5, 1);
    expect(r.train).toHaveLength(1);
    expect(r.test).toHaveLength(0);
  });

  it('puts at least one sample of every class into the test set (regression: 2 × 0.2 rounded to 0)', () => {
    const r = stratifiedSplit(dataset(2), 0.2, 1);
    for (const c of RHYTHM_CLASSES) {
      expect(r.test.filter((s) => s.label === c)).toHaveLength(1);
      expect(r.train.filter((s) => s.label === c)).toHaveLength(1);
    }
  });

  it('splits a very large class without exceeding the call stack (regression)', () => {
    const many: Sample[] = Array.from({ length: 300_000 }, (_, id) => ({ id, rr: [800, 800, 800, 800], label: 'normal' }));
    const r = stratifiedSplit(many, 0.2, 1);
    expect(r.test).toHaveLength(60_000);
    expect(r.train).toHaveLength(240_000);
  });
});

describe('evaluation metrics', () => {
  it('builds the confusion matrix and per-class metrics', () => {
    const e = evaluate([
      { actual: 'normal', predicted: 'normal' },
      { actual: 'normal', predicted: 'normal' },
      { actual: 'normal', predicted: 'bradycardia' },
      { actual: 'tachycardia', predicted: 'tachycardia' },
      { actual: 'bradycardia', predicted: 'bradycardia' },
    ]);
    expect(e.total).toBe(5);
    expect(e.correct).toBe(4);
    expect(e.accuracy).toBeCloseTo(0.8);
    expect(e.matrix.normal).toEqual({ normal: 2, tachycardia: 0, bradycardia: 1 });
    expect(e.perClass.normal.recall).toBeCloseTo(2 / 3);
    expect(e.perClass.normal.precision).toBe(1);
    expect(e.perClass.bradycardia.precision).toBeCloseTo(0.5);
    expect(e.perClass.normal.f1).toBeCloseTo((2 * 1 * (2 / 3)) / (1 + 2 / 3));
  });

  it('reports undefined metrics (0/0) as null instead of NaN', () => {
    const e = evaluate([{ actual: 'normal', predicted: 'normal' }]);
    expect(e.perClass.tachycardia.precision).toBeNull();
    expect(e.perClass.tachycardia.recall).toBeNull();
    expect(e.perClass.tachycardia.f1).toBeNull();
  });

  it('handles an empty test set', () => {
    expect(evaluate([]).accuracy).toBe(0);
  });
});
