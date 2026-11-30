import { describe, expect, it } from 'vitest';
import { CLASS_SPECS, RHYTHM_CLASSES, RR_DOMAIN } from '../../src/domain/classes';
import { datasetSize, generateDataset } from '../../src/domain/generator';
import { mulberry32 } from '../../src/domain/rng';
import { mean } from '../../src/domain/stats';
import { dataset, perClass } from './helpers';

describe('random number generator', () => {
  it('is reproducible for the same seed and differs for another seed', () => {
    const a = mulberry32(7), b = mulberry32(7), c = mulberry32(8);
    const xs = Array.from({ length: 5 }, () => a());
    expect(Array.from({ length: 5 }, () => b())).toEqual(xs);
    expect(Array.from({ length: 5 }, () => c())).not.toEqual(xs);
    expect(xs.every((x) => x >= 0 && x < 1)).toBe(true);
  });
});

describe('dataset generation', () => {
  it('creates exactly the requested number of sequences per class', () => {
    const samples = [...generateDataset({ perClass: perClass(30, 10, 0), seed: 1 })];
    expect(samples).toHaveLength(40);
    expect(samples.filter((s) => s.label === 'normal')).toHaveLength(30);
    expect(samples.filter((s) => s.label === 'tachycardia')).toHaveLength(10);
    expect(samples.filter((s) => s.label === 'bradycardia')).toHaveLength(0);
    expect(datasetSize({ perClass: perClass(30, 10, 0), seed: 1 })).toBe(40);
  });

  it('produces 4 integer RR intervals within the 300–1500 ms domain', () => {
    for (const s of dataset(300)) {
      expect(s.rr).toHaveLength(4);
      for (const v of s.rr) {
        expect(Number.isInteger(v)).toBe(true);
        expect(v).toBeGreaterThanOrEqual(RR_DOMAIN.min);
        expect(v).toBeLessThanOrEqual(RR_DOMAIN.max);
      }
    }
  });

  it('gives unique sequential ids and interleaves the classes', () => {
    const samples = dataset(50);
    expect(samples.map((s) => s.id)).toEqual(samples.map((_, i) => i));
    const firstTen = new Set(samples.slice(0, 10).map((s) => s.label));
    expect(firstTen.size).toBeGreaterThan(1);
  });

  it('is reproducible: the same seed gives the same dataset, another seed a different one', () => {
    expect(dataset(20, 5)).toEqual(dataset(20, 5));
    expect(dataset(20, 6)).not.toEqual(dataset(20, 5));
  });

  it('keeps each class near its heart-rate band', () => {
    const samples = dataset(500);
    for (const c of RHYTHM_CLASSES) {
      const means = samples.filter((s) => s.label === c).map((s) => mean(s.rr));
      const [lo, hi] = CLASS_SPECS[c].meanRR;
      expect(mean(means)).toBeGreaterThan(lo);
      expect(mean(means)).toBeLessThan(hi);
    }
  });

  it('handles an empty request', () => {
    expect([...generateDataset({ perClass: perClass(0), seed: 1 })]).toEqual([]);
  });
});
