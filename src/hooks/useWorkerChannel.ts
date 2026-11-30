import { useCallback, useEffect, useMemo, useRef } from 'react';

export interface WorkerChannel<Req> {
  post: (message: Req) => void;
  /** Terminates the worker and starts a fresh one (hard cancel). */
  restart: () => void;
  nextRequestId: () => number;
}

/**
 * Owns one Web Worker for the lifetime of the component.
 * The worker is created in an effect (not during render) and terminated in cleanup,
 * so the StrictMode mount -> unmount -> mount cycle leaks nothing. Nothing is posted
 * at mount time; work only starts from user actions.
 */
export function useWorkerChannel<Req, Res>(factory: () => Worker, onMessage: (message: Res) => void): WorkerChannel<Req> {
  const workerRef = useRef<Worker | null>(null);
  const factoryRef = useRef(factory);
  const handlerRef = useRef(onMessage);
  const requestIdRef = useRef(0);

  // Keep the latest handler without re-attaching listeners on every render.
  useEffect(() => {
    handlerRef.current = onMessage;
  });

  const spawn = useCallback(() => {
    const worker = factoryRef.current();
    worker.onmessage = (event: MessageEvent<Res>) => handlerRef.current(event.data);
    worker.onerror = (event) => {
      console.error('Worker error', event);
    };
    workerRef.current = worker;
    return worker;
  }, []);

  useEffect(() => {
    spawn();
    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, [spawn]);

  const post = useCallback(
    (message: Req) => {
      (workerRef.current ?? spawn()).postMessage(message);
    },
    [spawn],
  );

  const restart = useCallback(() => {
    workerRef.current?.terminate();
    spawn();
  }, [spawn]);

  const nextRequestId = useCallback(() => ++requestIdRef.current, []);

  return useMemo(() => ({ post, restart, nextRequestId }), [post, restart, nextRequestId]);
}
