import type { Dispatch } from 'react';
import { routeHref } from '../../hooks/useHashRoute';
import { useI18n } from '../../i18n/I18nProvider';
import type { Blocker } from '../../i18n/messages';
import { DEFAULT_TRAIN_FORM, type Action, type TrainField, type TrainingRun } from '../../state/appReducer';
import type { TrainFormResult } from '../../state/forms';
import { Button } from '../controls/Button';
import { ElapsedTimer } from '../controls/ElapsedTimer';
import { NumberField } from '../controls/NumberField';
import { ProgressBar } from '../controls/ProgressBar';
import { PlayIcon, StopIcon } from '../icons';
import { NextStepLink, RailSection } from '../layout/PageLayout';

interface Props {
  form: Record<TrainField, string>;
  parsed: TrainFormResult;
  run: TrainingRun;
  blockers: Blocker[];
  sampleCount: number;
  hasModel: boolean;
  /** Dataset generation is running. */
  locked: boolean;
  dispatch: Dispatch<Action>;
  onTrain: () => void;
  onCancel: () => void;
}

const FIELDS = Object.keys(DEFAULT_TRAIN_FORM) as TrainField[];

export function TrainingControls({ form, parsed, run, blockers, sampleCount, hasModel, locked, dispatch, onTrain, onCancel }: Props) {
  const { t, f, fieldError, blocker } = useI18n();
  const tr = t.training;
  const disabled = run.running || locked;
  const set = (field: TrainField) => (value: string) => dispatch({ type: 'TRAIN_FORM_CHANGED', field, value });
  const err = (field: TrainField) => fieldError(parsed.errors[field]);
  const canTrain = parsed.config !== null && blockers.length === 0 && !locked;
  const isDefault = FIELDS.every((k) => form[k] === DEFAULT_TRAIN_FORM[k]);

  return (
    <>
      <RailSection title={tr.netTitle} description={tr.netHint}>
        <fieldset disabled={disabled} className="grid grid-cols-2 gap-x-2 gap-y-4">
          <legend className="sr-only">{tr.netTitle}</legend>
          <NumberField label={tr.epochs} value={form.iterations} onChange={set('iterations')} placeholder="10000" hint={tr.epochsHint} error={err('iterations')} disabled={disabled} />
          <NumberField
            label={tr.learningRate}
            value={form.learningRate}
            onChange={set('learningRate')}
            placeholder="0.3"
            inputMode="decimal"
            hint={tr.learningRateHint}
            error={err('learningRate')}
            disabled={disabled}
          />
          <NumberField
            label={tr.errorThresh}
            value={form.errorThresh}
            onChange={set('errorThresh')}
            placeholder="0.005"
            inputMode="decimal"
            hint={tr.errorThreshHint}
            error={err('errorThresh')}
            disabled={disabled}
          />
          <NumberField
            label={tr.testRatio}
            value={form.testRatio}
            onChange={set('testRatio')}
            placeholder="0.2"
            inputMode="decimal"
            hint={tr.testRatioHint}
            error={err('testRatio')}
            disabled={disabled}
          />
          <NumberField
            className="col-span-2"
            label={tr.layers}
            value={form.hiddenLayers}
            onChange={set('hiddenLayers')}
            placeholder="8, 6"
            inputMode="text"
            hint={tr.layersHint}
            error={err('hiddenLayers')}
            disabled={disabled}
          />
        </fieldset>
        <Button
          size="sm"
          variant="ghost"
          className="mt-2 -ml-2"
          disabled={disabled || isDefault}
          onClick={() => FIELDS.forEach((field) => dispatch({ type: 'TRAIN_FORM_CHANGED', field, value: DEFAULT_TRAIN_FORM[field] }))}
          title={tr.resetTitle}
        >
          {tr.reset}
        </Button>
      </RailSection>

      <RailSection title={tr.runTitle}>
        <div className="space-y-4">
          {blockers.length > 0 && !run.running && (
            <ul className="space-y-0.5 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800">
              {blockers.map((b) => (
                <li key={b.code + ('cls' in b ? b.cls : '')}>{blocker(b)}</li>
              ))}
            </ul>
          )}
          {locked && <p className="rounded-md bg-sky-50 px-3 py-2 text-xs text-sky-800">{tr.lockedByGeneration}</p>}

          {run.running ? (
            <Button variant="danger" className="w-full" icon={<StopIcon />} onClick={onCancel}>
              {tr.cancel}
            </Button>
          ) : (
            <Button variant="primary" className="w-full" icon={<PlayIcon />} disabled={!canTrain} onClick={onTrain}>
              {canTrain ? tr.trainOn(f.int(sampleCount)) : tr.train}
            </Button>
          )}

          <div className="space-y-2">
            <ProgressBar label={tr.progress} progress={run.progress} running={run.running} unit={t.common.unitEpochs} idleText={t.common.notStarted} />
            <ElapsedTimer label={tr.time} running={run.running} startedAt={run.startedAt} elapsedMs={run.elapsedMs} />
            <div className="flex items-center justify-between rounded-md border border-slate-200 bg-white px-3 py-2 text-xs">
              <span className="text-slate-500">{tr.currentError}</span>
              <span className="font-mono font-semibold tabular-nums text-slate-800">{f.num(run.currentError, 5)}</span>
            </div>
          </div>
        </div>
      </RailSection>

      {hasModel && !run.running && <NextStepLink href={routeHref('classify')}>{tr.next}</NextStepLink>}
    </>
  );
}
