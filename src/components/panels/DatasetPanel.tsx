import { memo, useMemo, useState } from 'react';
import { CLASS_SPECS, RHYTHM_CLASSES, RR_DOMAIN, type RhythmClass } from '../../domain/classes';
import { FEATURE_DESCRIPTION } from '../../domain/normalize';
import { mean, sequenceStats, stdDev } from '../../domain/stats';
import { fmtBytes, fmtInt } from '../../lib/format';
import type { DatasetInfo } from '../../state/appReducer';
import { ClassScatterChart } from '../charts/ClassScatterChart';
import { Button } from '../controls/Button';
import { InfoPopover, InfoTable } from '../layout/InfoPopover';
import { Panel, Placeholder, StatTile } from '../layout/Panel';

const PAGE_SIZE = 12;
type Group = 'all' | RhythmClass;

interface Props {
  dataset: DatasetInfo | null;
  selected: Record<RhythmClass, boolean>;
  onChartExported: (name: string) => void;
  onChartExportFailed: (message: string) => void;
}

interface ClassSummary {
  count: number;
  min: number;
  max: number;
  meanRR: number;
  meanSd: number;
  bpmMin: number;
  bpmMax: number;
}

function summarize(dataset: DatasetInfo): Record<RhythmClass, ClassSummary | null> {
  const out = {} as Record<RhythmClass, ClassSummary | null>;
  for (const c of RHYTHM_CLASSES) {
    const group = dataset.samples.filter((s) => s.label === c);
    if (group.length === 0) {
      out[c] = null;
      continue;
    }
    const all = group.flatMap((s) => s.rr);
    const means = group.map((s) => mean(s.rr));
    out[c] = {
      count: group.length,
      min: Math.min(...all),
      max: Math.max(...all),
      meanRR: mean(means),
      meanSd: mean(group.map((s) => stdDev(s.rr))),
      bpmMin: 60000 / Math.max(...means),
      bpmMax: 60000 / Math.min(...means),
    };
  }
  return out;
}

export const DatasetPanel = memo(function DatasetPanel({ dataset, selected, onChartExported, onChartExportFailed }: Props) {
  const [group, setGroup] = useState<Group>('all');
  const [page, setPage] = useState(0);
  const summary = useMemo(() => (dataset ? summarize(dataset) : null), [dataset]);
  const approxBytes = useMemo(() => (dataset ? JSON.stringify(dataset.samples).length : 0), [dataset]);

  const rows = useMemo(() => (dataset ? (group === 'all' ? dataset.samples : dataset.samples.filter((s) => s.label === group)) : []), [dataset, group]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const visible = rows.slice(current * PAGE_SIZE, current * PAGE_SIZE + PAGE_SIZE);

  const info = dataset && summary && (
    <InfoPopover label="Dataset details" title="Dataset details">
      <InfoTable
        rows={[
          ['Source', dataset.source === 'generated' ? 'Generated in Web Worker' : `File: ${dataset.fileName}`],
          ['Created', new Date(dataset.createdAt).toLocaleString()],
          ['Seed', dataset.seed ?? '—'],
          ['Sequences', fmtInt(dataset.samples.length)],
          ['Values', `${fmtInt(dataset.samples.length * 4)} RR intervals`],
          ['Size in memory', `≈ ${fmtBytes(approxBytes)} (JSON)`],
          ['Value range', `${RR_DOMAIN.min}–${RR_DOMAIN.max} ms (${(60000 / RR_DOMAIN.max).toFixed(0)}–${(60000 / RR_DOMAIN.min).toFixed(0)} bpm)`],
          ['Overlap zones', 'Brady/Normal 968–1034 ms · Normal/Tachy 588–612 ms'],
          ['Network input', FEATURE_DESCRIPTION],
        ]}
      />
      <table className="mt-3 w-full text-[11px]">
        <thead>
          <tr className="text-left text-slate-500">
            <th className="font-medium">Class</th>
            <th className="font-medium">n</th>
            <th className="font-medium">RR min–max</th>
            <th className="font-medium">bpm range</th>
            <th className="font-medium">avg SD</th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {RHYTHM_CLASSES.map((c) => {
            const s = summary[c];
            return (
              <tr key={c} className="border-t border-slate-100">
                <td className="py-0.5 font-medium" style={{ color: CLASS_SPECS[c].color }}>
                  {CLASS_SPECS[c].displayName}
                </td>
                <td>{s ? fmtInt(s.count) : 0}</td>
                <td>{s ? `${s.min}–${s.max}` : '—'}</td>
                <td>{s ? `${s.bpmMin.toFixed(0)}–${s.bpmMax.toFixed(0)}` : '—'}</td>
                <td>{s ? `${s.meanSd.toFixed(1)} ms` : '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </InfoPopover>
  );

  return (
    <Panel id="dataset" title="Dataset overview" subtitle={dataset ? `${dataset.source === 'generated' ? 'Generated' : `Loaded from ${dataset.fileName}`} · grouped by class` : 'Generated or loaded sequences, grouped by class.'} actions={info}>
      {!dataset || !summary ? (
        <Placeholder title="No dataset yet" className="h-48">
          Use step 1 to generate sequences (Normal, Tachycardia, Bradycardia) or load a CSV/JSON file. A summary, a class map and the data table will appear here.
        </Placeholder>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <StatTile label="Total" value={fmtInt(dataset.samples.length)} hint="sequences" />
            {RHYTHM_CLASSES.map((c) => (
              <StatTile
                key={c}
                label={CLASS_SPECS[c].displayName}
                color={CLASS_SPECS[c].color}
                value={fmtInt(summary[c]?.count ?? 0)}
                hint={selected[c] ? `avg ${summary[c] ? (60000 / summary[c].meanRR).toFixed(0) : '—'} bpm` : 'excluded from training'}
              />
            ))}
          </div>

          <ClassScatterChart samples={dataset.samples} onExported={onChartExported} onExportFailed={onChartExportFailed} />

          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div role="tablist" aria-label="Filter table by class group" className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs">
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
                    className={`rounded-md px-2.5 py-1 font-medium transition ${group === g ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                  >
                    {g === 'all' ? 'All' : CLASS_SPECS[g].displayName} ({fmtInt(g === 'all' ? dataset.samples.length : summary[g]?.count ?? 0)})
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1 text-xs text-slate-500">
                <Button size="sm" variant="ghost" disabled={current === 0} onClick={() => setPage(current - 1)} aria-label="Previous page">
                  ‹ Prev
                </Button>
                <span className="tabular-nums">
                  Page {current + 1} / {pages}
                </span>
                <Button size="sm" variant="ghost" disabled={current >= pages - 1} onClick={() => setPage(current + 1)} aria-label="Next page">
                  Next ›
                </Button>
              </div>
            </div>
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-xs">
                <caption className="sr-only">Dataset sequences</caption>
                <thead className="bg-slate-50 text-left text-slate-500">
                  <tr>
                    <th className="px-2 py-1.5 font-medium">#</th>
                    {[1, 2, 3, 4].map((i) => (
                      <th key={i} className="px-2 py-1.5 text-right font-medium">
                        RR{i}, ms
                      </th>
                    ))}
                    <th className="px-2 py-1.5 text-right font-medium">Mean</th>
                    <th className="px-2 py-1.5 text-right font-medium">bpm</th>
                    <th className="px-2 py-1.5 font-medium">Class</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {visible.map((s) => {
                    const st = sequenceStats(s.rr);
                    return (
                      <tr key={s.id} className={`border-t border-slate-100 ${selected[s.label] ? '' : 'text-slate-400'}`}>
                        <td className="px-2 py-1 text-slate-400">{s.id}</td>
                        {s.rr.map((v, i) => (
                          <td key={i} className="px-2 py-1 text-right">
                            {v}
                          </td>
                        ))}
                        <td className="px-2 py-1 text-right">{st.mean.toFixed(0)}</td>
                        <td className="px-2 py-1 text-right">{st.bpm.toFixed(0)}</td>
                        <td className="px-2 py-1">
                          <span className="inline-flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CLASS_SPECS[s.label].color }} />
                            {CLASS_SPECS[s.label].displayName}
                            {!selected[s.label] && <span className="text-[10px]">(excluded)</span>}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </Panel>
  );
});
