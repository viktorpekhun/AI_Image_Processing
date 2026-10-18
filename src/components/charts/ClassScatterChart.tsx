import { useMemo } from 'react';
import { CartesianGrid, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from 'recharts';
import { CLASS_SPECS, RHYTHM_CLASSES, type Sample } from '../../domain/classes';
import { sequenceStats } from '../../domain/stats';
import { Placeholder } from '../layout/Panel';
import { ChartFrame } from './ChartFrame';

/** Points drawn per class; keeps SVG rendering fast on large datasets. */
const MAX_POINTS_PER_CLASS = 300;

interface Props {
  samples: readonly Sample[] | null;
  onExported?: (name: string) => void;
  onExportFailed?: (message: string) => void;
}

export function ClassScatterChart({ samples, onExported, onExportFailed }: Props) {
  const series = useMemo(() => {
    if (!samples) return [];
    return RHYTHM_CLASSES.map((c) => {
      const group = samples.filter((s) => s.label === c);
      const step = Math.max(1, Math.ceil(group.length / MAX_POINTS_PER_CLASS));
      const points = group
        .filter((_, i) => i % step === 0)
        .map((s) => {
          const st = sequenceStats(s.rr);
          return { mean: Math.round(st.mean), sd: Number(st.sd.toFixed(1)) };
        });
      return { cls: c, points, total: group.length };
    }).filter((s) => s.total > 0);
  }, [samples]);

  const sampled = series.some((s) => s.points.length < s.total);

  return (
    <ChartFrame
      title="Class map: mean RR vs beat-to-beat variability"
      description={`Each dot is one 4-beat sequence. Overlapping clouds are the hard cases for the network.${sampled ? ` Showing up to ${MAX_POINTS_PER_CLASS} points per class.` : ''}`}
      fileBase="class-scatter"
      legend={series.map((s) => ({ label: CLASS_SPECS[s.cls].displayName, color: CLASS_SPECS[s.cls].color }))}
      hasData={series.length > 0}
      onExported={onExported}
      onExportFailed={onExportFailed}
      placeholder={<Placeholder title="Class map will appear here" className="h-64">Generate or load a dataset in step 1.</Placeholder>}
    >
      <ResponsiveContainer width="100%" height={260}>
        <ScatterChart margin={{ top: 8, right: 16, bottom: 18, left: 8 }}>
          <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
          <XAxis
            dataKey="mean"
            type="number"
            name="Mean RR"
            unit=" ms"
            domain={[300, 1500]}
            ticks={[300, 500, 700, 900, 1100, 1300, 1500]}
            stroke="#64748b"
            fontSize={11}
            label={{ value: 'Mean RR interval, ms (lower = faster heart)', position: 'insideBottom', offset: -10, fill: '#64748b', fontSize: 11 }}
          />
          <YAxis
            dataKey="sd"
            type="number"
            name="SD"
            unit=" ms"
            stroke="#64748b"
            fontSize={11}
            width={56}
            label={{ value: 'SD, ms', angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 11 }}
          />
          <ZAxis range={[18, 18]} />
          <Tooltip cursor={{ strokeDasharray: '3 3' }} />
          {series.map((s) => (
            <Scatter
              key={s.cls}
              name={CLASS_SPECS[s.cls].displayName}
              data={s.points}
              fill={CLASS_SPECS[s.cls].color}
              fillOpacity={0.55}
              isAnimationActive={false}
            />
          ))}
        </ScatterChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}
