import type { Dispatch } from 'react';
import { ConfusionMatrix } from '../components/charts/ConfusionMatrix';
import { TrainingCurveChart } from '../components/charts/TrainingCurveChart';
import { Placeholder, StatTile } from '../components/layout/Blocks';
import { EmptyState, PageHeader, PageLayout, SaveGroup, Section } from '../components/layout/PageLayout';
import { ClassGroups } from '../components/training/ClassGroups';
import { ModelInfo } from '../components/training/ModelInfo';
import { TrainingControls } from '../components/training/TrainingControls';
import { RHYTHM_CLASSES, type RhythmClass } from '../domain/classes';
import { curveToCsv, evaluationToCsv } from '../export/csv';
import { saveTextFile } from '../export/download';
import { buildModelExport, toJson } from '../export/json';
import { routeHref } from '../hooks/useHashRoute';
import { useI18n } from '../i18n/I18nProvider';
import type { Action, DatasetInfo, TrainedModel, TrainField, TrainingRun } from '../state/appReducer';
import type { TrainFormResult, TrainingSelection } from '../state/forms';

interface Props {
  dataset: DatasetInfo | null;
  selected: Record<RhythmClass, boolean>;
  form: Record<TrainField, string>;
  parsed: TrainFormResult;
  run: TrainingRun;
  model: TrainedModel | null;
  selection: TrainingSelection;
  liveErrorThresh: number | null;
  generating: boolean;
  dispatch: Dispatch<Action>;
  onTrain: () => void;
  onCancel: () => void;
  onSaved: (fileName: string) => void;
  onSaveFailed: (message: string) => void;
}

export function TrainingPage(props: Props) {
  const { dataset, selected, form, parsed, run, model, selection, liveErrorThresh, generating, dispatch, onTrain, onCancel, onSaved, onSaveFailed } = props;
  const { t, f, cls } = useI18n();
  const tr = t.training;

  if (!dataset) {
    return (
      <EmptyState title={tr.noDataTitle} href={routeHref('dataset')} linkLabel={tr.goToDataset}>
        {tr.noDataBody}
      </EmptyState>
    );
  }

  const o = model?.outcome;
  const evaluation = o?.evaluation ?? null;
  const current = RHYTHM_CLASSES.filter((c) => selected[c]);
  const stale = model && (current.length !== model.classes.length || current.some((c) => !model.classes.includes(c)));
  const modelClasses = model ? f.list(model.classes.map(cls)) : '';

  return (
    <PageLayout
      railLabel={tr.railLabel}
      rail={
        <>
          <ClassGroups samples={dataset.samples} selected={selected} locked={run.running} dispatch={dispatch} />
          <TrainingControls
            form={form}
            parsed={parsed}
            run={run}
            blockers={selection.blockers}
            sampleCount={selection.samples.length}
            hasModel={model !== null}
            locked={generating}
            dispatch={dispatch}
            onTrain={onTrain}
            onCancel={onCancel}
          />
        </>
      }
    >
      <PageHeader
        title={tr.title}
        description={run.running ? tr.introRunning : model ? tr.introTrained(modelClasses, f.time(model.trainedAt)) : tr.introIdle}
        actions={
          <>
            {model && <ModelInfo model={model} />}
            <SaveGroup
              items={[
                {
                  label: tr.saveModel,
                  disabled: !model,
                  title: model ? tr.saveModelTitle : tr.needModel,
                  onClick: () => model && onSaved(saveTextFile(toJson(buildModelExport(model)), 'rhythm-model', 'json', 'application/json')),
                },
                {
                  label: tr.saveCurve,
                  disabled: run.curve.length === 0,
                  title: run.curve.length ? tr.saveCurveTitle : tr.needModel,
                  onClick: () => onSaved(saveTextFile(curveToCsv(run.curve), 'training-curve', 'csv', 'text/csv')),
                },
                {
                  label: tr.saveMetrics,
                  disabled: !evaluation,
                  title: evaluation ? tr.saveMetricsTitle : tr.needModel,
                  onClick: () => evaluation && onSaved(saveTextFile(evaluationToCsv(evaluation), 'test-metrics', 'csv', 'text/csv')),
                },
              ]}
            />
          </>
        }
      />

      {stale && !run.running && <p className="rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-800">{tr.stale(modelClasses)}</p>}

      <TrainingCurveChart
        curve={run.curve}
        errorThresh={run.running ? liveErrorThresh : model?.config.errorThresh ?? liveErrorThresh}
        running={run.running}
        onExported={onSaved}
        onExportFailed={onSaveFailed}
      />

      {model && o && evaluation ? (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <StatTile label={tr.tileAccuracy} value={f.pct(evaluation.accuracy)} hint={tr.tileAccuracyHint(evaluation.correct, evaluation.total)} />
            <StatTile label={tr.tileError} value={f.num(o.finalError, 4)} hint={o.stoppedEarly ? tr.tileErrorEarly(f.int(o.finalIteration)) : tr.tileErrorAll(f.int(o.finalIteration))} />
            <StatTile label={tr.tileTrainTime} value={f.duration(o.trainMs)} hint={tr.tileTrainTimeHint} />
            <StatTile label={tr.tileEvalTime} value={f.duration(o.evalMs)} hint={tr.tileEvalTimeHint(f.int(o.testCount))} />
          </div>
          <Section title={tr.matrixTitle} description={tr.matrixHint}>
            <ConfusionMatrix evaluation={evaluation} />
          </Section>
        </>
      ) : (
        !run.running && <Placeholder title={tr.resultsPlaceholderTitle}>{tr.resultsPlaceholderBody}</Placeholder>
      )}
    </PageLayout>
  );
}
