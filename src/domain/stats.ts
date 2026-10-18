import type { RRSequence } from './classes';

export function mean(values: readonly number[]): number {
  return values.length === 0 ? 0 : values.reduce((a, b) => a + b, 0) / values.length;
}

/** Population standard deviation. */
export function stdDev(values: readonly number[]): number {
  const m = mean(values);
  return Math.sqrt(mean(values.map((v) => (v - m) ** 2)));
}

export interface SequenceStats {
  mean: number;
  sd: number;
  range: number;
  bpm: number;
}

export function sequenceStats(rr: RRSequence): SequenceStats {
  const m = mean(rr);
  return { mean: m, sd: stdDev(rr), range: Math.max(...rr) - Math.min(...rr), bpm: 60000 / m };
}
