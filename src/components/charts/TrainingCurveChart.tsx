import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { EpochPoint } from '../../domain/training';
import { useI18n } from '../../i18n/I18nProvider';
import { Placeholder } from '../layout/Blocks';
import { ChartFrame } from './ChartFrame';

interface Props {
  curve: EpochPoint[];
  errorThresh: number | null;
  running: boolean;
  onExported?: (name: string) => void;
  onExportFailed?: (message: string) => void;
}

const LINE = '#0284c7';
const THRESH = '#f59e0b';

export function TrainingCurveChart({ curve, errorThresh, running, onExported, onExportFailed }: Props) {
  const { t, f } = useI18n();
  const errors = curve.map((p) => p.error).filter((e) => e > 0);
  if (errorThresh) errors.push(errorThresh);
  const lo = errors.length ? Math.min(...errors) * 0.8 : 0.001;
  const hi = errors.length ? Math.max(...errors) * 1.2 : 1;
  const fmtError = (v: number) => (v >= 0.01 ? f.num(v, 3) : f.sci(v));

  return (
    <ChartFrame
      title={t.charts.curveTitle}
      description={t.charts.curveHint}
      fileBase="training-curve"
      legend={[
        { label: t.charts.curveLegendError, color: LINE },
        { label: t.charts.curveLegendThresh, color: THRESH },
      ]}
      hasData={curve.length > 0}
      onExported={onExported}
      onExportFailed={onExportFailed}
      placeholder={
        <Placeholder title={running ? t.charts.curveWaiting : t.charts.curveEmpty} className="h-64">
          {t.charts.curveEmptyBody}
        </Placeholder>
      }
    >
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={curve} margin={{ top: 8, right: 16, bottom: 18, left: 8 }}>
          <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
          <XAxis
            dataKey="iteration"
            type="number"
            domain={[0, 'dataMax']}
            tickFormatter={f.int}
            stroke="#64748b"
            fontSize={11}
            label={{ value: t.charts.epoch, position: 'insideBottom', offset: -10, fill: '#64748b', fontSize: 11 }}
          />
          <YAxis
            scale="log"
            domain={[lo, hi]}
            allowDataOverflow
            tickFormatter={fmtError}
            stroke="#64748b"
            fontSize={11}
            width={56}
            label={{ value: t.charts.error, angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 11 }}
          />
          <Tooltip formatter={(v) => [f.num(Number(v), 5), t.charts.error]} labelFormatter={(l) => t.charts.epochN(f.int(Number(l)))} />
          {errorThresh && <ReferenceLine y={errorThresh} stroke={THRESH} strokeDasharray="6 4" />}
          <Line type="monotone" dataKey="error" stroke={LINE} strokeWidth={2} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}
