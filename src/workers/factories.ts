/*
 * Vite detects workers only from this literal `new Worker(new URL(...), ...)` form,
 * bundles each worker separately, and emits it as an ES module.
 */
export const createGeneratorWorker = () => new Worker(new URL('./generator.worker.ts', import.meta.url), { type: 'module', name: 'generator' });

export const createTrainerWorker = () => new Worker(new URL('./trainer.worker.ts', import.meta.url), { type: 'module', name: 'trainer' });
