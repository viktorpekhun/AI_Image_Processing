import { CLASS_SPECS, RHYTHM_CLASSES } from '../../domain/classes';
import type { EvaluationResult } from '../../domain/metrics';
import { useI18n } from '../../i18n/I18nProvider';

/** 3×3 table (rows = actual, columns = predicted); cell shade = share of the row. */
export function ConfusionMatrix({ evaluation }: { evaluation: EvaluationResult }) {
  const { t, f, cls } = useI18n();
  return (
    <div className="max-w-3xl space-y-4">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[22rem] border-separate border-spacing-1 text-xs">
          <caption className="sr-only">{t.charts.matrixCaption}</caption>
          <thead>
            <tr>
              <th className="text-left font-medium text-slate-500" scope="col">
                {t.charts.matrixCorner}
              </th>
              {RHYTHM_CLASSES.map((p) => (
                <th key={p} scope="col" className="px-1 font-medium" style={{ color: CLASS_SPECS[p].color }}>
                  {cls(p)}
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
                    {cls(a)}
                  </th>
                  {RHYTHM_CLASSES.map((p) => {
                    const n = evaluation.matrix[a][p];
                    const share = rowTotal ? n / rowTotal : 0;
                    const rgb = a === p ? '16, 185, 129' : '239, 68, 68';
                    return (
                      <td
                        key={p}
                        className="h-11 rounded-md text-center tabular-nums"
                        style={{ backgroundColor: n ? `rgba(${rgb}, ${0.12 + share * 0.6})` : '#f8fafc' }}
                        title={t.charts.matrixCell(cls(a), cls(p), n, rowTotal)}
                      >
                        <div className="text-sm font-semibold text-slate-900">{n}</div>
                        <div className="text-[10px] text-slate-600">{rowTotal ? f.pct(share, 0) : '—'}</div>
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
            <th className="font-medium">{t.charts.colClass}</th>
            <th className="font-medium" title={t.charts.precisionTitle}>
              {t.charts.precision}
            </th>
            <th className="font-medium" title={t.charts.recallTitle}>
              {t.charts.recall}
            </th>
            <th className="font-medium">{t.charts.f1}</th>
            <th className="font-medium">{t.charts.support}</th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {RHYTHM_CLASSES.map((c) => {
            const m = evaluation.perClass[c];
            return (
              <tr key={c} className="border-t border-slate-100">
                <td className="py-1 font-medium" style={{ color: CLASS_SPECS[c].color }}>
                  {cls(c)}
                </td>
                <td>{f.pct(m.precision)}</td>
                <td>{f.pct(m.recall)}</td>
                <td>{f.pct(m.f1)}</td>
                <td>{m.support}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
