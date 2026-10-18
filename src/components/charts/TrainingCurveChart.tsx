import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { EpochPoint } from '../../domain/training';
import { fmtInt } from '../../lib/format';
import { Placeholder } from '../layout/Panel';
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

const fmtError = (v: number) => (v >= 0.01 ? v.toFixed(3) : v.toExponential(1));

export function TrainingCurveChart({ curve, errorThresh, running, onExported, onExportFailed }: Props) {
  const errors = curve.map((p) => p.error).filter((e) => e > 0);
  if (errorThresh) errors.push(errorThresh);
  const lo = errors.length ? Math.min(...errors) * 0.8 : 0.001;
  const hi = errors.length ? Math.max(...errors) * 1.2 : 1;

  return (
    <ChartFrame
      title="Training error by epoch"
      description="Mean squared error on the training set (log scale). The dashed line is the early-stop threshold."
      fileBase="training-curve"
      legend={[
        { label: 'Training error', color: LINE },
        { label: 'Error threshold', color: THRESH },
      ]}
      hasData={curve.length > 0}
      onExported={onExported}
      onExportFailed={onExportFailed}
      placeholder={
        <Placeholder title={running ? 'Waiting for the first epochs…' : 'Training curve will appear here'} className="h-64">
          Click <b>Train network</b> (step 3). The curve updates live while the Web Worker trains.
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
            tickFormatter={fmtInt}
            stroke="#64748b"
            fontSize={11}
            label={{ value: 'Epoch', position: 'insideBottom', offset: -10, fill: '#64748b', fontSize: 11 }}
          />
          <YAxis
            scale="log"
            domain={[lo, hi]}
            allowDataOverflow
            tickFormatter={fmtError}
            stroke="#64748b"
            fontSize={11}
            width={56}
            label={{ value: 'Error', angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 11 }}
          />
          <Tooltip formatter={(v) => [Number(v).toFixed(5), 'Error']} labelFormatter={(l) => `Epoch ${fmtInt(Number(l))}`} />
          {errorThresh && <ReferenceLine y={errorThresh} stroke={THRESH} strokeDasharray="6 4" />}
          <Line type="monotone" dataKey="error" stroke={LINE} strokeWidth={2} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}
