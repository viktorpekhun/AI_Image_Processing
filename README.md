# Heart Rhythm Classifier

Topic 6: generate sequences of 4 numbers that represent **normal**, **tachycardia** (fast) and **bradycardia** (slow) heart rhythms, train a simple neural network on them and classify new sequences — entirely in the browser.

Each sequence is **4 consecutive RR intervals** (time between heartbeats, ms; heart rate = 60 000 / RR). Data generation and training run in **Web Workers**, so the UI stays responsive.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build
```

Requires Node 20.19+ or 22.12+. `.npmrc` sets `legacy-peer-deps=true` so brain.js's optional `gpu.js` peer (and its native `gl` addon) is not installed — the app only uses the CPU network.

## Tech stack

React 19 + TypeScript 5.9 + Vite 8 · brain.js 2.0.0-beta.24 · Web Workers (module workers) · Recharts · Tailwind CSS 4.

## Features

| Requirement | Where |
|---|---|
| Data generation, >250 sequences (default 3 × 120) | Step 1 *Dataset* — runs in `generator.worker.ts` |
| Data grouping / choosing classes for training | Step 2 *Training data groups*; class tabs in *Dataset overview* |
| Epochs and learning rate controls (+ error threshold, hidden layers, test share) | Step 3 *Neural network training* |
| Classify a 4-number sequence | Step 4 *Classify a sequence* |
| Real progress bar (sequences / epochs reported by the worker) | Steps 1 and 3 |
| Execution timer (measured inside the worker) | Steps 1 and 3 |
| Operation log (UI + save as TXT) | *Operation log* |
| Info icon with dataset / model details | ⓘ buttons in the header, *Dataset overview*, *Training results*, *Benchmark* |
| Save results | Dataset CSV/JSON, model JSON, curve CSV, metrics CSV, log TXT, chart PNGs |
| Load data | *Load CSV / JSON…* (accepts the app's own exports) |
| Parallelism evidence | *Parallelism benchmark*: same job in a worker vs on the main thread |

## Algorithm

1. **Generation** (`src/domain/generator.ts`): per sample, draw a mean RR and a beat-to-beat SD from the class band, then `rr_i = meanRR + N(0, sd) + trend·i`, clamped to 300–1500 ms. Seeded (mulberry32), so a seed reproduces the dataset.

   | Class | bpm | mean RR, ms | SD, ms |
   |---|---|---|---|
   | Normal | 58–102 | 588–1034 | 20–50 |
   | Tachycardia | 98–180 | 333–612 | 8–25 |
   | Bradycardia | 40–62 | 968–1500 | 25–60 |

   Bands overlap on purpose (±2 bpm around the clinical 60/100 cutoffs), so the task is not trivially separable.
2. **Features** (`src/domain/normalize.ts`): 7 values in [0, 1] — the 4 RR intervals and their mean min–max scaled over a fixed 300–1500 ms domain, plus SD/150 and range/300. Fixed constants mean training and inference cannot drift apart.
3. **Split** (`src/domain/split.ts`): stratified 80/20 train/test.
4. **Training** (`src/domain/training.ts`): brain.js `NeuralNetwork` 7 → 8 → 6 → 3 (sigmoid). brain.js `train()` is a blocking loop, so it is called in **200 slices** (weights persist between calls); between slices the worker reports progress (≤ 10 messages/s) and yields via `MessageChannel` so a *cancel* message can arrive.
5. **Evaluation** (`src/domain/metrics.ts`): accuracy, 3×3 confusion matrix, per-class precision / recall / F1 on the test set.

## Project structure

```
src/
  domain/      pure logic: classes, generator, normalize, split, metrics, training, benchmark
  workers/     generator.worker.ts, trainer.worker.ts, typed message protocol, factories
  hooks/       useWorkerChannel (generic), useGenerator, useTrainer
  state/       appReducer (single useReducer), form parsing/validation
  components/  panels, charts, controls, layout
  export/      CSV / JSON / PNG export, dataset import
```

## Measured results (headless Edge, production build, default settings)

| | Web Worker | Main thread |
|---|---|---|
| Training time (10 000 epochs, 288 sequences) | ≈ 4.2 s | ≈ 4.1 s |
| Longest UI freeze | **11 ms** | **≈ 4.1 s** |
| Dropped frames | 0 | ≈ 245 |
| Test accuracy | 92–96 % | 92–96 % |

The worker does not make training faster — it keeps the page responsive. Errors in the confusion matrix fall only between neighbouring classes (brady ↔ normal, normal ↔ tachy); brady ↔ tachy confusion is zero.

Two engineering notes from development:
- Yielding with `setTimeout(0)` between 200 slices cost 0.8–3 s per run (nested-timer clamping, ~15 ms Windows timer resolution); `MessageChannel` costs ~26 ms in total.
- Re-rendering every panel on each progress message made the UI stutter (p95 frame 40 ms in production, 381 ms in dev). Memoizing panels that don't change during training brought it to 10 ms / 30 ms.
