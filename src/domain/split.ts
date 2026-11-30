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
    // Every class with 2+ samples gets at least one test and one training sample; rounding alone
    // gave an empty test set for small classes (2 × 0.2 → 0) and a meaningless "0 of 0" accuracy.
    const testCount = group.length < 2 ? 0 : Math.min(group.length - 1, Math.max(1, Math.round(group.length * testRatio)));
    // Plain loops: push(...array) passes every item as an argument and overflows the
    // call stack for very large classes (e.g. an imported file with 200 000+ sequences).
    for (let i = 0; i < group.length; i++) (i < testCount ? test : train).push(group[i]!);
  }
  return { train: shuffle(train, rng), test: shuffle(test, rng) };
}
