import type { RRSequence, Sample } from '../domain/classes';
import type { GenerateOptions } from '../domain/generator';
import type { Prediction } from '../domain/normalize';
import type { NetworkJSON, TrainConfig, TrainOutcome, TrainProgress } from '../domain/training';

/*
 * Every message carries a requestId. The UI drops any response whose id is not
 * the current one, which neutralizes StrictMode double-mounts, repeated clicks
 * and late messages from cancelled runs.
 * Only plain objects/arrays cross the boundary (structured clone).
 */

/* ---------- main -> generator ---------- */
export type GeneratorRequest =
  | { type: 'generate'; requestId: number; options: GenerateOptions }
  | { type: 'cancel'; requestId: number };

/* ---------- generator -> main ---------- */
export type GeneratorResponse =
  | { type: 'gen:progress'; requestId: number; produced: number; total: number; elapsedMs: number }
  | { type: 'gen:done'; requestId: number; samples: Sample[]; elapsedMs: number }
  | { type: 'gen:cancelled'; requestId: number; produced: number; elapsedMs: number }
  | { type: 'gen:error'; requestId: number; message: string };

/* ---------- main -> trainer ---------- */
export type TrainerRequest =
  | { type: 'train'; requestId: number; samples: Sample[]; config: TrainConfig }
  | { type: 'cancel'; requestId: number }
  | { type: 'predict'; requestId: number; rr: RRSequence; model: NetworkJSON };

/* ---------- trainer -> main ---------- */
export type TrainerResponse =
  | { type: 'train:started'; requestId: number; trainCount: number; testCount: number }
  | ({ type: 'train:progress'; requestId: number } & TrainProgress)
  | { type: 'train:finished'; requestId: number; outcome: TrainOutcome }
  | { type: 'predict:done'; requestId: number; rr: RRSequence; prediction: Prediction; elapsedMs: number }
  | { type: 'trainer:error'; requestId: number; message: string };

/** Minimal typed view of the worker global scope (keeps the DOM lib only). */
export interface WorkerScope<Req, Res> {
  postMessage(message: Res): void;
  onmessage: ((event: MessageEvent<Req>) => void) | null;
}

export const PROGRESS_INTERVAL_MS = 100;

export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
