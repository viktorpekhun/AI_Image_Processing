import { CartesianGrid, Line, LineChart, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CLASS_SPECS, RHYTHM_CLASSES, RR_DOMAIN, type RRSequence } from '../../domain/classes';
import { ChartFrame } from './ChartFrame';

interface Props {
  rr: RRSequence;
  onExported?: (name: string) => void;
  onExportFailed?: (message: string) => void;
}

/** Tachogram of the 4 entered RR intervals against the mean-RR band of every class. */
export function SequenceLineChart({ rr, onExported, onExportFailed }: Props) {
  const data = rr.map((v, i) => ({ beat: `Beat ${i + 1}`, rr: v }));
  return (
    <ChartFrame
      title="Entered sequence vs class bands"
      description="Shaded areas are the mean-RR ranges each class was generated from (they overlap at the edges)."
      fileBase="sequence-tachogram"
      legend={[...RHYTHM_CLASSES.map((c) => ({ label: `${CLASS_SPECS[c].displayName} band`, color: CLASS_SPECS[c].color })), { label: 'Input', color: '#0f172a' }]}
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
            stroke="#64748b"
            fontSize={11}
            width={56}
            label={{ value: 'RR, ms', angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 11 }}
          />
          <Tooltip formatter={(v) => [`${v} ms`, 'RR interval']} />
          <Line type="linear" dataKey="rr" stroke="#0f172a" strokeWidth={2} dot={{ r: 4, fill: '#0f172a' }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}
