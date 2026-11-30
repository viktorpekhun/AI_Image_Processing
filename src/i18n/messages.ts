import type { RhythmClass } from '../domain/classes';

/*
 * Language-neutral descriptors. State keeps these (never finished sentences),
 * so switching the language re-renders everything, the log included.
 */

export type ClassCounts = Record<RhythmClass, number>;

/** Why training cannot start. */
export type Blocker = { code: 'noDataset' } | { code: 'needTwoClasses' } | { code: 'classTooSmall'; cls: RhythmClass };

/** Why a dataset file could not be loaded. */
export type ImportFailure =
  | { code: 'tooLarge'; maxMb: number }
  | { code: 'unsupportedType' }
  | { code: 'invalidJson' }
  | { code: 'jsonShape' }
  | { code: 'csvColumns' }
  | { code: 'noValidRows' }
  | { code: 'other'; message: string };

/** Where the sequence on the Classify page came from. */
export type PresetSource = { kind: 'example'; cls: RhythmClass } | { kind: 'dataset'; id: number };

export type LogMessage =
  | { key: 'genStarted'; total: number; seed: number }
  | { key: 'genDone'; count: number; elapsedMs: number; counts: ClassCounts; modelDiscarded: boolean }
  | { key: 'genCancelled'; produced: number }
  | { key: 'genCancelForced' }
  | { key: 'genFailed'; message: string }
  | { key: 'importStarted'; file: string; bytes: number }
  | { key: 'imported'; count: number; file: string; counts: ClassCounts; skipped: number }
  | { key: 'importFailed'; file: string; reason: ImportFailure }
  | { key: 'classToggled'; cls: RhythmClass; included: boolean }
  | {
      key: 'trainStarted';
      count: number;
      classes: RhythmClass[];
      iterations: number;
      learningRate: number;
      errorThresh: number;
      hiddenLayers: readonly number[];
      testRatio: number;
    }
  | { key: 'trainSplit'; trainCount: number; testCount: number }
  | { key: 'trainCancelled'; epoch: number; error: number }
  | { key: 'trainDiverged'; epoch: number }
  | {
      key: 'trainFinished';
      stoppedEarly: boolean;
      epoch: number;
      errorThresh: number;
      finalError: number;
      trainMs: number;
      evalMs: number;
      accuracy: number;
      correct: number;
      total: number;
    }
  | { key: 'trainCancelForced' }
  | { key: 'trainFailed'; message: string }
  | { key: 'inferencePreset'; rr: readonly number[]; source: PresetSource }
  | { key: 'predicted'; rr: readonly number[]; label: RhythmClass; confidence: number; elapsedMs: number }
  | { key: 'predictFailed'; message: string }
  | { key: 'saved'; file: string }
  | { key: 'saveFailed'; message: string };
