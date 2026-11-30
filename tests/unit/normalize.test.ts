import { describe, expect, it } from 'vitest';
import { FEATURE_COUNT, labelToOutput, outputToPrediction, toFeatures } from '../../src/domain/normalize';

describe('feature vector', () => {
  it('has 7 values, all within [0, 1]', () => {
    const f = toFeatures([820, 840, 810, 830]);
    expect(f).toHaveLength(FEATURE_COUNT);
    expect(f.every((v) => v >= 0 && v <= 1)).toBe(true);
  });

  it('maps the domain bounds to 0 and 1 and a flat rhythm to zero variability', () => {
    expect(toFeatures([300, 300, 300, 300])).toEqual([0, 0, 0, 0, 0, 0, 0]);
    expect(toFeatures([1500, 1500, 1500, 1500])).toEqual([1, 1, 1, 1, 1, 0, 0]);
    expect(toFeatures([900, 900, 900, 900])[4]).toBeCloseTo(0.5);
  });

  it('computes SD and range features from the sequence', () => {
    const f = toFeatures([800, 900, 800, 900]); // SD 50, range 100
    expect(f[5]).toBeCloseTo(50 / 150);
    expect(f[6]).toBeCloseTo(100 / 300);
  });

  it('clamps out-of-domain values instead of leaving [0, 1]', () => {
    const f = toFeatures([100, 2000, 300, 1500]);
    expect(f[0]).toBe(0);
    expect(f[1]).toBe(1);
    expect(f[6]).toBe(1); // range clamped
  });
});

describe('class encoding and prediction', () => {
  it('one-hot encodes the three classes in a fixed order', () => {
    expect(labelToOutput('normal')).toEqual([1, 0, 0]);
    expect(labelToOutput('tachycardia')).toEqual([0, 1, 0]);
    expect(labelToOutput('bradycardia')).toEqual([0, 0, 1]);
  });

  it('picks the class with the largest output and reports its share', () => {
    const p = outputToPrediction([0.1, 0.7, 0.2]);
    expect(p.label).toBe('tachycardia');
    expect(p.confidence).toBeCloseTo(0.7);
    expect(p.scores).toEqual({ normal: 0.1, tachycardia: 0.7, bradycardia: 0.2 });
  });

  it('returns zero confidence for an all-zero output', () => {
    expect(outputToPrediction([0, 0, 0]).confidence).toBe(0);
  });
});
