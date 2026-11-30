import { RHYTHM_CLASSES, type RhythmClass } from './classes';

/** matrix[actual][predicted] — nested Records (not Maps) so it survives structured clone. */
export type ConfusionMatrix = Record<RhythmClass, Record<RhythmClass, number>>;

export interface ClassMetrics {
  /** null when undefined (0/0); rendered as "—". */
  precision: number | null;
  recall: number | null;
  f1: number | null;
  support: number;
}

export interface EvaluationResult {
  accuracy: number;
  correct: number;
  total: number;
  matrix: ConfusionMatrix;
  perClass: Record<RhythmClass, ClassMetrics>;
}

export interface LabeledPrediction {
  actual: RhythmClass;
  predicted: RhythmClass;
}

const ratio = (a: number, b: number) => (b === 0 ? null : a / b);

export function emptyMatrix(): ConfusionMatrix {
  const m = {} as ConfusionMatrix;
  for (const a of RHYTHM_CLASSES) {
    m[a] = {} as Record<RhythmClass, number>;
    for (const p of RHYTHM_CLASSES) m[a][p] = 0;
  }
  return m;
}

export function evaluate(predictions: readonly LabeledPrediction[]): EvaluationResult {
  const matrix = emptyMatrix();
  let correct = 0;
  for (const { actual, predicted } of predictions) {
    matrix[actual][predicted]++;
    if (actual === predicted) correct++;
  }
  const perClass = {} as Record<RhythmClass, ClassMetrics>;
  for (const c of RHYTHM_CLASSES) {
    const tp = matrix[c][c];
    const support = RHYTHM_CLASSES.reduce((s, p) => s + matrix[c][p], 0);
    const predictedAs = RHYTHM_CLASSES.reduce((s, a) => s + matrix[a][c], 0);
    const precision = ratio(tp, predictedAs);
    const recall = ratio(tp, support);
    const f1 =
      precision === null || recall === null || precision + recall === 0 ? null : (2 * precision * recall) / (precision + recall);
    perClass[c] = { precision, recall, f1, support };
  }
  return {
    accuracy: predictions.length ? correct / predictions.length : 0,
    correct,
    total: predictions.length,
    matrix,
    perClass,
  };
}
