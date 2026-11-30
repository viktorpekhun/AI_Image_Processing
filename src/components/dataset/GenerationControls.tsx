import { memo, useRef, type Dispatch } from 'react';
import { RHYTHM_CLASSES } from '../../domain/classes';
import { routeHref } from '../../hooks/useHashRoute';
import { useI18n } from '../../i18n/I18nProvider';
import type { Action, GenField, JobState } from '../../state/appReducer';
import type { GenFormResult } from '../../state/forms';
import { Button } from '../controls/Button';
import { ElapsedTimer } from '../controls/ElapsedTimer';
import { NumberField } from '../controls/NumberField';
import { ProgressBar } from '../controls/ProgressBar';
import { DiceIcon, PlayIcon, StopIcon, UploadIcon } from '../icons';
import { NextStepLink, RailSection } from '../layout/PageLayout';

interface Props {
  form: Record<GenField, string>;
  parsed: GenFormResult;
  job: JobState;
  hasDataset: boolean;
  /** Training is running; changing the data now is not allowed. */
  locked: boolean;
  dispatch: Dispatch<Action>;
  onGenerate: () => void;
  onCancel: () => void;
  onImport: (file: File) => void;
}

export const GenerationControls = memo(function GenerationControls({ form, parsed, job, hasDataset, locked, dispatch, onGenerate, onCancel, onImport }: Props) {
  const { t, f, cls, fieldError } = useI18n();
  const d = t.dataset;
  const fileRef = useRef<HTMLInputElement>(null);
  const disabled = job.running || locked;
  const set = (field: GenField) => (value: string) => dispatch({ type: 'GEN_FORM_CHANGED', field, value });

  return (
    <>
      <RailSection title={d.generateTitle} description={d.generateHint}>
        <div className="space-y-4">
          <fieldset disabled={disabled} className="grid grid-cols-3 gap-2">
            <legend className="mb-1 text-xs font-medium text-slate-700">{d.perClass}</legend>
            {RHYTHM_CLASSES.map((c) => (
              <NumberField key={c} label={cls(c)} value={form[c]} onChange={set(c)} placeholder="120" error={fieldError(parsed.errors[c])} disabled={disabled} />
            ))}
          </fieldset>
          <p className="-mt-2 text-[11px] text-slate-500">
            {d.total} <b className="tabular-nums text-slate-700">{f.int(parsed.total)}</b> {d.totalUnit}
          </p>

          <NumberField
            label={d.seed}
            value={form.seed}
            onChange={set('seed')}
            placeholder="42"
            hint={d.seedHint}
            error={fieldError(parsed.errors.seed)}
            disabled={disabled}
            action={
              <Button
                icon={<DiceIcon />}
                disabled={disabled}
                title={d.newSeedTitle}
                className="shrink-0"
                onClick={() => dispatch({ type: 'GEN_FORM_CHANGED', field: 'seed', value: String(Math.floor(Math.random() * 1_000_000)) })}
              >
                {d.newSeed}
              </Button>
            }
          />

          {parsed.formError === 'noSequences' && <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{t.genWarnings.noSequences}</p>}
          {parsed.belowMinimum && <p className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800">{t.genWarnings.belowMinimum(f.int(parsed.total))}</p>}
          {locked && <p className="rounded-md bg-sky-50 px-3 py-2 text-xs text-sky-800">{d.lockedByTraining}</p>}

          {job.running ? (
            <Button variant="danger" className="w-full" icon={<StopIcon />} onClick={onCancel}>
              {d.cancel}
            </Button>
          ) : (
            <Button variant="primary" className="w-full" icon={<PlayIcon />} disabled={!parsed.options || locked} onClick={onGenerate}>
              {d.generate}
            </Button>
          )}

          <div className="space-y-2">
            <ProgressBar label={d.progress} progress={job.progress} running={job.running} unit={t.common.unitSequences} idleText={t.common.notStarted} />
            <ElapsedTimer label={d.time} running={job.running} startedAt={job.startedAt} elapsedMs={job.elapsedMs} />
          </div>
        </div>
      </RailSection>

      <RailSection title={d.loadTitle} description={d.loadHint}>
        <Button className="w-full" icon={<UploadIcon />} disabled={disabled} onClick={() => fileRef.current?.click()}>
          {d.load}
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept=".csv,.json,text/csv,application/json"
          className="hidden"
          aria-label={d.fileLabel}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onImport(file);
            e.target.value = '';
          }}
        />
      </RailSection>

      {hasDataset && <NextStepLink href={routeHref('training')}>{d.next}</NextStepLink>}
    </>
  );
});
