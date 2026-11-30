import { useCallback, useRef, type Dispatch } from 'react';
import type { RhythmClass, RRSequence, Sample } from '../domain/classes';
import type { NetworkJSON, TrainConfig } from '../domain/training';
import type { Action } from '../state/appReducer';
import { createTrainerWorker } from '../workers/factories';
import type { TrainerRequest, TrainerResponse } from '../workers/protocol';
import { useWorkerChannel } from './useWorkerChannel';

const CANCEL_TIMEOUT_MS = 500;

interface ActiveTraining {
  requestId: number;
  config: TrainConfig;
  classes: RhythmClass[];
}

export function useTrainer(dispatch: Dispatch<Action>) {
  const active = useRef<ActiveTraining | null>(null);
  const predictId = useRef<number | null>(null);
  const cancelTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const finish = () => {
    active.current = null;
    if (cancelTimer.current) clearTimeout(cancelTimer.current);
    cancelTimer.current = null;
  };

  const channel = useWorkerChannel<TrainerRequest, TrainerResponse>(createTrainerWorker, (msg) => {
    if (msg.type === 'predict:done') {
      if (msg.requestId !== predictId.current) return;
      predictId.current = null;
      dispatch({ type: 'PREDICTED', rr: msg.rr, prediction: msg.prediction, elapsedMs: msg.elapsedMs });
      return;
    }
    if (msg.type === 'trainer:error' && msg.requestId === predictId.current) {
      predictId.current = null;
      dispatch({ type: 'LOG', level: 'error', message: { key: 'predictFailed', message: msg.message } });
      return;
    }
    const run = active.current;
    if (!run || msg.requestId !== run.requestId) return; // stale message from an older run
    switch (msg.type) {
      case 'train:started':
        dispatch({ type: 'TRAIN_SPLIT', trainCount: msg.trainCount, testCount: msg.testCount });
        break;
      case 'train:progress':
        dispatch({ type: 'TRAIN_PROGRESS', iteration: msg.iteration, total: msg.total, error: msg.error, points: msg.points });
        break;
      case 'train:finished':
        finish();
        dispatch({ type: 'TRAIN_FINISHED', outcome: msg.outcome, config: run.config, classes: run.classes });
        break;
      case 'trainer:error':
        finish();
        dispatch({ type: 'TRAIN_FAILED', message: msg.message });
        break;
    }
  });

  const train = useCallback(
    (samples: Sample[], config: TrainConfig, classes: RhythmClass[]) => {
      const requestId = channel.nextRequestId();
      active.current = { requestId, config, classes };
      dispatch({ type: 'TRAIN_STARTED', config, sampleCount: samples.length, classes });
      channel.post({ type: 'train', requestId, samples, config });
    },
    [channel, dispatch],
  );

  const cancel = useCallback(() => {
    const run = active.current;
    if (!run) return;
    channel.post({ type: 'cancel', requestId: run.requestId });
    cancelTimer.current = setTimeout(() => {
      if (active.current?.requestId !== run.requestId) return;
      finish();
      channel.restart();
      dispatch({ type: 'TRAIN_CANCEL_FORCED' });
    }, CANCEL_TIMEOUT_MS);
  }, [channel, dispatch]);

  const predict = useCallback(
    (model: NetworkJSON, rr: RRSequence) => {
      const requestId = channel.nextRequestId();
      predictId.current = requestId;
      channel.post({ type: 'predict', requestId, rr, model });
    },
    [channel],
  );

  return { train, cancel, predict };
}
