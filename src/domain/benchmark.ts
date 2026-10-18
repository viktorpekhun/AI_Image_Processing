import type { Sample } from './classes';
import type { TrainConfig, TrainOutcome } from './training';
import { createTrainerWorker } from '../workers/factories';
import type { TrainerRequest, TrainerResponse } from '../workers/protocol';

export type BenchmarkMode = 'worker' | 'main-thread';

export interface FrameStats {
  frames: number;
  /** Longest gap between two rendered frames — how long the UI was frozen. */
  maxGapMs: number;
  /** Frames that took longer than 50 ms (the "long task" threshold). */
  longFrames: number;
  /** Frames missed relative to a 60 Hz display. */
  droppedFrames: number;
}

export interface BenchmarkResult {
  mode: BenchmarkMode;
  outcome: TrainOutcome;
  /** Wall-clock time seen by the UI thread, including worker start-up and messaging. */
  wallMs: number;
  frames: FrameStats;
}

const FRAME_MS = 1000 / 60;

export const nextFrame = () => new Promise<number>((resolve) => requestAnimationFrame(resolve));

/** Records the time between animation frames until the returned stop function is called. */
export function startFrameProbe(): () => FrameStats {
  const gaps: number[] = [];
  let last = performance.now();
  let id = requestAnimationFrame(function tick(t) {
    gaps.push(t - last);
    last = t;
    id = requestAnimationFrame(tick);
  });
  return () => {
    cancelAnimationFrame(id);
    // The final gap is still open if the thread was blocked right up to now.
    gaps.push(performance.now() - last);
    return {
      frames: gaps.length,
      maxGapMs: Math.max(0, ...gaps),
      longFrames: gaps.filter((g) => g > 50).length,
      droppedFrames: gaps.reduce((sum, g) => sum + Math.max(0, Math.round(g / FRAME_MS) - 1), 0),
    };
  };
}

/** Same training job in a fresh dedicated worker; the UI thread only waits for the result. */
export function trainInWorker(samples: Sample[], config: TrainConfig): Promise<TrainOutcome> {
  return new Promise((resolve, reject) => {
    const worker = createTrainerWorker();
    worker.onmessage = (event: MessageEvent<TrainerResponse>) => {
      const msg = event.data;
      if (msg.type === 'train:finished') {
        worker.terminate();
        resolve(msg.outcome);
      } else if (msg.type === 'trainer:error') {
        worker.terminate();
        reject(new Error(msg.message));
      }
    };
    worker.onerror = (e) => {
      worker.terminate();
      reject(new Error(e.message || 'Worker failed'));
    };
    const request: TrainerRequest = { type: 'train', requestId: 1, samples, config };
    worker.postMessage(request);
  });
}

/**
 * Same training job directly on the UI thread, with no yielding — the naive
 * implementation. brain.js is loaded lazily so it stays out of the main bundle.
 */
export async function trainOnMainThread(samples: Sample[], config: TrainConfig): Promise<TrainOutcome> {
  const { trainNetwork } = await import('./training');
  return trainNetwork(samples, config, { yieldBetweenSlices: false, progressIntervalMs: Number.POSITIVE_INFINITY });
}

export async function runBenchmark(mode: BenchmarkMode, samples: Sample[], config: TrainConfig): Promise<BenchmarkResult> {
  // Load code and let the "running" state paint before measuring.
  if (mode === 'main-thread') await import('./training');
  await nextFrame();
  await nextFrame();

  const stopProbe = startFrameProbe();
  const t0 = performance.now();
  const outcome = mode === 'worker' ? await trainInWorker(samples, config) : await trainOnMainThread(samples, config);
  const wallMs = performance.now() - t0;
  await nextFrame();
  return { mode, outcome, wallMs, frames: stopProbe() };
}
