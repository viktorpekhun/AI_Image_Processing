import { CLASS_SPECS, RHYTHM_CLASSES } from '../../domain/classes';
import type { EvaluationResult } from '../../domain/metrics';
import { fmtPct } from '../../lib/format';

/** 3×3 table (rows = actual, columns = predicted); cell shade = share of the row. */
export function ConfusionMatrix({ evaluation }: { evaluation: EvaluationResult }) {
  return (
    <div className="space-y-3">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[22rem] border-separate border-spacing-1 text-xs">
          <caption className="mb-1 text-left text-[11px] text-slate-500">Rows: actual class · Columns: predicted class · Test set only</caption>
          <thead>
            <tr>
              <th className="text-left font-medium text-slate-500" scope="col">
                Actual ↓ / Predicted →
              </th>
              {RHYTHM_CLASSES.map((p) => (
                <th key={p} scope="col" className="px-1 font-medium" style={{ color: CLASS_SPECS[p].color }}>
                  {CLASS_SPECS[p].displayName}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {RHYTHM_CLASSES.map((a) => {
              const rowTotal = RHYTHM_CLASSES.reduce((s, p) => s + evaluation.matrix[a][p], 0);
              return (
                <tr key={a}>
                  <th scope="row" className="pr-2 text-left font-medium" style={{ color: CLASS_SPECS[a].color }}>
                    {CLASS_SPECS[a].displayName}
                  </th>
                  {RHYTHM_CLASSES.map((p) => {
                    const n = evaluation.matrix[a][p];
                    const share = rowTotal ? n / rowTotal : 0;
                    const diagonal = a === p;
                    const rgb = diagonal ? '16, 185, 129' : '239, 68, 68';
                    return (
                      <td
                        key={p}
                        className="h-11 rounded-md text-center tabular-nums"
                        style={{ backgroundColor: n ? `rgba(${rgb}, ${0.12 + share * 0.6})` : '#f8fafc' }}
                        title={`${CLASS_SPECS[a].displayName} predicted as ${CLASS_SPECS[p].displayName}: ${n} of ${rowTotal}`}
                      >
                        <div className="text-sm font-semibold text-slate-900">{n}</div>
                        <div className="text-[10px] text-slate-600">{rowTotal ? fmtPct(share, 0) : '—'}</div>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <table className="w-full text-xs">
        <thead>
          <tr className="text-left text-slate-500">
            <th className="font-medium">Class</th>
            <th className="font-medium" title="Of everything predicted as this class, how much was right">
              Precision
            </th>
            <th className="font-medium" title="Of everything that really is this class, how much was found">
              Recall
            </th>
            <th className="font-medium">F1</th>
            <th className="font-medium">Test samples</th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {RHYTHM_CLASSES.map((c) => {
            const m = evaluation.perClass[c];
            return (
              <tr key={c} className="border-t border-slate-100">
                <td className="py-1 font-medium" style={{ color: CLASS_SPECS[c].color }}>
                  {CLASS_SPECS[c].displayName}
                </td>
                <td>{fmtPct(m.precision)}</td>
                <td>{fmtPct(m.recall)}</td>
                <td>{fmtPct(m.f1)}</td>
                <td>{m.support}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
