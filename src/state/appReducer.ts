import { RHYTHM_CLASSES, type RhythmClass, type RRSequence, type Sample } from '../domain/classes';
import type { Prediction } from '../domain/normalize';
import type { EpochPoint, NetworkJSON, TrainConfig, TrainOutcome } from '../domain/training';
import type { ClassCounts, LogMessage, PresetSource } from '../i18n/messages';

/* ------------------------------------------------------------------ types */

export type LogLevel = 'info' | 'success' | 'warn' | 'error';

export interface LogEntry {
  id: number;
  at: number;
  level: LogLevel;
  /** Language-neutral; turned into text in the current language when shown or saved. */
  message: LogMessage;
}

export interface Progress {
  current: number;
  total: number;
}

export interface JobState {
  running: boolean;
  /** Date.now() when the job started; drives the live timer. */
  startedAt: number | null;
  /** Authoritative duration measured inside the worker. */
  elapsedMs: number | null;
  progress: Progress | null;
}

export type GenField = RhythmClass | 'seed';
export type TrainField = 'iterations' | 'learningRate' | 'errorThresh' | 'hiddenLayers' | 'testRatio';

export interface DatasetInfo {
  samples: Sample[];
  source: 'generated' | 'imported';
  /** File name for imported data, null for generated. */
  fileName: string | null;
  seed: number | null;
  createdAt: number;
}

export interface TrainedModel {
  json: NetworkJSON;
  outcome: TrainOutcome;
  config: TrainConfig;
  classes: RhythmClass[];
  trainedAt: number;
}

export interface TrainingRun extends JobState {
  curve: EpochPoint[];
  currentError: number | null;
  trainCount: number | null;
  testCount: number | null;
}

export interface InferenceState {
  input: [string, string, string, string];
  /** True label when the input was taken from the dataset. */
  expected: RhythmClass | null;
  result: { rr: RRSequence; prediction: Prediction; elapsedMs: number } | null;
}

export interface AppState {
  genForm: Record<GenField, string>;
  trainForm: Record<TrainField, string>;
  generation: JobState;
  dataset: DatasetInfo | null;
  selectedClasses: Record<RhythmClass, boolean>;
  training: TrainingRun;
  model: TrainedModel | null;
  inference: InferenceState;
  log: LogEntry[];
  logSeq: number;
}

export type Action =
  | { type: 'GEN_FORM_CHANGED'; field: GenField; value: string }
  | { type: 'TRAIN_FORM_CHANGED'; field: TrainField; value: string }
  | { type: 'GEN_STARTED'; total: number; seed: number }
  | { type: 'GEN_PROGRESS'; produced: number; total: number }
  | { type: 'GEN_DONE'; samples: Sample[]; elapsedMs: number; seed: number }
  | { type: 'GEN_CANCELLED'; produced: number; elapsedMs: number | null; forced: boolean }
  | { type: 'GEN_FAILED'; message: string }
  | { type: 'DATASET_IMPORTED'; samples: Sample[]; fileName: string; skipped: number }
  | { type: 'CLASS_TOGGLED'; cls: RhythmClass }
  | { type: 'TRAIN_STARTED'; config: TrainConfig; sampleCount: number; classes: RhythmClass[] }
  | { type: 'TRAIN_SPLIT'; trainCount: number; testCount: number }
  | { type: 'TRAIN_PROGRESS'; iteration: number; total: number; error: number; points: EpochPoint[] }
  | { type: 'TRAIN_FINISHED'; outcome: TrainOutcome; config: TrainConfig; classes: RhythmClass[] }
  | { type: 'TRAIN_CANCEL_FORCED' }
  | { type: 'TRAIN_FAILED'; message: string }
  | { type: 'INFERENCE_INPUT_CHANGED'; index: number; value: string }
  | { type: 'INFERENCE_PRESET'; rr: RRSequence; source: PresetSource; expected: RhythmClass | null }
  | { type: 'PREDICTED'; rr: RRSequence; prediction: Prediction; elapsedMs: number }
  | { type: 'LOG'; level: LogLevel; message: LogMessage }
  | { type: 'LOG_CLEARED' };

/* -------------------------------------------------------------- initial */

const idleJob: JobState = { running: false, startedAt: null, elapsedMs: null, progress: null };

export const DEFAULT_TRAIN_FORM: Record<TrainField, string> = {
  iterations: '10000',
  learningRate: '0.3',
  errorThresh: '0.005',
  hiddenLayers: '8, 6',
  testRatio: '0.2',
};

export const initialState: AppState = {
  genForm: { normal: '120', tachycardia: '120', bradycardia: '120', seed: '42' },
  trainForm: DEFAULT_TRAIN_FORM,
  generation: idleJob,
  dataset: null,
  selectedClasses: { normal: true, tachycardia: true, bradycardia: true },
  training: { ...idleJob, curve: [], currentError: null, trainCount: null, testCount: null },
  model: null,
  inference: { input: ['', '', '', ''], expected: null, result: null },
  log: [],
  logSeq: 0,
};

/* -------------------------------------------------------------- helpers */

const MAX_LOG = 500;

function withLog(state: AppState, level: LogLevel, message: LogMessage): AppState {
  const entry: LogEntry = { id: state.logSeq + 1, at: Date.now(), level, message };
  const log = state.log.length >= MAX_LOG ? [...state.log.slice(1 - MAX_LOG), entry] : [...state.log, entry];
  return { ...state, log, logSeq: entry.id };
}

function countByClass(samples: readonly Sample[]): ClassCounts {
  const counts = {} as ClassCounts;
  for (const c of RHYTHM_CLASSES) counts[c] = samples.filter((s) => s.label === c).length;
  return counts;
}

/** A new dataset makes the trained model and the previous training run meaningless. */
function resetForNewDataset(state: AppState, dataset: DatasetInfo): AppState {
  return {
    ...state,
    dataset,
    model: null,
    training: initialState.training,
    inference: { ...state.inference, result: null },
  };
}

/* -------------------------------------------------------------- reducer */

export function appReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'GEN_FORM_CHANGED':
      return { ...state, genForm: { ...state.genForm, [action.field]: action.value } };

    case 'TRAIN_FORM_CHANGED':
      return { ...state, trainForm: { ...state.trainForm, [action.field]: action.value } };

    case 'GEN_STARTED':
      return withLog(
        { ...state, generation: { running: true, startedAt: Date.now(), elapsedMs: null, progress: { current: 0, total: action.total } } },
        'info',
        { key: 'genStarted', total: action.total, seed: action.seed },
      );

    case 'GEN_PROGRESS':
      if (!state.generation.running) return state;
      return { ...state, generation: { ...state.generation, progress: { current: action.produced, total: action.total } } };

    case 'GEN_DONE': {
      const next = resetForNewDataset(state, {
        samples: action.samples,
        source: 'generated',
        fileName: null,
        seed: action.seed,
        createdAt: Date.now(),
      });
      const done: AppState = {
        ...next,
        generation: {
          running: false,
          startedAt: state.generation.startedAt,
          elapsedMs: action.elapsedMs,
          progress: { current: action.samples.length, total: action.samples.length },
        },
      };
      return withLog(done, 'success', {
        key: 'genDone',
        count: action.samples.length,
        elapsedMs: action.elapsedMs,
        counts: countByClass(action.samples),
        modelDiscarded: state.model !== null,
      });
    }

    case 'GEN_CANCELLED':
      return withLog(
        { ...state, generation: { ...state.generation, running: false, elapsedMs: action.elapsedMs } },
        'warn',
        action.forced ? { key: 'genCancelForced' } : { key: 'genCancelled', produced: action.produced },
      );

    case 'GEN_FAILED':
      return withLog({ ...state, generation: { ...state.generation, running: false } }, 'error', { key: 'genFailed', message: action.message });

    case 'DATASET_IMPORTED': {
      const next = resetForNewDataset(state, {
        samples: action.samples,
        source: 'imported',
        fileName: action.fileName,
        seed: null,
        createdAt: Date.now(),
      });
      return withLog({ ...next, generation: idleJob }, action.skipped ? 'warn' : 'success', {
        key: 'imported',
        count: action.samples.length,
        file: action.fileName,
        counts: countByClass(action.samples),
        skipped: action.skipped,
      });
    }

    case 'CLASS_TOGGLED': {
      const selected = { ...state.selectedClasses, [action.cls]: !state.selectedClasses[action.cls] };
      return withLog({ ...state, selectedClasses: selected }, 'info', { key: 'classToggled', cls: action.cls, included: selected[action.cls] });
    }

    case 'TRAIN_STARTED': {
      const c = action.config;
      return withLog(
        {
          ...state,
          training: {
            running: true,
            startedAt: Date.now(),
            elapsedMs: null,
            progress: { current: 0, total: c.iterations },
            curve: [],
            currentError: null,
            trainCount: null,
            testCount: null,
          },
        },
        'info',
        {
          key: 'trainStarted',
          count: action.sampleCount,
          classes: action.classes,
          iterations: c.iterations,
          learningRate: c.learningRate,
          errorThresh: c.errorThresh,
          hiddenLayers: c.hiddenLayers,
          testRatio: c.testRatio,
        },
      );
    }

    case 'TRAIN_SPLIT':
      return withLog({ ...state, training: { ...state.training, trainCount: action.trainCount, testCount: action.testCount } }, 'info', {
        key: 'trainSplit',
        trainCount: action.trainCount,
        testCount: action.testCount,
      });

    case 'TRAIN_PROGRESS':
      if (!state.training.running) return state;
      return {
        ...state,
        training: {
          ...state.training,
          progress: { current: action.iteration, total: action.total },
          currentError: action.error,
          curve: [...state.training.curve, ...action.points],
        },
      };

    case 'TRAIN_FINISHED': {
      const o = action.outcome;
      const training: TrainingRun = {
        ...state.training,
        running: false,
        elapsedMs: o.totalMs,
        curve: o.curve,
        currentError: Number.isFinite(o.finalError) ? o.finalError : null,
        trainCount: o.trainCount,
        testCount: o.testCount,
        progress: {
          current: o.status === 'done' ? state.training.progress?.total ?? o.finalIteration : o.finalIteration,
          total: state.training.progress?.total ?? o.finalIteration,
        },
      };
      if (o.status === 'cancelled') {
        return withLog({ ...state, training }, 'warn', { key: 'trainCancelled', epoch: o.finalIteration, error: o.finalError });
      }
      if (o.status === 'diverged' || !o.model || !o.evaluation) {
        return withLog({ ...state, training }, 'error', { key: 'trainDiverged', epoch: o.finalIteration });
      }
      const next: AppState = {
        ...state,
        training,
        model: { json: o.model, outcome: o, config: action.config, classes: action.classes, trainedAt: Date.now() },
        inference: { ...state.inference, result: null },
      };
      return withLog(next, 'success', {
        key: 'trainFinished',
        stoppedEarly: o.stoppedEarly,
        epoch: o.finalIteration,
        errorThresh: action.config.errorThresh,
        finalError: o.finalError,
        trainMs: o.trainMs,
        evalMs: o.evalMs,
        accuracy: o.evaluation.accuracy,
        correct: o.evaluation.correct,
        total: o.evaluation.total,
      });
    }

    case 'TRAIN_CANCEL_FORCED':
      return withLog({ ...state, training: { ...state.training, running: false } }, 'warn', { key: 'trainCancelForced' });

    case 'TRAIN_FAILED':
      return withLog({ ...state, training: { ...state.training, running: false } }, 'error', { key: 'trainFailed', message: action.message });

    case 'INFERENCE_INPUT_CHANGED': {
      const input = [...state.inference.input] as InferenceState['input'];
      input[action.index] = action.value;
      return { ...state, inference: { ...state.inference, input, expected: null, result: null } };
    }

    case 'INFERENCE_PRESET':
      return withLog(
        { ...state, inference: { input: action.rr.map(String) as InferenceState['input'], expected: action.expected, result: null } },
        'info',
        { key: 'inferencePreset', rr: action.rr, source: action.source },
      );

    case 'PREDICTED': {
      const p = action.prediction;
      return withLog(
        { ...state, inference: { ...state.inference, result: { rr: action.rr, prediction: p, elapsedMs: action.elapsedMs } } },
        'success',
        { key: 'predicted', rr: action.rr, label: p.label, confidence: p.confidence, elapsedMs: action.elapsedMs },
      );
    }

    case 'LOG':
      return withLog(state, action.level, action.message);

    case 'LOG_CLEARED':
      return { ...state, log: [] };

    default: {
      const never: never = action;
      return never;
    }
  }
}
