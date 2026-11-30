import { useCallback, useRef, type Dispatch } from 'react';
import { datasetSize, type GenerateOptions } from '../domain/generator';
import type { Action } from '../state/appReducer';
import { createGeneratorWorker } from '../workers/factories';
import type { GeneratorRequest, GeneratorResponse } from '../workers/protocol';
import { useWorkerChannel } from './useWorkerChannel';

/** If the worker does not acknowledge a cancel within this time it is terminated. */
const CANCEL_TIMEOUT_MS = 500;

export function useGenerator(dispatch: Dispatch<Action>) {
  const activeId = useRef<number | null>(null);
  const seedRef = useRef(0);
  const cancelTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const finish = () => {
    activeId.current = null;
    if (cancelTimer.current) clearTimeout(cancelTimer.current);
    cancelTimer.current = null;
  };

  const channel = useWorkerChannel<GeneratorRequest, GeneratorResponse>(createGeneratorWorker, (msg) => {
    if (msg.requestId !== activeId.current) return; // stale message from an older request
    switch (msg.type) {
      case 'gen:progress':
        dispatch({ type: 'GEN_PROGRESS', produced: msg.produced, total: msg.total });
        break;
      case 'gen:done':
        finish();
        dispatch({ type: 'GEN_DONE', samples: msg.samples, elapsedMs: msg.elapsedMs, seed: seedRef.current });
        break;
      case 'gen:cancelled':
        finish();
        dispatch({ type: 'GEN_CANCELLED', produced: msg.produced, elapsedMs: msg.elapsedMs, forced: false });
        break;
      case 'gen:error':
        finish();
        dispatch({ type: 'GEN_FAILED', message: msg.message });
        break;
    }
  });

  const start = useCallback(
    (options: GenerateOptions) => {
      const requestId = channel.nextRequestId();
      activeId.current = requestId;
      seedRef.current = options.seed;
      dispatch({ type: 'GEN_STARTED', total: datasetSize(options), seed: options.seed });
      channel.post({ type: 'generate', requestId, options });
    },
    [channel, dispatch],
  );

  const cancel = useCallback(() => {
    const requestId = activeId.current;
    if (requestId === null) return;
    channel.post({ type: 'cancel', requestId });
    cancelTimer.current = setTimeout(() => {
      if (activeId.current !== requestId) return;
      finish();
      channel.restart();
      dispatch({ type: 'GEN_CANCELLED', produced: 0, elapsedMs: null, forced: true });
    }, CANCEL_TIMEOUT_MS);
  }, [channel, dispatch]);

  return { start, cancel };
}
