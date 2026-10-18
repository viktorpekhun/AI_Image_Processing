import { memo, type Dispatch } from 'react';
import { CLASS_SPECS, RHYTHM_CLASSES, type RRSequence, type Sample } from '../../domain/classes';
import { mean } from '../../domain/stats';
import { fmtDuration, fmtPct } from '../../lib/format';
import type { Action, InferenceState, TrainedModel } from '../../state/appReducer';
import type { InferenceFormResult } from '../../state/forms';
import { SequenceLineChart } from '../charts/SequenceLineChart';
import { Button } from '../controls/Button';
import { NumberField } from '../controls/NumberField';
import { DiceIcon, HeartPulseIcon } from '../icons';
import { Panel, Placeholder } from '../layout/Panel';

const EXAMPLES: { label: string; rr: RRSequence }[] = [
  { label: 'Normal', rr: [820, 840, 810, 830] },
  { label: 'Tachycardia', rr: [450, 440, 455, 445] },
  { label: 'Bradycardia', rr: [1150, 1180, 1120, 1160] },
];

interface Props {
  inference: InferenceState;
  parsed: InferenceFormResult;
  model: TrainedModel | null;
  samples: readonly Sample[] | null;
  dispatch: Dispatch<Action>;
  onClassify: (rr: RRSequence) => void;
  onChartExported: (name: string) => void;
  onChartExportFailed: (message: string) => void;
}

export const InferencePanel = memo(function InferencePanel({ inference, parsed, model, samples, dispatch, onClassify, onChartExported, onChartExportFailed }: Props) {
  const filled = parsed.rr;
  const meanRR = filled ? mean(filled) : null;
  const result = inference.result;
  const sameAsResult = result && filled && result.rr.every((v, i) => v === filled[i]);

  const pickRandom = () => {
    if (!samples?.length) return;
    const s = samples[Math.floor(Math.random() * samples.length)]!;
    dispatch({ type: 'INFERENCE_PRESET', rr: s.rr, source: `dataset sequence #${s.id}`, expected: s.label });
  };

  return (
    <Panel id="inference" step={4} title="Classify a sequence" subtitle="Enter 4 RR intervals and let the trained network name the rhythm.">
      <div className="space-y-3">
        <fieldset className="grid grid-cols-4 gap-2">
          <legend className="mb-1 text-xs font-medium text-slate-700">RR intervals, ms (300–1500)</legend>
          {inference.input.map((v, i) => (
            <NumberField
              key={i}
              label={`Beat ${i + 1}`}
              value={v}
              onChange={(value) => dispatch({ type: 'INFERENCE_INPUT_CHANGED', index: i, value })}
              placeholder={String(EXAMPLES[0]!.rr[i])}
              inputMode="decimal"
              error={parsed.errors[i]}
            />
          ))}
        </fieldset>
        <p className="-mt-1 text-[11px] text-slate-500" aria-live="polite">
          {meanRR ? (
            <>
              Mean RR <b className="tabular-nums text-slate-700">{meanRR.toFixed(0)} ms</b> ≈ <b className="tabular-nums text-slate-700">{(60000 / meanRR).toFixed(0)} bpm</b>
            </>
          ) : (
            'Fill all four beats, or use an example below.'
          )}
        </p>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-slate-500">Examples:</span>
          {EXAMPLES.map((e) => (
            <Button key={e.label} size="sm" onClick={() => dispatch({ type: 'INFERENCE_PRESET', rr: e.rr, source: `"${e.label}" example`, expected: null })}>
              {e.label}
            </Button>
          ))}
          <Button size="sm" icon={<DiceIcon />} disabled={!samples?.length} onClick={pickRandom} title="Copy a random sequence from the dataset (its true label is shown after classification)">
            Random from dataset
          </Button>
        </div>

        <Button
          variant="primary"
          icon={<HeartPulseIcon />}
          disabled={!model || !filled}
          onClick={() => filled && onClassify(filled)}
          title={!model ? 'Train a model first (step 3)' : !filled ? 'Enter all four RR intervals' : 'Run the trained network on this sequence'}
        >
          Classify rhythm
        </Button>

        {!model ? (
          <Placeholder title="The prediction will appear here">Train a network in step 3 to enable classification.</Placeholder>
        ) : result && sameAsResult ? (
          <div className="space-y-3 rounded-lg border border-slate-200 p-3" aria-live="polite">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] uppercase tracking-wide text-slate-500">Predicted rhythm</p>
                <p className="text-xl font-semibold" style={{ color: CLASS_SPECS[result.prediction.label].color }}>
                  {CLASS_SPECS[result.prediction.label].displayName}
                </p>
              </div>
              <div className="text-right text-[11px] text-slate-500">
                <p>
                  Confidence <b className="text-slate-800">{fmtPct(result.prediction.confidence)}</b>
                </p>
                <p>Inference {fmtDuration(result.elapsedMs)}</p>
                {inference.expected && (
                  <p className={inference.expected === result.prediction.label ? 'text-emerald-700' : 'text-red-700'}>
                    True label: {CLASS_SPECS[inference.expected].displayName} {inference.expected === result.prediction.label ? '✓' : '✗'}
                  </p>
                )}
              </div>
            </div>
            <ul className="space-y-1">
              {RHYTHM_CLASSES.map((c) => (
                <li key={c} className="grid grid-cols-[6.5rem_1fr_3.5rem] items-center gap-2 text-xs">
                  <span className="text-slate-600">{CLASS_SPECS[c].displayName}</span>
                  <span className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <span className="block h-full rounded-full" style={{ width: `${Math.min(100, result.prediction.scores[c] * 100)}%`, backgroundColor: CLASS_SPECS[c].color }} />
                  </span>
                  <span className="text-right font-mono tabular-nums text-slate-700">{result.prediction.scores[c].toFixed(3)}</span>
                </li>
              ))}
            </ul>
            <p className="text-[10px] text-slate-400">Raw output activations of the 3 output neurons (sigmoid, 0–1).</p>
          </div>
        ) : (
          <Placeholder title="Ready to classify">Press “Classify rhythm” to see the predicted class and the network’s output scores.</Placeholder>
        )}

        {filled && <SequenceLineChart rr={filled} onExported={onChartExported} onExportFailed={onChartExportFailed} />}
      </div>
    </Panel>
  );
});
