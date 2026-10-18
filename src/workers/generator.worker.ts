import type { Sample } from '../domain/classes';
import { datasetSize, generateDataset } from '../domain/generator';
import { yieldToEventLoop } from '../lib/yield';
import { errorMessage, PROGRESS_INTERVAL_MS, type GeneratorRequest, type GeneratorResponse, type WorkerScope } from './protocol';

const ctx = self as unknown as WorkerScope<GeneratorRequest, GeneratorResponse>;

/** How often (in samples) to check the clock / yield for a cancel message. */
const CHECK_EVERY = 500;

let activeId = -1;
let cancelRequested = false;

async function generate(requestId: number, options: Extract<GeneratorRequest, { type: 'generate' }>['options']) {
  activeId = requestId;
  cancelRequested = false;
  const t0 = performance.now();
  const total = datasetSize(options);
  const samples: Sample[] = [];
  let lastReport = 0;

  for (const sample of generateDataset(options)) {
    samples.push(sample);
    if (samples.length % CHECK_EVERY !== 0) continue;
    const now = performance.now();
    if (now - lastReport >= PROGRESS_INTERVAL_MS) {
      lastReport = now;
      ctx.postMessage({ type: 'gen:progress', requestId, produced: samples.length, total, elapsedMs: now - t0 });
    }
    await yieldToEventLoop();
    if (cancelRequested || activeId !== requestId) {
      ctx.postMessage({ type: 'gen:cancelled', requestId, produced: samples.length, elapsedMs: performance.now() - t0 });
      return;
    }
  }
  const elapsedMs = performance.now() - t0;
  ctx.postMessage({ type: 'gen:progress', requestId, produced: total, total, elapsedMs });
  ctx.postMessage({ type: 'gen:done', requestId, samples, elapsedMs });
}

ctx.onmessage = (event) => {
  const msg = event.data;
  switch (msg.type) {
    case 'generate':
      generate(msg.requestId, msg.options).catch((err: unknown) =>
        ctx.postMessage({ type: 'gen:error', requestId: msg.requestId, message: errorMessage(err) }),
      );
      break;
    case 'cancel':
      if (msg.requestId === activeId) cancelRequested = true;
      break;
    default: {
      const never: never = msg;
      throw new Error(`Unknown message ${JSON.stringify(never)}`);
    }
  }
};
