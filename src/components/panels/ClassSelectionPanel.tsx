import { memo, type Dispatch } from 'react';
import { CLASS_SPECS, RHYTHM_CLASSES, type RhythmClass, type Sample } from '../../domain/classes';
import { fmtInt } from '../../lib/format';
import type { Action } from '../../state/appReducer';
import { Panel } from '../layout/Panel';

interface Props {
  samples: readonly Sample[] | null;
  selected: Record<RhythmClass, boolean>;
  locked: boolean;
  dispatch: Dispatch<Action>;
}

export const ClassSelectionPanel = memo(function ClassSelectionPanel({ samples, selected, locked, dispatch }: Props) {
  const counts = Object.fromEntries(RHYTHM_CLASSES.map((c) => [c, samples ? samples.filter((s) => s.label === c).length : 0])) as Record<RhythmClass, number>;
  const selectedTotal = RHYTHM_CLASSES.reduce((sum, c) => sum + (selected[c] ? counts[c] : 0), 0);

  return (
    <Panel id="classes" step={2} title="Training data groups" subtitle="Choose which class groups the network is trained and tested on.">
      <fieldset disabled={locked} className="space-y-1.5">
        <legend className="sr-only">Classes used for training</legend>
        {RHYTHM_CLASSES.map((c) => {
          const spec = CLASS_SPECS[c];
          return (
            <label
              key={c}
              className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 transition ${
                selected[c] ? 'border-slate-300 bg-white' : 'border-dashed border-slate-200 bg-slate-50 opacity-70'
              } ${locked ? 'cursor-not-allowed' : 'hover:border-slate-400'}`}
            >
              <input
                type="checkbox"
                checked={selected[c]}
                onChange={() => dispatch({ type: 'CLASS_TOGGLED', cls: c })}
                className="h-4 w-4 rounded border-slate-300"
                style={{ accentColor: spec.color }}
              />
              <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: spec.color }} aria-hidden="true" />
              <span className="flex-1">
                <span className="block text-sm font-medium text-slate-800">{spec.displayName}</span>
                <span className="block text-[11px] text-slate-500">
                  {spec.bpm[0]}–{spec.bpm[1]} bpm · mean RR {spec.meanRR[0]}–{spec.meanRR[1]} ms
                </span>
              </span>
              <span className="text-xs tabular-nums text-slate-600">{samples ? fmtInt(counts[c]) : '—'}</span>
            </label>
          );
        })}
      </fieldset>
      <p className="mt-2 text-[11px] text-slate-500">
        {samples ? (
          <>
            <b className="tabular-nums text-slate-700">{fmtInt(selectedTotal)}</b> of {fmtInt(samples.length)} sequences will be used. At least two classes are required.
          </>
        ) : (
          'Counts appear after a dataset is generated or loaded.'
        )}
      </p>
    </Panel>
  );
});
