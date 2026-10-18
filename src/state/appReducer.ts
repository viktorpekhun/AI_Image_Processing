import { CLASS_SPECS, RHYTHM_CLASSES, type RhythmClass, type RRSequence, type Sample } from '../domain/classes';
import type { Prediction } from '../domain/normalize';
import type { EpochPoint, NetworkJSON, TrainConfig, TrainOutcome } from '../domain/training';
import { fmtDuration, fmtInt, fmtNum, fmtPct } from '../lib/format';

/* ------------------------------------------------------------------ types */

export type LogLevel = 'info' | 'success' | 'warn' | 'error';

export interface LogEntry {
  id: number;
  at: number;
  level: LogLevel;
  message: string;
}

export interface Progress {
  current: number;
  total: number;
}

export interface JobState {
  running: boolean;
  /** Date.now() when the job started — drives the live timer. */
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
  | { type: 'INFERENCE_PRESET'; rr: RRSequence; source: string; expected: RhythmClass | null }
  | { type: 'PREDICTED'; rr: RRSequence; prediction: Prediction; elapsedMs: number }
  | { type: 'LOG'; level: LogLevel; message: string }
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

function withLog(state: AppState, level: LogLevel, message: string): AppState {
  const entry: LogEntry = { id: state.logSeq + 1, at: Date.now(), level, message };
  const log = state.log.length >= MAX_LOG ? [...state.log.slice(1 - MAX_LOG), entry] : [...state.log, entry];
  return { ...state, log, logSeq: entry.id };
}

const classNames = (classes: readonly RhythmClass[]) => classes.map((c) => CLASS_SPECS[c].displayName).join(', ');

function countByClass(samples: readonly Sample[]): string {
  return RHYTHM_CLASSES.map((c) => `${CLASS_SPECS[c].displayName} ${fmtInt(samples.filter((s) => s.label === c).length)}`).join(', ');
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
        `Generation started: ${fmtInt(action.total)} sequences, seed ${action.seed} (Web Worker).`,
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
      const invalidated = state.model ? ' Previous model discarded (trained on old data).' : '';
      return withLog(
        done,
        'success',
        `Generated ${fmtInt(action.samples.length)} sequences in ${fmtDuration(action.elapsedMs)} (${countByClass(action.samples)}).${invalidated}`,
      );
    }

    case 'GEN_CANCELLED':
      return withLog(
        { ...state, generation: { ...state.generation, running: false, elapsedMs: action.elapsedMs } },
        'warn',
        action.forced
          ? 'Generation cancelled: worker did not respond in time and was restarted.'
          : `Generation cancelled after ${fmtInt(action.produced)} sequences; previous dataset kept.`,
      );

    case 'GEN_FAILED':
      return withLog({ ...state, generation: { ...state.generation, running: false } }, 'error', `Generation failed: ${action.message}`);

    case 'DATASET_IMPORTED': {
      const next = resetForNewDataset(state, {
        samples: action.samples,
        source: 'imported',
        fileName: action.fileName,
        seed: null,
        createdAt: Date.now(),
      });
      const skipped = action.skipped ? ` ${fmtInt(action.skipped)} invalid rows skipped.` : '';
      return withLog(
        { ...next, generation: idleJob },
        action.skipped ? 'warn' : 'success',
        `Loaded ${fmtInt(action.samples.length)} sequences from "${action.fileName}" (${countByClass(action.samples)}).${skipped}`,
      );
    }

    case 'CLASS_TOGGLED': {
      const selected = { ...state.selectedClasses, [action.cls]: !state.selectedClasses[action.cls] };
      const verb = selected[action.cls] ? 'included in' : 'excluded from';
      return withLog({ ...state, selectedClasses: selected }, 'info', `${CLASS_SPECS[action.cls].displayName} ${verb} the training set.`);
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
        `Training started on ${fmtInt(action.sampleCount)} sequences (${classNames(action.classes)}): ` +
          `${fmtInt(c.iterations)} epochs, learning rate ${c.learningRate}, error threshold ${c.errorThresh}, ` +
          `hidden layers [${c.hiddenLayers.join(', ')}], test share ${fmtPct(c.testRatio, 0)}.`,
      );
    }

    case 'TRAIN_SPLIT':
      return withLog(
        { ...state, training: { ...state.training, trainCount: action.trainCount, testCount: action.testCount } },
        'info',
        `Stratified split: ${fmtInt(action.trainCount)} training / ${fmtInt(action.testCount)} test sequences.`,
      );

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
        return withLog(
          { ...state, training },
          'warn',
          `Training cancelled at epoch ${fmtInt(o.finalIteration)} (error ${fmtNum(o.finalError, 5)}); previous model kept.`,
        );
      }
      if (o.status === 'diverged' || !o.model || !o.evaluation) {
        return withLog(
          { ...state, training },
          'error',
          `Training diverged at epoch ${fmtInt(o.finalIteration)} (error became NaN). Lower the learning rate and try again.`,
        );
      }
      const stop = o.stoppedEarly
        ? `stopped early at epoch ${fmtInt(o.finalIteration)} (error below ${action.config.errorThresh})`
        : `ran all ${fmtInt(o.finalIteration)} epochs`;
      const next: AppState = {
        ...state,
        training,
        model: { json: o.model, outcome: o, config: action.config, classes: action.classes, trainedAt: Date.now() },
        inference: { ...state.inference, result: null },
      };
      return withLog(
        next,
        'success',
        `Training finished: ${stop}, final error ${fmtNum(o.finalError, 5)}. ` +
          `Train ${fmtDuration(o.trainMs)}, evaluation ${fmtDuration(o.evalMs)}. ` +
          `Test accuracy ${fmtPct(o.evaluation.accuracy)} (${o.evaluation.correct}/${o.evaluation.total}).`,
      );
    }

    case 'TRAIN_CANCEL_FORCED':
      return withLog(
        { ...state, training: { ...state.training, running: false } },
        'warn',
        'Training worker did not respond to cancel in time and was restarted.',
      );

    case 'TRAIN_FAILED':
      return withLog({ ...state, training: { ...state.training, running: false } }, 'error', `Training failed: ${action.message}`);

    case 'INFERENCE_INPUT_CHANGED': {
      const input = [...state.inference.input] as InferenceState['input'];
      input[action.index] = action.value;
      return { ...state, inference: { ...state.inference, input, expected: null, result: null } };
    }

    case 'INFERENCE_PRESET':
      return withLog(
        { ...state, inference: { input: action.rr.map(String) as InferenceState['input'], expected: action.expected, result: null } },
        'info',
        `Inference input filled from ${action.source}: [${action.rr.join(', ')}] ms.`,
      );

    case 'PREDICTED': {
      const p = action.prediction;
      return withLog(
        { ...state, inference: { ...state.inference, result: { rr: action.rr, prediction: p, elapsedMs: action.elapsedMs } } },
        'success',
        `Classified [${action.rr.join(', ')}] ms as ${CLASS_SPECS[p.label].displayName} ` +
          `(confidence ${fmtPct(p.confidence)}) in ${fmtDuration(action.elapsedMs)}.`,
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
