import { CLASS_SPECS, RHYTHM_CLASSES, type RhythmClass } from '../../domain/classes';
import { FEATURE_COUNT } from '../../domain/normalize';
import { fmtDuration, fmtInt, fmtNum, fmtPct } from '../../lib/format';
import type { TrainedModel, TrainingRun } from '../../state/appReducer';
import { ConfusionMatrix } from '../charts/ConfusionMatrix';
import { TrainingCurveChart } from '../charts/TrainingCurveChart';
import { InfoPopover, InfoTable } from '../layout/InfoPopover';
import { Panel, Placeholder, StatTile } from '../layout/Panel';

interface Props {
  run: TrainingRun;
  model: TrainedModel | null;
  liveErrorThresh: number | null;
  selectedClasses: Record<RhythmClass, boolean>;
  onChartExported: (name: string) => void;
  onChartExportFailed: (message: string) => void;
}

export function ResultsPanel({ run, model, liveErrorThresh, selectedClasses, onChartExported, onChartExportFailed }: Props) {
  const o = model?.outcome;
  const evaluation = o?.evaluation ?? null;
  const currentSelection = RHYTHM_CLASSES.filter((c) => selectedClasses[c]);
  const stale = model && (currentSelection.length !== model.classes.length || currentSelection.some((c) => !model.classes.includes(c)));

  const info = model && o && (
    <InfoPopover label="Model details" title="Trained model details">
      <InfoTable
        rows={[
          ['Library', 'brain.js 2.0.0-beta.24 (NeuralNetwork)'],
          ['Topology', `${FEATURE_COUNT} → ${model.config.hiddenLayers.join(' → ')} → 3 (sigmoid)`],
          ['Trained on', model.classes.map((c) => CLASS_SPECS[c].displayName).join(', ')],
          ['Split', `${fmtInt(o.trainCount)} train / ${fmtInt(o.testCount)} test (stratified)`],
          ['Epochs', `${fmtInt(o.finalIteration)} of ${fmtInt(model.config.iterations)}${o.stoppedEarly ? ' (early stop)' : ''}`],
          ['Learning rate', model.config.learningRate],
          ['Error threshold', model.config.errorThresh],
          ['Final error', fmtNum(o.finalError, 5)],
          ['Training time', fmtDuration(o.trainMs)],
          ['Evaluation time', fmtDuration(o.evalMs)],
          ['Trained at', new Date(model.trainedAt).toLocaleTimeString()],
        ]}
      />
    </InfoPopover>
  );

  return (
    <Panel id="results" title="Training results" subtitle="Live error curve during training; accuracy and confusion matrix on the held-out test set." actions={info}>
      <div className="space-y-4">
        {stale && (
          <p className="rounded-md bg-amber-50 px-2.5 py-1.5 text-xs text-amber-800">
            The class selection changed since this model was trained (trained on {model.classes.map((c) => CLASS_SPECS[c].displayName).join(', ')}). Retrain to apply the new selection.
          </p>
        )}

        <TrainingCurveChart
          curve={run.curve}
          errorThresh={run.running ? liveErrorThresh : model?.config.errorThresh ?? liveErrorThresh}
          running={run.running}
          onExported={onChartExported}
          onExportFailed={onChartExportFailed}
        />

        {model && o && evaluation ? (
          <>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <StatTile label="Test accuracy" value={fmtPct(evaluation.accuracy)} hint={`${evaluation.correct} of ${evaluation.total} correct`} />
              <StatTile label="Final error" value={fmtNum(o.finalError, 4)} hint={o.stoppedEarly ? `early stop at epoch ${fmtInt(o.finalIteration)}` : `after ${fmtInt(o.finalIteration)} epochs`} />
              <StatTile label="Training time" value={fmtDuration(o.trainMs)} hint="measured in the worker" />
              <StatTile label="Evaluation time" value={fmtDuration(o.evalMs)} hint={`${fmtInt(o.testCount)} test sequences`} />
            </div>
            <ConfusionMatrix evaluation={evaluation} />
          </>
        ) : (
          !run.running && (
            <Placeholder title="Accuracy and confusion matrix will appear here">
              They are computed on the test set (sequences the network never saw) after training finishes.
            </Placeholder>
          )
        )}
      </div>
    </Panel>
  );
}
