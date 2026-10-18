import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react';
import { AppHeader } from './components/layout/AppHeader';
import { BenchmarkPanel } from './components/panels/BenchmarkPanel';
import { ClassSelectionPanel } from './components/panels/ClassSelectionPanel';
import { DatasetPanel } from './components/panels/DatasetPanel';
import { ExportPanel, type ExportKind } from './components/panels/ExportPanel';
import { GenerationPanel } from './components/panels/GenerationPanel';
import { InferencePanel } from './components/panels/InferencePanel';
import { LogPanel } from './components/panels/LogPanel';
import { ResultsPanel } from './components/panels/ResultsPanel';
import { TrainingPanel } from './components/panels/TrainingPanel';
import type { RRSequence } from './domain/classes';
import type { TrainConfig } from './domain/training';
import { curveToCsv, datasetToCsv, evaluationToCsv, logToText } from './export/csv';
import { downloadText, timestampedName } from './export/download';
import { importDatasetFile } from './export/importDataset';
import { buildDatasetExport, buildModelExport, toJson } from './export/json';
import { useGenerator } from './hooks/useGenerator';
import { useTrainer } from './hooks/useTrainer';
import { appReducer, initialState, type LogLevel } from './state/appReducer';
import { parseGenForm, parseInferenceForm, parseTrainForm, selectTrainingData } from './state/forms';

const DEFAULT_SEED = 42;

export default function App() {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const generator = useGenerator(dispatch);
  const trainer = useTrainer(dispatch);

  const genParsed = useMemo(() => parseGenForm(state.genForm), [state.genForm]);
  const trainParsed = useMemo(() => parseTrainForm(state.trainForm), [state.trainForm]);
  const inferenceParsed = useMemo(() => parseInferenceForm(state.inference.input), [state.inference.input]);
  const selection = useMemo(() => selectTrainingData(state.dataset, state.selectedClasses), [state.dataset, state.selectedClasses]);

  const trainConfig: TrainConfig | null = useMemo(
    () => (trainParsed.config ? { ...trainParsed.config, seed: state.dataset?.seed ?? DEFAULT_SEED } : null),
    [trainParsed.config, state.dataset?.seed],
  );

  const log = useCallback((level: LogLevel, message: string) => dispatch({ type: 'LOG', level, message }), []);
  const onChartExported = useCallback((name: string) => log('success', `Chart saved as ${name}.`), [log]);
  const onChartExportFailed = useCallback((message: string) => log('error', `Chart export failed: ${message}`), [log]);

  const generating = state.generation.running;
  const training = state.training.running;
  const busy = generating ? 'Generating dataset…' : training ? 'Training network…' : null;

  // Latest state for handlers that only read it at click time (keeps their identity stable,
  // so memoized panels don't re-render on every training progress update).
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  });

  const handleGenerate = useCallback(() => {
    if (genParsed.options) generator.start(genParsed.options);
  }, [genParsed.options, generator]);

  const handleImport = useCallback(
    async (file: File) => {
      log('info', `Loading "${file.name}" (${(file.size / 1024).toFixed(1)} KB)…`);
      try {
        const { samples, skipped } = await importDatasetFile(file);
        dispatch({ type: 'DATASET_IMPORTED', samples, fileName: file.name, skipped });
      } catch (err) {
        log('error', `Could not load "${file.name}": ${err instanceof Error ? err.message : String(err)}`);
      }
    },
    [log],
  );

  const handleTrain = useCallback(() => {
    if (trainConfig && selection.blockers.length === 0) trainer.train(selection.samples, trainConfig, selection.classes);
  }, [trainConfig, selection, trainer]);

  const trainedModel = state.model;
  const handleClassify = useCallback(
    (rr: RRSequence) => {
      if (trainedModel) trainer.predict(trainedModel.json, rr);
    },
    [trainedModel, trainer],
  );

  const handleExport = useCallback((kind: ExportKind) => {
    const save = (text: string, base: string, ext: string, mime: string) => {
      const name = timestampedName(base, ext);
      downloadText(text, name, mime);
      log('success', `Saved ${name}.`);
    };
    const current = stateRef.current;
    const { dataset, model } = current;
    switch (kind) {
      case 'dataset-csv':
        if (dataset) save(datasetToCsv(dataset.samples), 'rhythm-dataset', 'csv', 'text/csv');
        break;
      case 'dataset-json':
        if (dataset) save(toJson(buildDatasetExport(dataset)), 'rhythm-dataset', 'json', 'application/json');
        break;
      case 'model-json':
        if (model) save(toJson(buildModelExport(model)), 'rhythm-model', 'json', 'application/json');
        break;
      case 'curve-csv':
        save(curveToCsv(current.training.curve), 'training-curve', 'csv', 'text/csv');
        break;
      case 'metrics-csv':
        if (model?.outcome.evaluation) save(evaluationToCsv(model.outcome.evaluation), 'test-metrics', 'csv', 'text/csv');
        break;
      case 'log-txt':
        save(logToText(current.log), 'operation-log', 'txt', 'text/plain');
        break;
    }
  }, [log]);

  const saveLog = useCallback(() => handleExport('log-txt'), [handleExport]);
  const clearLog = useCallback(() => dispatch({ type: 'LOG_CLEARED' }), []);

  return (
    <div className="min-h-screen">
      <AppHeader busy={busy} />
      <main className="mx-auto grid max-w-[1400px] gap-4 px-4 py-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5 xl:col-span-4">
          <GenerationPanel
            form={state.genForm}
            parsed={genParsed}
            job={state.generation}
            locked={training}
            dispatch={dispatch}
            onGenerate={handleGenerate}
            onCancel={generator.cancel}
            onImport={handleImport}
          />
          <ClassSelectionPanel samples={state.dataset?.samples ?? null} selected={state.selectedClasses} locked={training} dispatch={dispatch} />
          <TrainingPanel
            form={state.trainForm}
            parsed={trainParsed}
            run={state.training}
            blockers={selection.blockers}
            sampleCount={selection.samples.length}
            locked={generating}
            dispatch={dispatch}
            onTrain={handleTrain}
            onCancel={trainer.cancel}
          />
          <InferencePanel
            inference={state.inference}
            parsed={inferenceParsed}
            model={state.model}
            samples={state.dataset?.samples ?? null}
            dispatch={dispatch}
            onClassify={handleClassify}
            onChartExported={onChartExported}
            onChartExportFailed={onChartExportFailed}
          />
        </div>

        <div className="min-w-0 space-y-4 lg:col-span-7 xl:col-span-8">
          <DatasetPanel dataset={state.dataset} selected={state.selectedClasses} onChartExported={onChartExported} onChartExportFailed={onChartExportFailed} />
          <ResultsPanel
            run={state.training}
            model={state.model}
            liveErrorThresh={trainConfig?.errorThresh ?? null}
            selectedClasses={state.selectedClasses}
            onChartExported={onChartExported}
            onChartExportFailed={onChartExportFailed}
          />
          <div className="grid gap-4 xl:grid-cols-2">
            <ExportPanel
              hasDataset={state.dataset !== null}
              hasModel={state.model !== null}
              hasCurve={state.training.curve.length > 0}
              hasLog={state.log.length > 0}
              onExport={handleExport}
            />
            <LogPanel log={state.log} onSave={saveLog} onClear={clearLog} />
          </div>
          <BenchmarkPanel samples={selection.samples} config={trainConfig} blockers={selection.blockers} locked={busy !== null} onLog={log} />
        </div>
      </main>
    </div>
  );
}
