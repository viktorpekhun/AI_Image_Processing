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

export function summarizeDataset(dataset: DatasetInfo): DatasetSummary {
  const out = {} as DatasetSummary;
  for (const c of RHYTHM_CLASSES) {
    const group = dataset.samples.filter((s) => s.label === c);
    if (group.length === 0) {
      out[c] = null;
      continue;
    }
    const all = group.flatMap((s) => s.rr);
    const means = group.map((s) => mean(s.rr));
    out[c] = {
      count: group.length,
      min: Math.min(...all),
      max: Math.max(...all),
      meanRR: mean(means),
      meanSd: mean(group.map((s) => stdDev(s.rr))),
      bpmMin: 60000 / Math.max(...means),
      bpmMax: 60000 / Math.min(...means),
    };
  }
  return out;
}
