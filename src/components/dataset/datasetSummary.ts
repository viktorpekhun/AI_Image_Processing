import { RHYTHM_CLASSES, type RhythmClass } from '../../domain/classes';
import { mean, stdDev } from '../../domain/stats';
import type { DatasetInfo } from '../../state/appReducer';

export interface ClassSummary {
  count: number;
  min: number;
  max: number;
  meanRR: number;
  meanSd: number;
  bpmMin: number;
  bpmMax: number;
}

export type DatasetSummary = Record<RhythmClass, ClassSummary | null>;

/**
 * One pass over the samples with plain loops. Math.min(...values) is not used on purpose:
 * spreading a large array into arguments exceeds the engine's argument limit
 * (about 124 000 in V8) and crashed the page for more than ~30 000 sequences per class.
 */
export function summarizeDataset(dataset: DatasetInfo): DatasetSummary {
  const acc = {} as Record<RhythmClass, { count: number; min: number; max: number; sumMean: number; sumSd: number; minMean: number; maxMean: number }>;
  for (const c of RHYTHM_CLASSES) acc[c] = { count: 0, min: Infinity, max: -Infinity, sumMean: 0, sumSd: 0, minMean: Infinity, maxMean: -Infinity };

  for (const s of dataset.samples) {
    const a = acc[s.label];
    a.count++;
    for (const v of s.rr) {
      if (v < a.min) a.min = v;
      if (v > a.max) a.max = v;
    }
    const m = mean(s.rr);
    a.sumMean += m;
    a.sumSd += stdDev(s.rr);
    if (m < a.minMean) a.minMean = m;
    if (m > a.maxMean) a.maxMean = m;
  }

  const out = {} as DatasetSummary;
  for (const c of RHYTHM_CLASSES) {
    const a = acc[c];
    out[c] =
      a.count === 0
        ? null
        : {
            count: a.count,
            min: a.min,
            max: a.max,
            meanRR: a.sumMean / a.count,
            meanSd: a.sumSd / a.count,
            bpmMin: 60000 / a.maxMean,
            bpmMax: 60000 / a.minMean,
          };
  }
  return out;
}
