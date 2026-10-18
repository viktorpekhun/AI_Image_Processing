import { CLASS_SPECS, RHYTHM_CLASSES, RR_DOMAIN, type ClassSpec, type RhythmClass, type RRSequence, type Sample } from './classes';
import { gaussian, mulberry32, shuffle, uniform, type Rng } from './rng';

export interface GenerateOptions {
  readonly perClass: Readonly<Record<RhythmClass, number>>;
  readonly seed: number;
}

const clampRR = (v: number) => Math.round(Math.min(RR_DOMAIN.max, Math.max(RR_DOMAIN.min, v)));

/**
 * One sequence of 4 RR intervals:
 *   rr_i = meanRR + N(0, sd) + trend * i
 * meanRR and sd are drawn from the class bands; the linear trend models gradual
 * acceleration/deceleration so the beats are not independent noise.
 */
export function generateSample(spec: ClassSpec, rng: Rng, id: number): Sample {
  const meanRR = uniform(rng, spec.meanRR[0], spec.meanRR[1]);
  const sd = uniform(rng, spec.sdRR[0], spec.sdRR[1]);
  const trend = uniform(rng, -0.5, 0.5) * sd;
  const beat = (i: number) => clampRR(gaussian(rng, meanRR, sd) + trend * i);
  const rr: RRSequence = [beat(0), beat(1), beat(2), beat(3)];
  return { id, rr, label: spec.label };
}

export function datasetSize(opts: GenerateOptions): number {
  return RHYTHM_CLASSES.reduce((sum, c) => sum + opts.perClass[c], 0);
}

/**
 * Yields samples one at a time so the caller (the worker) can report progress
 * and honour cancellation. Class order is shuffled, so classes are interleaved.
 */
export function* generateDataset(opts: GenerateOptions): Generator<Sample, void, void> {
  const rng = mulberry32(opts.seed);
  const order: RhythmClass[] = [];
  for (const c of RHYTHM_CLASSES) for (let i = 0; i < opts.perClass[c]; i++) order.push(c);
  shuffle(order, rng);
  let id = 0;
  for (const c of order) yield generateSample(CLASS_SPECS[c], rng, id++);
}
