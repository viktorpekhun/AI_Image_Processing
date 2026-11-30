import { CLASS_SPECS, RHYTHM_CLASSES, RR_DOMAIN, type ClassSpec, type RhythmClass, type Sample } from '../domain/classes';
import type { EvaluationResult } from '../domain/metrics';
import { FEATURE_COUNT, FEATURE_DESCRIPTION } from '../domain/normalize';
import type { NetworkJSON, TrainConfig } from '../domain/training';
import type { DatasetInfo, TrainedModel } from '../state/appReducer';

export interface DatasetExport {
  schema: 'heart-rhythm-dataset';
  schemaVersion: 1;
  exportedAt: string;
  source: DatasetInfo['source'];
  seed: number | null;
  rrDomainMs: { min: number; max: number };
  classSpecs: Record<RhythmClass, ClassSpec>;
  counts: Record<RhythmClass, number>;
  samples: Sample[];
}

/** Self-describing: carries the normalization constants alongside the weights. */
export interface ModelExport {
  schema: 'heart-rhythm-model';
  schemaVersion: 1;
  exportedAt: string;
  network: NetworkJSON;
  outputOrder: readonly RhythmClass[];
  trainedOnClasses: RhythmClass[];
  trainConfig: TrainConfig;
  featureSpec: { count: number; rrDomainMs: { min: number; max: number }; description: string };
  evaluation: EvaluationResult | null;
  training: { finalEpoch: number; finalError: number; stoppedEarly: boolean; trainMs: number; evalMs: number };
}

export function buildDatasetExport(dataset: DatasetInfo): DatasetExport {
  const counts = {} as Record<RhythmClass, number>;
  for (const c of RHYTHM_CLASSES) counts[c] = dataset.samples.filter((s) => s.label === c).length;
  return {
    schema: 'heart-rhythm-dataset',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    source: dataset.source,
    seed: dataset.seed,
    rrDomainMs: { ...RR_DOMAIN },
    classSpecs: CLASS_SPECS,
    counts,
    samples: dataset.samples,
  };
}

export function buildModelExport(model: TrainedModel): ModelExport {
  const o = model.outcome;
  return {
    schema: 'heart-rhythm-model',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    network: model.json,
    outputOrder: RHYTHM_CLASSES,
    trainedOnClasses: model.classes,
    trainConfig: model.config,
    featureSpec: { count: FEATURE_COUNT, rrDomainMs: { ...RR_DOMAIN }, description: FEATURE_DESCRIPTION },
    evaluation: o.evaluation,
    training: { finalEpoch: o.finalIteration, finalError: o.finalError, stoppedEarly: o.stoppedEarly, trainMs: o.trainMs, evalMs: o.evalMs },
  };
}

export const toJson = (value: unknown) => JSON.stringify(value, null, 2);
