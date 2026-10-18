import { predict, trainNetwork } from '../domain/training';
import { errorMessage, PROGRESS_INTERVAL_MS, type TrainerRequest, type TrainerResponse, type WorkerScope } from './protocol';

const ctx = self as unknown as WorkerScope<TrainerRequest, TrainerResponse>;

let activeId = -1;
let cancelRequested = false;

async function train(msg: Extract<TrainerRequest, { type: 'train' }>) {
  const { requestId } = msg;
  activeId = requestId;
  cancelRequested = false;
  const outcome = await trainNetwork(msg.samples, msg.config, {
    yieldBetweenSlices: true,
    progressIntervalMs: PROGRESS_INTERVAL_MS,
    shouldCancel: () => cancelRequested || activeId !== requestId,
    onStarted: (trainCount, testCount) => ctx.postMessage({ type: 'train:started', requestId, trainCount, testCount }),
    onProgress: (p) => ctx.postMessage({ type: 'train:progress', requestId, ...p }),
  });
  ctx.postMessage({ type: 'train:finished', requestId, outcome });
}

ctx.onmessage = (event) => {
  const msg = event.data;
  switch (msg.type) {
    case 'train':
      train(msg).catch((err: unknown) => ctx.postMessage({ type: 'trainer:error', requestId: msg.requestId, message: errorMessage(err) }));
      break;
    case 'cancel':
      if (msg.requestId === activeId) cancelRequested = true;
      break;
    case 'predict': {
      try {
        const t0 = performance.now();
        const prediction = predict(msg.model, msg.rr);
        ctx.postMessage({ type: 'predict:done', requestId: msg.requestId, rr: msg.rr, prediction, elapsedMs: performance.now() - t0 });
      } catch (err) {
        ctx.postMessage({ type: 'trainer:error', requestId: msg.requestId, message: errorMessage(err) });
      }
      break;
    }
    default: {
      const never: never = msg;
      throw new Error(`Unknown message ${JSON.stringify(never)}`);
    }
  }
};
