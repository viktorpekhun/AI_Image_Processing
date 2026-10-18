import { memo, useRef, type Dispatch } from 'react';
import { CLASS_SPECS, RHYTHM_CLASSES } from '../../domain/classes';
import { fmtInt } from '../../lib/format';
import type { Action, GenField, JobState } from '../../state/appReducer';
import type { GenFormResult } from '../../state/forms';
import { Button } from '../controls/Button';
import { ElapsedTimer } from '../controls/ElapsedTimer';
import { NumberField } from '../controls/NumberField';
import { ProgressBar } from '../controls/ProgressBar';
import { DiceIcon, PlayIcon, StopIcon, UploadIcon } from '../icons';
import { Panel } from '../layout/Panel';

interface Props {
  form: Record<GenField, string>;
  parsed: GenFormResult;
  job: JobState;
  /** Another job (training) is running — inputs are locked. */
  locked: boolean;
  dispatch: Dispatch<Action>;
  onGenerate: () => void;
  onCancel: () => void;
  onImport: (file: File) => void;
}

export const GenerationPanel = memo(function GenerationPanel({ form, parsed, job, locked, dispatch, onGenerate, onCancel, onImport }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const disabled = job.running || locked;
  const set = (field: GenField) => (value: string) => dispatch({ type: 'GEN_FORM_CHANGED', field, value });

  return (
    <Panel id="generation" step={1} title="Dataset" subtitle="Generate synthetic RR-interval sequences, or load your own file.">
      <div className="space-y-3">
        <fieldset disabled={disabled} className="grid grid-cols-3 gap-2">
          <legend className="mb-1 text-xs font-medium text-slate-700">Sequences per class</legend>
          {RHYTHM_CLASSES.map((c) => (
            <NumberField
              key={c}
              label={CLASS_SPECS[c].displayName}
              value={form[c]}
              onChange={set(c)}
              placeholder="120"
              error={parsed.errors[c]}
              disabled={disabled}
            />
          ))}
        </fieldset>
        <p className="-mt-1 text-[11px] text-slate-500">
          Each sequence = 4 consecutive RR intervals (ms). Total: <b className="tabular-nums text-slate-700">{fmtInt(parsed.total)}</b>
        </p>

        <div className="flex items-end gap-2">
          <NumberField
            className="flex-1"
            label="Random seed"
            value={form.seed}
            onChange={set('seed')}
            placeholder="42"
            hint="The same seed reproduces the same dataset."
            error={parsed.errors.seed}
            disabled={disabled}
          />
          <Button
            className="mb-[18px]"
            icon={<DiceIcon />}
            disabled={disabled}
            title="Pick a new random seed"
            onClick={() => dispatch({ type: 'GEN_FORM_CHANGED', field: 'seed', value: String(Math.floor(Math.random() * 1_000_000)) })}
          >
            New seed
          </Button>
        </div>

        {parsed.formError && <p className="rounded-md bg-red-50 px-2.5 py-1.5 text-xs text-red-700">{parsed.formError}</p>}
        {parsed.warning && <p className="rounded-md bg-amber-50 px-2.5 py-1.5 text-xs text-amber-800">{parsed.warning}</p>}

        <div className="flex flex-wrap gap-2">
          {job.running ? (
            <Button variant="danger" icon={<StopIcon />} onClick={onCancel}>
              Cancel generation
            </Button>
          ) : (
            <Button variant="primary" icon={<PlayIcon />} disabled={!parsed.options || locked} onClick={onGenerate}>
              Generate dataset
            </Button>
          )}
          <Button icon={<UploadIcon />} disabled={disabled} onClick={() => fileRef.current?.click()} title="Load sequences from a .csv or .json file">
            Load CSV / JSON…
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.json,text/csv,application/json"
            className="hidden"
            aria-label="Dataset file (CSV or JSON)"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImport(file);
              e.target.value = '';
            }}
          />
        </div>

        <div className="space-y-2 border-t border-slate-100 pt-3">
          <ProgressBar label="Generation progress" progress={job.progress} running={job.running} unit="sequences" idleText="Not started" />
          <ElapsedTimer label="Generation time (Web Worker)" running={job.running} startedAt={job.startedAt} elapsedMs={job.elapsedMs} />
        </div>
      </div>
    </Panel>
  );
});
