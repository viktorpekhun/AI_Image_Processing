import { memo, useMemo, useState } from 'react';
import { CLASS_SPECS, RHYTHM_CLASSES, type RhythmClass, type Sample } from '../../domain/classes';
import { sequenceStats } from '../../domain/stats';
import { useI18n } from '../../i18n/I18nProvider';
import { Button } from '../controls/Button';
import type { DatasetSummary } from './datasetSummary';

const PAGE_SIZE = 15;
type Group = 'all' | RhythmClass;

/** The sequences, grouped by class (tabs) and paged. */
export const SequenceTable = memo(function SequenceTable({ samples, summary }: { samples: readonly Sample[]; summary: DatasetSummary }) {
  const { t, f, cls } = useI18n();
  const d = t.dataset;
  const [group, setGroup] = useState<Group>('all');
  const [page, setPage] = useState(0);

  const rows = useMemo(() => (group === 'all' ? samples : samples.filter((s) => s.label === group)), [samples, group]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const visible = rows.slice(current * PAGE_SIZE, current * PAGE_SIZE + PAGE_SIZE);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div role="tablist" aria-label={d.groupTabs} className="inline-flex flex-wrap rounded-lg bg-slate-100 p-0.5 text-xs">
          {(['all', ...RHYTHM_CLASSES] as Group[]).map((g) => (
            <button
              key={g}
              role="tab"
              type="button"
              aria-selected={group === g}
              onClick={() => {
                setGroup(g);
                setPage(0);
              }}
              className={`rounded-md px-3 py-1 font-medium ${group === g ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
            >
              {g === 'all' ? d.all : cls(g)} ({f.int(g === 'all' ? samples.length : summary[g]?.count ?? 0)})
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1 text-xs text-slate-500">
          <Button size="sm" variant="ghost" disabled={current === 0} onClick={() => setPage(current - 1)} aria-label={t.common.prevPage}>
            {t.common.prev}
          </Button>
          <span className="tabular-nums">{t.common.pageOf(current + 1, pages)}</span>
          <Button size="sm" variant="ghost" disabled={current >= pages - 1} onClick={() => setPage(current + 1)} aria-label={t.common.nextPage}>
            {t.common.next}
          </Button>
        </div>
      </div>
      <div className="overflow-x-auto rounded-lg border border-slate-200">
        <table className="w-full text-xs">
          <caption className="sr-only">{d.tableCaption}</caption>
          <thead className="bg-slate-50 text-left text-slate-500">
            <tr>
              <th className="px-3 py-2 font-medium">#</th>
              {[1, 2, 3, 4].map((i) => (
                <th key={i} className="px-3 py-2 text-right font-medium">
                  {d.colRR(i)}
                </th>
              ))}
              <th className="px-3 py-2 text-right font-medium">{d.colMean}</th>
              <th className="px-3 py-2 text-right font-medium">{d.colBpm}</th>
              <th className="px-3 py-2 font-medium">{d.colClass}</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {visible.map((s) => {
              const st = sequenceStats(s.rr);
              return (
                <tr key={s.id} className="border-t border-slate-100">
                  <td className="px-3 py-1.5 text-slate-400">{s.id}</td>
                  {s.rr.map((v, i) => (
                    <td key={i} className="px-3 py-1.5 text-right">
                      {f.int(v)}
                    </td>
                  ))}
                  <td className="px-3 py-1.5 text-right">{f.int(st.mean)}</td>
                  <td className="px-3 py-1.5 text-right">{f.int(st.bpm)}</td>
                  <td className="px-3 py-1.5">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CLASS_SPECS[s.label].color }} />
                      {cls(s.label)}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
});
