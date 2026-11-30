import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { AppHeader, type TabStatus } from './components/layout/AppHeader';
import { LogDrawer } from './components/log/LogDrawer';
import type { RRSequence } from './domain/classes';
import type { TrainConfig } from './domain/training';
import { ImportError, importDatasetFile } from './export/importDataset';
import { useGenerator } from './hooks/useGenerator';
import { useHashRoute, type Route } from './hooks/useHashRoute';
import { useTrainer } from './hooks/useTrainer';
import { useI18n } from './i18n/I18nProvider';
import type { LogMessage } from './i18n/messages';
import { ClassifyPage } from './pages/ClassifyPage';
import { DatasetPage } from './pages/DatasetPage';
import { TrainingPage } from './pages/TrainingPage';
import { appReducer, initialState, type LogLevel, type Progress } from './state/appReducer';
import { parseGenForm, parseInferenceForm, parseTrainForm, selectTrainingData } from './state/forms';

const DEFAULT_SEED = 42;

const fraction = (p: Progress | null) => (p && p.total > 0 ? Math.floor((p.current / p.total) * 100) / 100 : 0);

export default function App() {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const { t, f } = useI18n();
  const route = useHashRoute();
  // State and workers live here, above the pages, so a job keeps running while another page is shown.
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

  const log = useCallback((level: LogLevel, message: LogMessage) => dispatch({ type: 'LOG', level, message }), []);
  const onSaved = useCallback((file: string) => log('success', { key: 'saved', file }), [log]);
  const onSaveFailed = useCallback((message: string) => log('error', { key: 'saveFailed', message }), [log]);

  const generating = state.generation.running;
  const training = state.training.running;
  const busy = generating ? t.app.generating : training ? t.app.training : null;

  /* ---------------------------------------------------------------- log sidebar */

  const [logOpen, setLogOpen] = useState(false);
  const [seenLogId, setSeenLogId] = useState(0);
  const logButtonRef = useRef<HTMLButtonElement>(null);

  // While the sidebar is open everything in it counts as read.
  useEffect(() => {
    if (logOpen) setSeenLogId(state.logSeq);
  }, [logOpen, state.logSeq]);

  const unreadEntries = state.log.filter((e) => e.id > seenLogId);
  const unreadProblems = unreadEntries.some((e) => e.level === 'warn' || e.level === 'error');

  const toggleLog = useCallback(() => setLogOpen((v) => !v), []);
  const closeLog = useCallback(() => {
    setLogOpen(false);
    logButtonRef.current?.focus();
  }, []);
  const clearLog = useCallback(() => dispatch({ type: 'LOG_CLEARED' }), []);

  /* ------------------------------------------------------------------- handlers */

  const handleGenerate = useCallback(() => {
    if (genParsed.options) generator.start(genParsed.options);
  }, [genParsed.options, generator]);

  const handleImport = useCallback(
    async (file: File) => {
      log('info', { key: 'importStarted', file: file.name, bytes: file.size });
      try {
        const { samples, skipped } = await importDatasetFile(file);
        dispatch({ type: 'DATASET_IMPORTED', samples, fileName: file.name, skipped });
      } catch (err) {
        const reason = err instanceof ImportError ? err.reason : { code: 'other' as const, message: err instanceof Error ? err.message : String(err) };
        log('error', { key: 'importFailed', file: file.name, reason });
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

  /* --------------------------------------------------------------- page chrome */

  useEffect(() => {
    document.title = `${t.nav[route]} · ${t.app.title}`;
  }, [route, t]);

  const accuracy = state.model?.outcome.evaluation?.accuracy;
  const status: Record<Route, TabStatus> = {
    dataset: generating
      ? { text: f.pct(fraction(state.generation.progress), 0), active: true }
      : { text: state.dataset ? t.nav.seqCount(f.int(state.dataset.samples.length)) : t.nav.empty },
    training: training
      ? { text: f.pct(fraction(state.training.progress), 0), active: true }
      : { text: accuracy !== undefined ? f.pct(accuracy) : t.nav.notTrained },
    classify: { text: state.model ? t.nav.ready : t.nav.needsModel },
  };

  let page;
  switch (route) {
    case 'dataset':
      page = (
        <DatasetPage
          form={state.genForm}
          parsed={genParsed}
          job={state.generation}
          dataset={state.dataset}
          trainingRunning={training}
          dispatch={dispatch}
          onGenerate={handleGenerate}
          onCancel={generator.cancel}
          onImport={handleImport}
          onSaved={onSaved}
          onSaveFailed={onSaveFailed}
        />
      );
      break;
    case 'training':
      page = (
        <TrainingPage
          dataset={state.dataset}
          selected={state.selectedClasses}
          form={state.trainForm}
          parsed={trainParsed}
          run={state.training}
          model={state.model}
          selection={selection}
          liveErrorThresh={trainConfig?.errorThresh ?? null}
          generating={generating}
          dispatch={dispatch}
          onTrain={handleTrain}
          onCancel={trainer.cancel}
          onSaved={onSaved}
          onSaveFailed={onSaveFailed}
        />
      );
      break;
    case 'classify':
      page = (
        <ClassifyPage
          inference={state.inference}
          parsed={inferenceParsed}
          model={state.model}
          hasDataset={state.dataset !== null}
          samples={state.dataset?.samples ?? null}
          dispatch={dispatch}
          onClassify={handleClassify}
          onSaved={onSaved}
          onSaveFailed={onSaveFailed}
        />
      );
      break;
  }

  return (
    <div className="min-h-screen bg-white">
      <AppHeader
        route={route}
        status={status}
        busy={busy}
        logOpen={logOpen}
        unread={unreadEntries.length}
        unreadProblems={unreadProblems}
        onToggleLog={toggleLog}
        logButtonRef={logButtonRef}
      />
      {page}
      <LogDrawer open={logOpen} log={state.log} onClose={closeLog} onClear={clearLog} onSaved={onSaved} />
    </div>
  );
}
