import { describe, expect, it } from 'vitest';
import type { TrainOutcome } from '../../src/domain/training';
import { appReducer, initialState, type AppState } from '../../src/state/appReducer';
import { dataset } from './helpers';

const config = { iterations: 100, learningRate: 0.3, errorThresh: 0.005, hiddenLayers: [8, 6], testRatio: 0.2, seed: 1 };
const outcome = (over: Partial<TrainOutcome> = {}): TrainOutcome => ({
  status: 'done',
  model: { fake: true } as never,
  evaluation: { accuracy: 0.9, correct: 9, total: 10, matrix: {} as never, perClass: {} as never },
  curve: [{ iteration: 100, error: 0.01 }],
  trainCount: 40,
  testCount: 10,
  finalIteration: 100,
  finalError: 0.01,
  stoppedEarly: false,
  trainMs: 5,
  evalMs: 1,
  totalMs: 6,
  ...over,
});

const trained = (): AppState => {
  let s = appReducer(initialState, { type: 'GEN_DONE', samples: dataset(10), elapsedMs: 1, seed: 1 });
  s = appReducer(s, { type: 'TRAIN_STARTED', config, sampleCount: 30, classes: ['normal', 'tachycardia', 'bradycardia'] });
  return appReducer(s, { type: 'TRAIN_FINISHED', outcome: outcome(), config, classes: ['normal', 'tachycardia', 'bradycardia'] });
};

describe('application state', () => {
  it('stores a generated dataset and logs it', () => {
    const s = appReducer(initialState, { type: 'GEN_DONE', samples: dataset(10), elapsedMs: 2, seed: 7 });
    expect(s.dataset?.samples).toHaveLength(30);
    expect(s.dataset?.seed).toBe(7);
    expect(s.log.at(-1)?.message).toMatchObject({ key: 'genDone', count: 30, modelDiscarded: false });
  });

  it('discards the trained model when a new dataset arrives', () => {
    const s = trained();
    expect(s.model).not.toBeNull();
    const next = appReducer(s, { type: 'GEN_DONE', samples: dataset(5), elapsedMs: 1, seed: 2 });
    expect(next.model).toBeNull();
    expect(next.log.at(-1)?.message).toMatchObject({ key: 'genDone', modelDiscarded: true });
  });

  it('keeps the previous model when training is cancelled', () => {
    const s = trained();
    let next = appReducer(s, { type: 'TRAIN_STARTED', config, sampleCount: 30, classes: ['normal', 'tachycardia'] });
    next = appReducer(next, { type: 'TRAIN_FINISHED', outcome: outcome({ status: 'cancelled', model: null, evaluation: null }), config, classes: ['normal', 'tachycardia'] });
    expect(next.model).toBe(s.model);
    expect(next.training.running).toBe(false);
    expect(next.log.at(-1)).toMatchObject({ level: 'warn', message: { key: 'trainCancelled' } });
  });

  it('reports a diverged training as an error and keeps no new model', () => {
    let s = appReducer(initialState, { type: 'TRAIN_STARTED', config, sampleCount: 30, classes: ['normal', 'tachycardia'] });
    s = appReducer(s, { type: 'TRAIN_FINISHED', outcome: outcome({ status: 'diverged', model: null, evaluation: null, finalError: NaN }), config, classes: ['normal', 'tachycardia'] });
    expect(s.model).toBeNull();
    expect(s.log.at(-1)).toMatchObject({ level: 'error', message: { key: 'trainDiverged' } });
  });

  it('ignores late progress messages after the job has finished', () => {
    const s = trained();
    expect(appReducer(s, { type: 'TRAIN_PROGRESS', iteration: 5, total: 100, error: 1, points: [] })).toBe(s);
    expect(appReducer(s, { type: 'GEN_PROGRESS', produced: 1, total: 2 })).toBe(s);
  });

  it('clears the previous classification when an input changes', () => {
    let s = appReducer(initialState, { type: 'PREDICTED', rr: [800, 800, 800, 800], prediction: { label: 'normal', confidence: 0.9, scores: { normal: 0.9, tachycardia: 0, bradycardia: 0.1 } }, elapsedMs: 0.1 });
    expect(s.inference.result).not.toBeNull();
    s = appReducer(s, { type: 'INFERENCE_INPUT_CHANGED', index: 0, value: '810' });
    expect(s.inference.result).toBeNull();
  });

  it('keeps at most 500 log entries and can clear them', () => {
    let s = initialState;
    for (let i = 0; i < 520; i++) s = appReducer(s, { type: 'LOG', level: 'info', message: { key: 'saved', file: `f${i}` } });
    expect(s.log).toHaveLength(500);
    expect(s.log[0]?.message).toEqual({ key: 'saved', file: 'f20' });
    expect(appReducer(s, { type: 'LOG_CLEARED' }).log).toHaveLength(0);
  });
});
