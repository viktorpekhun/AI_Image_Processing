import { memo, type Dispatch } from 'react';
import { CLASS_SPECS, RHYTHM_CLASSES, type RhythmClass, type Sample } from '../../domain/classes';
import { useI18n } from '../../i18n/I18nProvider';
import type { Action } from '../../state/appReducer';
import { RailSection } from '../layout/PageLayout';

interface Props {
  samples: readonly Sample[];
  selected: Record<RhythmClass, boolean>;
  locked: boolean;
  dispatch: Dispatch<Action>;
}

/** Choose which class groups of the dataset the network is trained and tested on. */
export const ClassGroups = memo(function ClassGroups({ samples, selected, locked, dispatch }: Props) {
  const { t, f, cls } = useI18n();
  const counts = Object.fromEntries(RHYTHM_CLASSES.map((c) => [c, samples.filter((s) => s.label === c).length])) as Record<RhythmClass, number>;
  const selectedTotal = RHYTHM_CLASSES.reduce((sum, c) => sum + (selected[c] ? counts[c] : 0), 0);

  return (
    <RailSection title={t.training.dataTitle} description={t.training.dataHint}>
      <fieldset disabled={locked} className="space-y-2">
        <legend className="sr-only">{t.training.classesLegend}</legend>
        {RHYTHM_CLASSES.map((c) => {
          const spec = CLASS_SPECS[c];
          return (
            <label
              key={c}
              className={`flex items-center gap-3 rounded-md border px-3 py-2 ${selected[c] ? 'border-slate-300 bg-white' : 'border-dashed border-slate-300 bg-transparent text-slate-400'} ${
                locked ? 'cursor-not-allowed' : 'cursor-pointer hover:border-slate-500'
              }`}
            >
              <input
                type="checkbox"
                checked={selected[c]}
                onChange={() => dispatch({ type: 'CLASS_TOGGLED', cls: c })}
                className="h-4 w-4 rounded border-slate-300"
                style={{ accentColor: spec.color }}
              />
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: spec.color }} aria-hidden="true" />
              <span className="flex-1">
                <span className={`block text-sm font-medium ${selected[c] ? 'text-slate-800' : ''}`}>{cls(c)}</span>
                <span className="block text-[11px] text-slate-500">
                  {spec.bpm[0]}–{spec.bpm[1]} {t.bpm}
                </span>
              </span>
              <span className="text-xs tabular-nums text-slate-600">{f.int(counts[c])}</span>
            </label>
          );
        })}
      </fieldset>
      <p className="mt-2 text-[11px] text-slate-500">{t.training.selected(f.int(selectedTotal), f.int(samples.length))}</p>
    </RailSection>
  );
});
