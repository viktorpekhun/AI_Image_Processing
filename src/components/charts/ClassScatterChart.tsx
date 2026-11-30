import { useMemo } from 'react';
import { CartesianGrid, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from 'recharts';
import { CLASS_SPECS, RHYTHM_CLASSES, type Sample } from '../../domain/classes';
import { sequenceStats } from '../../domain/stats';
import { useI18n } from '../../i18n/I18nProvider';
import { Placeholder } from '../layout/Blocks';
import { ChartFrame } from './ChartFrame';

/** Points drawn per class; keeps SVG rendering fast on large datasets. */
const MAX_POINTS_PER_CLASS = 300;

interface Props {
  samples: readonly Sample[] | null;
  onExported?: (name: string) => void;
  onExportFailed?: (message: string) => void;
}

export function ClassScatterChart({ samples, onExported, onExportFailed }: Props) {
  const { t, cls } = useI18n();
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
  const unit = ` ${t.ms}`;

  return (
    <ChartFrame
      title={t.charts.scatterTitle}
      description={t.charts.scatterHint + (sampled ? t.charts.scatterSampled(MAX_POINTS_PER_CLASS) : '')}
      fileBase="class-scatter"
      legend={series.map((s) => ({ label: cls(s.cls), color: CLASS_SPECS[s.cls].color }))}
      hasData={series.length > 0}
      onExported={onExported}
      onExportFailed={onExportFailed}
      placeholder={
        <Placeholder title={t.charts.scatterEmpty} className="h-64">
          {t.charts.scatterEmptyBody}
        </Placeholder>
      }
    >
      <ResponsiveContainer width="100%" height={260}>
        <ScatterChart margin={{ top: 8, right: 16, bottom: 18, left: 8 }}>
          <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
          <XAxis
            dataKey="mean"
            type="number"
            name={t.charts.meanRR}
            unit={unit}
            domain={[300, 1500]}
            ticks={[300, 500, 700, 900, 1100, 1300, 1500]}
            stroke="#64748b"
            fontSize={11}
            label={{ value: t.charts.meanRRAxis, position: 'insideBottom', offset: -10, fill: '#64748b', fontSize: 11 }}
          />
          <YAxis
            dataKey="sd"
            type="number"
            name={t.charts.sd}
            unit={unit}
            stroke="#64748b"
            fontSize={11}
            width={56}
            label={{ value: t.charts.sdAxis, angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 11 }}
          />
          <ZAxis range={[18, 18]} />
          <Tooltip cursor={{ strokeDasharray: '3 3' }} />
          {series.map((s) => (
            <Scatter key={s.cls} name={cls(s.cls)} data={s.points} fill={CLASS_SPECS[s.cls].color} fillOpacity={0.55} isAnimationActive={false} />
          ))}
        </ScatterChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}
