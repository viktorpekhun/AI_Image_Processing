import type { Dispatch } from 'react';
import { fmtNum } from '../../lib/format';
import { DEFAULT_TRAIN_FORM, type Action, type TrainField, type TrainingRun } from '../../state/appReducer';
import type { TrainFormResult } from '../../state/forms';
import { Button } from '../controls/Button';
import { ElapsedTimer } from '../controls/ElapsedTimer';
import { NumberField } from '../controls/NumberField';
import { ProgressBar } from '../controls/ProgressBar';
import { PlayIcon, StopIcon } from '../icons';
import { Panel } from '../layout/Panel';

interface Props {
  form: Record<TrainField, string>;
  parsed: TrainFormResult;
  run: TrainingRun;
  blockers: string[];
  sampleCount: number;
  locked: boolean;
  dispatch: Dispatch<Action>;
  onTrain: () => void;
  onCancel: () => void;
}

export function TrainingPanel({ form, parsed, run, blockers, sampleCount, locked, dispatch, onTrain, onCancel }: Props) {
  const disabled = run.running || locked;
  const set = (field: TrainField) => (value: string) => dispatch({ type: 'TRAIN_FORM_CHANGED', field, value });
  const canTrain = parsed.config !== null && blockers.length === 0 && !locked;
  const isDefault = (Object.keys(DEFAULT_TRAIN_FORM) as TrainField[]).every((k) => form[k] === DEFAULT_TRAIN_FORM[k]);

  return (
    <Panel
      id="training"
      step={3}
      title="Neural network training"
      subtitle="Feed-forward network (brain.js), trained in a background Web Worker."
      actions={
        <Button
          size="sm"
          variant="ghost"
          disabled={disabled || isDefault}
          onClick={() => (Object.keys(DEFAULT_TRAIN_FORM) as TrainField[]).forEach((field) => dispatch({ type: 'TRAIN_FORM_CHANGED', field, value: DEFAULT_TRAIN_FORM[field] }))}
          title="Restore the recommended settings"
        >
          Reset defaults
        </Button>
      }
    >
      <div className="space-y-3">
        <fieldset disabled={disabled} className="grid grid-cols-2 gap-x-2 gap-y-3">
          <legend className="sr-only">Training parameters</legend>
          <NumberField
            label="Epochs (max iterations)"
            value={form.iterations}
            onChange={set('iterations')}
            placeholder="10000"
            hint="More epochs = lower error, longer run."
            error={parsed.errors.iterations}
            disabled={disabled}
          />
          <NumberField
            label="Learning rate"
            value={form.learningRate}
            onChange={set('learningRate')}
            placeholder="0.3"
            inputMode="decimal"
            hint="Step size per update (0.001–1). Too high diverges."
            error={parsed.errors.learningRate}
            disabled={disabled}
          />
          <NumberField
            label="Error threshold (early stop)"
            value={form.errorThresh}
            onChange={set('errorThresh')}
            placeholder="0.005"
            inputMode="decimal"
            hint="Training stops once the error drops below this."
            error={parsed.errors.errorThresh}
            disabled={disabled}
          />
          <NumberField
            label="Test set share"
            value={form.testRatio}
            onChange={set('testRatio')}
            placeholder="0.2"
            inputMode="decimal"
            hint="Fraction held out for evaluation (0.05–0.5)."
            error={parsed.errors.testRatio}
            disabled={disabled}
          />
          <NumberField
            className="col-span-2"
            label="Hidden layers (neurons per layer)"
            value={form.hiddenLayers}
            onChange={set('hiddenLayers')}
            placeholder="8, 6"
            inputMode="text"
            hint="Comma-separated, e.g. 8, 6 → network 7 → 8 → 6 → 3."
            error={parsed.errors.hiddenLayers}
            disabled={disabled}
          />
        </fieldset>

        {blockers.length > 0 && !run.running && (
          <ul className="space-y-0.5 rounded-md bg-amber-50 px-2.5 py-1.5 text-xs text-amber-800">
            {blockers.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        )}

        {run.running ? (
          <Button variant="danger" icon={<StopIcon />} onClick={onCancel}>
            Cancel training
          </Button>
        ) : (
          <Button variant="primary" icon={<PlayIcon />} disabled={!canTrain} onClick={onTrain}>
            Train network{sampleCount > 0 && blockers.length === 0 ? ` on ${sampleCount} sequences` : ''}
          </Button>
        )}

        <div className="space-y-2 border-t border-slate-100 pt-3">
          <ProgressBar label="Training progress" progress={run.progress} running={run.running} unit="epochs" idleText="Not started" />
          <ElapsedTimer label="Training time (Web Worker)" running={run.running} startedAt={run.startedAt} elapsedMs={run.elapsedMs} />
          <div className="flex items-center justify-between rounded-md bg-slate-50 px-2.5 py-1.5 text-xs">
            <span className="text-slate-500">Current training error</span>
            <span className="font-mono font-semibold tabular-nums text-slate-800">{fmtNum(run.currentError, 5)}</span>
          </div>
        </div>
      </div>
    </Panel>
  );
}
