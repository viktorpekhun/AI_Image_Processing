// Integration: split + features + brain.js network + metrics, exactly as the training worker runs them.
import { describe, expect, it } from 'vitest';
import { predict, trainNetwork, type TrainConfig, type TrainProgress } from '../../src/domain/training';
import { dataset } from './helpers';

const config = (over: Partial<TrainConfig> = {}): TrainConfig => ({ iterations: 2000, learningRate: 0.3, errorThresh: 0.0001, hiddenLayers: [8, 6], testRatio: 0.2, seed: 42, ...over });
const hooks = { progressIntervalMs: 0 };

describe('training', () => {
  it('trains a network that classifies the held-out test set well', async () => {
    const o = await trainNetwork(dataset(120), config(), hooks);
    expect(o.status).toBe('done');
    expect(o.trainCount).toBe(288);
    expect(o.testCount).toBe(72);
    expect(o.finalIteration).toBe(2000);
    expect(o.evaluation?.total).toBe(72);
    expect(o.evaluation!.accuracy).toBeGreaterThan(0.8);
  });

  it('records a curve whose epochs increase up to the last epoch', async () => {
    const o = await trainNetwork(dataset(30), config({ iterations: 400 }), hooks);
    const its = o.curve.map((p) => p.iteration);
    expect(its.every((v, i) => i === 0 || v > its[i - 1]!)).toBe(true);
    expect(its.at(-1)).toBe(400);
    expect(o.curve.every((p) => Number.isFinite(p.error) && p.error > 0)).toBe(true);
  });

  it('reports progress in batches without losing curve points', async () => {
    const reports: TrainProgress[] = [];
    const o = await trainNetwork(dataset(30), config({ iterations: 400 }), { progressIntervalMs: 0, onProgress: (p) => reports.push(p) });
    expect(reports.flatMap((r) => r.points)).toEqual(o.curve);
    expect(reports.at(-1)?.iteration).toBe(400);
  });

  it('stops early once the error falls below the threshold', async () => {
    const o = await trainNetwork(dataset(30), config({ iterations: 5000, errorThresh: 0.2 }), hooks);
    expect(o.stoppedEarly).toBe(true);
    expect(o.finalIteration).toBeLessThan(5000);
    expect(o.finalError).toBeLessThanOrEqual(0.2);
  });

  it('can be cancelled between slices and returns no model', async () => {
    let calls = 0;
    const o = await trainNetwork(dataset(30), config({ iterations: 5000 }), { ...hooks, shouldCancel: () => ++calls >= 3 });
    expect(o.status).toBe('cancelled');
    expect(o.model).toBeNull();
    expect(o.finalIteration).toBeLessThan(5000);
  });

  it('classifies with a saved model the same way every time', async () => {
    const o = await trainNetwork(dataset(60), config({ iterations: 1000 }), hooks);
    const a = predict(o.model!, [450, 440, 455, 445]);
    const b = predict(JSON.parse(JSON.stringify(o.model)), [450, 440, 455, 445]);
    expect(b).toEqual(a);
    expect(['normal', 'tachycardia', 'bradycardia']).toContain(a.label);
  });
});
