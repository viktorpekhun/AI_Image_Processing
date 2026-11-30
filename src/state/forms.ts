import { RHYTHM_CLASSES, RR_DOMAIN, type RhythmClass, type RRSequence, type Sample } from '../domain/classes';
import type { GenerateOptions } from '../domain/generator';
import type { TrainConfig } from '../domain/training';
import type { Blocker } from '../i18n/messages';
import { errorOf, parseDecimal, parseInteger, parseLayers, type FieldError } from '../lib/validation';
import type { DatasetInfo, GenField, InferenceState, TrainField } from './appReducer';

export const LIMITS = {
  perClass: { min: 0, max: 50_000 },
  seed: { min: 0, max: 2_147_483_647 },
  iterations: { min: 1, max: 100_000 },
  // brain.js rejects learningRate >= 1 ("out of normal training range").
  learningRate: { min: 0.001, max: 0.99 },
  errorThresh: { min: 0.0001, max: 0.5 },
  testRatio: { min: 0.05, max: 0.5 },
  layers: { maxLayers: 4, maxNeurons: 64 },
} as const;

/** The assignment asks for more than 250 sequences. */
export const MIN_RECOMMENDED_SAMPLES = 251;

export interface GenFormResult {
  options: GenerateOptions | null;
  errors: Partial<Record<GenField, FieldError>>;
  total: number;
  formError?: 'noSequences';
  /** Total is at or below the assignment's 250-sequence minimum. */
  belowMinimum?: boolean;
}

export function parseGenForm(form: Record<GenField, string>): GenFormResult {
  const errors: Partial<Record<GenField, FieldError>> = {};
  const perClass = {} as Record<RhythmClass, number>;
  let total = 0;
  for (const c of RHYTHM_CLASSES) {
    const p = parseInteger(form[c], LIMITS.perClass);
    if (p.ok) {
      perClass[c] = p.value;
      total += p.value;
    } else errors[c] = p.error;
  }
  const seed = parseInteger(form.seed, LIMITS.seed);
  if (!seed.ok) errors.seed = seed.error;

  if (Object.keys(errors).length > 0 || !seed.ok) return { options: null, errors, total };
  if (total === 0) return { options: null, errors, total, formError: 'noSequences' };
  return { options: { perClass, seed: seed.value }, errors, total, belowMinimum: total < MIN_RECOMMENDED_SAMPLES };
}

export interface TrainFormResult {
  config: Omit<TrainConfig, 'seed'> | null;
  errors: Partial<Record<TrainField, FieldError>>;
}

export function parseTrainForm(form: Record<TrainField, string>): TrainFormResult {
  const iterations = parseInteger(form.iterations, LIMITS.iterations);
  const learningRate = parseDecimal(form.learningRate, LIMITS.learningRate);
  const errorThresh = parseDecimal(form.errorThresh, LIMITS.errorThresh);
  const testRatio = parseDecimal(form.testRatio, LIMITS.testRatio);
  const hiddenLayers = parseLayers(form.hiddenLayers, LIMITS.layers);
  const errors: Partial<Record<TrainField, FieldError | undefined>> = {
    iterations: errorOf(iterations),
    learningRate: errorOf(learningRate),
    errorThresh: errorOf(errorThresh),
    testRatio: errorOf(testRatio),
    hiddenLayers: errorOf(hiddenLayers),
  };
  if (!iterations.ok || !learningRate.ok || !errorThresh.ok || !testRatio.ok || !hiddenLayers.ok) return { config: null, errors };
  return {
    config: {
      iterations: iterations.value,
      learningRate: learningRate.value,
      errorThresh: errorThresh.value,
      testRatio: testRatio.value,
      hiddenLayers: hiddenLayers.value,
    },
    errors: {},
  };
}

export interface InferenceFormResult {
  rr: RRSequence | null;
  errors: (FieldError | undefined)[];
}

export function parseInferenceForm(input: InferenceState['input']): InferenceFormResult {
  const parsed = input.map((v) => (v.trim() === '' ? null : parseDecimal(v, RR_DOMAIN)));
  const errors = parsed.map((p) => (p && !p.ok ? p.error : undefined));
  const values = parsed.map((p) => (p && p.ok ? p.value : null));
  if (values.some((v) => v === null)) return { rr: null, errors };
  const [a, b, c, d] = values as number[];
  return { rr: [a!, b!, c!, d!], errors };
}

export interface TrainingSelection {
  samples: Sample[];
  classes: RhythmClass[];
  /** Reasons why training cannot start (empty when it can). */
  blockers: Blocker[];
}

export function selectTrainingData(dataset: DatasetInfo | null, selectedClasses: Record<RhythmClass, boolean>): TrainingSelection {
  const classes = RHYTHM_CLASSES.filter((c) => selectedClasses[c]);
  if (!dataset) return { samples: [], classes, blockers: [{ code: 'noDataset' }] };
  const samples = dataset.samples.filter((s) => selectedClasses[s.label]);
  const blockers: Blocker[] = [];
  const present = classes.filter((c) => samples.some((s) => s.label === c));
  if (present.length < 2) blockers.push({ code: 'needTwoClasses' });
  for (const c of present) {
    if (samples.filter((s) => s.label === c).length < 2) blockers.push({ code: 'classTooSmall', cls: c });
  }
  return { samples, classes: present, blockers };
}
