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

On Windows, `run.bat` starts the app without Node.js when `dist/` already exists (it serves it with `scripts/serve.ps1`, a small PowerShell web server); otherwise it installs dependencies and builds first. Options: `--rebuild`, `--port 4174`, `--no-browser`.

## Tests

```bash
npm test           # unit + integration tests (Vitest, tests/unit)
npm run test:e2e   # end-to-end tests in the installed Microsoft Edge (Playwright, tests/e2e)
npm run test:all   # typecheck + both suites
```

## Submission archive

```powershell
powershell -ExecutionPolicy Bypass -File scripts\package-submission.ps1 -Group <group> -Surname <surname> -Name <name> -Subject <subject>
```

Builds the app and creates `submission\<Group>.<Year>.<Surname>_<Name>.<Subject>.zip` with the folders `Звіт` (docs\*.docx), `Аплікація` (the project with `dist\` and `run.bat`) and `Інструкція` (docs\Інструкція_запуску.docx).

## Tech stack

React 19 + TypeScript 5.9 + Vite 8 · brain.js 2.0.0-beta.24 · Web Workers (module workers) · Recharts · Tailwind CSS 4.

## Pages

The app has three pages (hash routes, so Back/Forward and bookmarks work) and a log sidebar. Each page has its settings in a left column and its results on the right, and each page saves only its own results.

| Page | Settings (left) | Work area (right) | Save |
|---|---|---|---|
| **1 Dataset** `#/dataset`  | sequences per class, seed, Generate / Cancel, Load CSV / JSON, progress bar, timer | summary, class map, sequence table grouped by class, ⓘ dataset details | CSV, JSON, class map PNG |
| **2 Training** `#/training`  | class groups used for training, epochs, learning rate, error threshold, hidden layers, test share, Train / Cancel, progress bar, timer | live error curve, accuracy, confusion matrix with precision / recall / F1, ⓘ model details | model JSON, curve CSV, metrics CSV, curve PNG |
| **3 Classify** `#/classify`  | 4 RR intervals, examples, random sequence from the dataset | predicted rhythm, output scores, beat chart against the class bands | beat chart PNG |

- **Header:** page tabs with a short status (dataset size, live training %, test accuracy), a busy indicator, the **Logs** button with an unread count (red when it includes warnings or errors) and ⓘ About.
- **Log sidebar:** opens from the Logs button, closes with ×, Esc or the button. It does not block the page, so the log can be watched while training. Filter by level, save as TXT, clear.
- Generation and training run in Web Workers owned by the app shell, so a job keeps running while you switch pages; the tab shows its progress.
- **Languages:** English and Ukrainian, switched with the dropdown at the right of the header. The first visit follows the browser language; the choice is remembered. Numbers, percentages and durations use the selected locale (`95.8%` / `95,8%`, `2.37 s` / `2,37 с`), and Ukrainian text uses proper plural forms. Log entries are stored language-neutral, so switching the language re-translates the whole log, including the saved TXT. Exported CSV/JSON data stays in English.
- Pages that cannot be used yet (Training without data, Classify without a model) say why and link to the page that unlocks them.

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
  domain/      pure logic: classes, generator, normalize, split, metrics, training
  workers/     generator.worker.ts, trainer.worker.ts, typed message protocol, factories
  hooks/       useWorkerChannel (generic), useGenerator, useTrainer, useHashRoute
  i18n/        en.ts (reference dictionary), uk.ts (typed against it), locale-aware formatting, provider
  state/       appReducer (single useReducer), form parsing/validation
  pages/       DatasetPage, TrainingPage, ClassifyPage
  components/  dataset/, training/, log/ (sidebar), charts/, controls/, layout/ (header, page layout)
  export/      CSV / JSON / PNG export, dataset import
```

## Why Web Workers (measured during development, headless Edge, production build)

The same training job was run once in a worker and once directly on the main thread:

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
