import { NeuralNetwork } from 'brain.js';
import type { RRSequence, Sample } from './classes';
import { evaluate, type EvaluationResult } from './metrics';
import { FEATURE_COUNT, labelToOutput, outputToPrediction, toFeatures, type Prediction } from './normalize';
import { stratifiedSplit } from './split';
import { yieldToEventLoop } from '../lib/yield';

type Net = NeuralNetwork<number[], number[]>;
export type NetworkJSON = ReturnType<Net['toJSON']>;

export interface TrainConfig {
  /** Shown as "epochs" in the UI: one iteration = one pass over the training set. */
  readonly iterations: number;
  readonly learningRate: number;
  readonly errorThresh: number;
  readonly hiddenLayers: readonly number[];
  readonly testRatio: number;
  readonly seed: number;
}

export interface EpochPoint {
  iteration: number;
  error: number;
}

export interface TrainProgress {
  iteration: number;
  total: number;
  error: number;
  /** Curve points recorded since the previous progress report. */
  points: EpochPoint[];
  elapsedMs: number;
}

export interface TrainHooks {
  onStarted?: (trainCount: number, testCount: number) => void;
  onProgress?: (p: TrainProgress) => void;
  shouldCancel?: () => boolean;
  /**
   * true  – await a macrotask between slices so pending messages (cancel) are delivered.
   * false – run every slice back to back; blocks the calling thread (used by the benchmark).
   */
  yieldBetweenSlices: boolean;
  /** Minimum wall-clock gap between onProgress calls. */
  progressIntervalMs: number;
}

export type TrainStatus = 'done' | 'cancelled' | 'diverged';

export interface TrainOutcome {
  status: TrainStatus;
  model: NetworkJSON | null;
  evaluation: EvaluationResult | null;
  curve: EpochPoint[];
  trainCount: number;
  testCount: number;
  finalIteration: number;
  finalError: number;
  stoppedEarly: boolean;
  trainMs: number;
  evalMs: number;
  totalMs: number;
}

/** Number of slices the run is divided into; also the resolution of the error curve. */
const SLICES = 200;

/**
 * Trains in slices: brain.js `train()` is a blocking loop, but weights persist
 * between calls on the same instance. Calling it repeatedly with a small iteration
 * count gives us real progress, a curve, and a point to check for cancellation.
 * Note: `train()` reports iterations per call, so the cumulative count is kept here.
 */
export async function trainNetwork(samples: readonly Sample[], config: TrainConfig, hooks: TrainHooks): Promise<TrainOutcome> {
  const t0 = performance.now();
  const { train, test } = stratifiedSplit(samples, config.testRatio, config.seed);
  hooks.onStarted?.(train.length, test.length);

  const data = train.map((s) => ({ input: toFeatures(s.rr), output: labelToOutput(s.label) }));
  const net: Net = new NeuralNetwork({
    inputSize: FEATURE_COUNT,
    outputSize: 3,
    hiddenLayers: [...config.hiddenLayers],
  });

  const sliceSize = Math.max(1, Math.ceil(config.iterations / SLICES));
  const curve: EpochPoint[] = [];
  let pending: EpochPoint[] = [];
  let iteration = 0;
  let error = Number.NaN;
  let status: TrainStatus = 'done';
  let stoppedEarly = false;
  let lastReport = 0;

  const report = (force: boolean) => {
    const now = performance.now();
    if (!hooks.onProgress || pending.length === 0) return;
    if (!force && now - lastReport < hooks.progressIntervalMs) return;
    lastReport = now;
    hooks.onProgress({ iteration, total: config.iterations, error, points: pending, elapsedMs: now - t0 });
    pending = [];
  };

  while (iteration < config.iterations) {
    const state = net.train(data, {
      iterations: Math.min(sliceSize, config.iterations - iteration),
      learningRate: config.learningRate,
      errorThresh: config.errorThresh,
      log: false,
    });
    iteration += state.iterations;
    error = state.error;

    if (!Number.isFinite(error)) {
      status = 'diverged';
      break;
    }
    const point = { iteration, error };
    curve.push(point);
    pending.push(point);

    if (error <= config.errorThresh) {
      stoppedEarly = iteration < config.iterations;
      break;
    }
    report(false);
    if (hooks.yieldBetweenSlices) await yieldToEventLoop();
    if (hooks.shouldCancel?.()) {
      status = 'cancelled';
      break;
    }
  }
  report(true);
  const t1 = performance.now();

  let evaluation: EvaluationResult | null = null;
  if (status === 'done') {
    evaluation = evaluate(test.map((s) => ({ actual: s.label, predicted: outputToPrediction(net.run(toFeatures(s.rr))).label })));
  }
  const t2 = performance.now();

  return {
    status,
    model: status === 'done' ? net.toJSON() : null,
    evaluation,
    curve,
    trainCount: train.length,
    testCount: test.length,
    finalIteration: iteration,
    finalError: error,
    stoppedEarly,
    trainMs: t1 - t0,
    evalMs: t2 - t1,
    totalMs: t2 - t0,
  };
}

export function predict(model: NetworkJSON, rr: RRSequence): Prediction {
  const net: Net = new NeuralNetwork();
  net.fromJSON(model);
  return outputToPrediction(net.run(toFeatures(rr)));
}
