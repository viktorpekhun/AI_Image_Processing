import { CLASS_SPECS, RHYTHM_CLASSES, RR_DOMAIN } from '../../domain/classes';
import { useI18n } from '../../i18n/I18nProvider';
import type { DatasetInfo as Dataset } from '../../state/appReducer';
import { InfoPopover, InfoTable } from '../layout/InfoPopover';
import type { DatasetSummary } from './datasetSummary';

/** The "info" icon for the dataset: size, origin, numeric boundaries and per-class statistics. */
export function DatasetInfo({ dataset, summary, approxBytes }: { dataset: Dataset; summary: DatasetSummary; approxBytes: number }) {
  const { t, f, cls } = useI18n();
  const i = t.dataset.info;
  return (
    <InfoPopover label={i.label} title={i.label}>
      <InfoTable
        rows={[
          [i.source, dataset.source === 'generated' ? i.sourceGenerated : i.sourceFile(dataset.fileName)],
          [i.created, f.dateTime(dataset.createdAt)],
          [i.seed, dataset.seed ?? '—'],
          [i.sequences, f.int(dataset.samples.length)],
          [i.values, i.valuesText(f.int(dataset.samples.length * 4))],
          [i.memory, i.memoryText(f.bytes(approxBytes))],
          [i.range, `${RR_DOMAIN.min}–${RR_DOMAIN.max} ${t.ms} (${(60000 / RR_DOMAIN.max).toFixed(0)}–${(60000 / RR_DOMAIN.min).toFixed(0)} ${t.bpm})`],
          [i.overlap, i.overlapText],
          [i.input, t.featureDescription],
        ]}
      />
      <table className="mt-3 w-full text-[11px]">
        <thead>
          <tr className="text-left text-slate-500">
            <th className="font-medium">{i.colClass}</th>
            <th className="font-medium">n</th>
            <th className="font-medium">{i.colRange}</th>
            <th className="font-medium">{i.colBpm}</th>
            <th className="font-medium">{i.colSd}</th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {RHYTHM_CLASSES.map((c) => {
            const s = summary[c];
            return (
              <tr key={c} className="border-t border-slate-100">
                <td className="py-0.5 font-medium" style={{ color: CLASS_SPECS[c].color }}>
                  {cls(c)}
                </td>
                <td>{s ? f.int(s.count) : 0}</td>
                <td>{s ? `${s.min}–${s.max}` : '—'}</td>
                <td>{s ? `${s.bpmMin.toFixed(0)}–${s.bpmMax.toFixed(0)}` : '—'}</td>
                <td>{s ? `${f.num(s.meanSd, 1)} ${t.ms}` : '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </InfoPopover>
  );
}
