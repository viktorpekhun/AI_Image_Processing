import { CartesianGrid, Line, LineChart, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CLASS_SPECS, RHYTHM_CLASSES, RR_DOMAIN, type RRSequence } from '../../domain/classes';
import { useI18n } from '../../i18n/I18nProvider';
import { ChartFrame } from './ChartFrame';

interface Props {
  rr: RRSequence;
  onExported?: (name: string) => void;
  onExportFailed?: (message: string) => void;
}

/** Tachogram of the 4 entered RR intervals against the mean-RR band of every class. */
export function SequenceLineChart({ rr, onExported, onExportFailed }: Props) {
  const { t, f, cls } = useI18n();
  const data = rr.map((v, i) => ({ beat: t.charts.beat(i + 1), rr: v }));
  return (
    <ChartFrame
      title={t.charts.sequenceTitle}
      description={t.charts.sequenceHint}
      fileBase="sequence-tachogram"
      legend={[...RHYTHM_CLASSES.map((c) => ({ label: t.charts.band(cls(c)), color: CLASS_SPECS[c].color })), { label: t.charts.input, color: '#0f172a' }]}
      hasData
      placeholder={null}
      onExported={onExported}
      onExportFailed={onExportFailed}
    >
      <ResponsiveContainer width="100%" height={200}>
        <LineChart data={data} margin={{ top: 8, right: 16, bottom: 4, left: 8 }}>
          {RHYTHM_CLASSES.map((c) => (
            <ReferenceArea key={c} y1={CLASS_SPECS[c].meanRR[0]} y2={CLASS_SPECS[c].meanRR[1]} fill={CLASS_SPECS[c].color} fillOpacity={0.1} stroke="none" ifOverflow="hidden" />
          ))}
          <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
          <XAxis dataKey="beat" stroke="#64748b" fontSize={11} />
          <YAxis
            domain={[RR_DOMAIN.min, RR_DOMAIN.max]}
            ticks={[300, 600, 900, 1200, 1500]}
            tickFormatter={f.int}
            stroke="#64748b"
            fontSize={11}
            width={56}
            label={{ value: t.charts.rrAxis, angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 11 }}
          />
          <Tooltip formatter={(v) => [`${f.dec(Number(v))} ${t.ms}`, t.charts.rrInterval]} />
          <Line type="linear" dataKey="rr" stroke="#0f172a" strokeWidth={2} dot={{ r: 4, fill: '#0f172a' }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}
