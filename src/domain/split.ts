import { RHYTHM_CLASSES, type Sample } from './classes';
import { mulberry32, shuffle } from './rng';

export interface SplitResult {
  train: Sample[];
  test: Sample[];
}

/** Stratified split: each class is split by `testRatio` independently, so every class appears in both sets. */
export function stratifiedSplit(samples: readonly Sample[], testRatio: number, seed: number): SplitResult {
  const rng = mulberry32(seed ^ 0x9e3779b9);
  const train: Sample[] = [];
  const test: Sample[] = [];
  for (const c of RHYTHM_CLASSES) {
    const group = shuffle(
      samples.filter((s) => s.label === c),
      rng,
    );
    if (group.length === 0) continue;
    // Keep at least one training sample for every class that is present.
    const testCount = Math.min(group.length - 1, Math.round(group.length * testRatio));
    test.push(...group.slice(0, testCount));
    train.push(...group.slice(testCount));
  }
  return { train: shuffle(train, rng), test: shuffle(test, rng) };
}
