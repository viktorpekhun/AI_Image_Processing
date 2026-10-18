import { RHYTHM_CLASSES, RR_DOMAIN, type RhythmClass, type RRSequence } from './classes';
import { sequenceStats } from './stats';

/**
 * Feature vector (all values in [0, 1]):
 *   x0..x3  each RR interval, min–max scaled over RR_DOMAIN
 *   x4      mean RR, same scaling
 *   x5      beat-to-beat SD / 150 ms (clamped)
 *   x6      range (max − min) / 300 ms (clamped)
 *
 * The scaling constants are compile-time, so training and inference cannot
 * drift apart. This is the ONLY path from RR values to network input.
 */
export const FEATURE_COUNT = 7;
export const SD_SCALE = 150;
export const RANGE_SCALE = 300;
export const FEATURE_DESCRIPTION =
  'rr1..rr4 and mean RR scaled to [0,1] over 300–1500 ms; SD / 150 ms; range / 300 ms (clamped to 1)';

const SPAN = RR_DOMAIN.max - RR_DOMAIN.min;
const scale = (v: number) => Math.min(1, Math.max(0, (v - RR_DOMAIN.min) / SPAN));

export function toFeatures(rr: RRSequence): number[] {
  const s = sequenceStats(rr);
  return [...rr.map(scale), scale(s.mean), Math.min(1, s.sd / SD_SCALE), Math.min(1, s.range / RANGE_SCALE)];
}

export function labelToOutput(label: RhythmClass): number[] {
  return RHYTHM_CLASSES.map((c) => (c === label ? 1 : 0));
}

export interface Prediction {
  label: RhythmClass;
  /** Winner's share of the total output activation. */
  confidence: number;
  scores: Record<RhythmClass, number>;
}

export function outputToPrediction(out: ArrayLike<number>): Prediction {
  const scores = {} as Record<RhythmClass, number>;
  let best: RhythmClass = RHYTHM_CLASSES[0]!;
  let total = 0;
  RHYTHM_CLASSES.forEach((c, i) => {
    const v = out[i] ?? 0;
    scores[c] = v;
    total += v;
    if (v > scores[best]) best = c;
  });
  return { label: best, confidence: total > 0 ? scores[best] / total : 0, scores };
}
