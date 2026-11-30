import type { Dispatch } from 'react';
import { SequenceLineChart } from '../components/charts/SequenceLineChart';
import { Button } from '../components/controls/Button';
import { NumberField } from '../components/controls/NumberField';
import { DiceIcon, HeartPulseIcon } from '../components/icons';
import { Placeholder } from '../components/layout/Blocks';
import { EmptyState, PageHeader, PageLayout, RailSection } from '../components/layout/PageLayout';
import { ModelInfo } from '../components/training/ModelInfo';
import { CLASS_SPECS, RHYTHM_CLASSES, type RhythmClass, type RRSequence, type Sample } from '../domain/classes';
import { mean } from '../domain/stats';
import { routeHref } from '../hooks/useHashRoute';
import { useI18n } from '../i18n/I18nProvider';
import type { Action, InferenceState, TrainedModel } from '../state/appReducer';
import type { InferenceFormResult } from '../state/forms';

const EXAMPLES: { cls: RhythmClass; rr: RRSequence }[] = [
  { cls: 'normal', rr: [820, 840, 810, 830] },
  { cls: 'tachycardia', rr: [450, 440, 455, 445] },
  { cls: 'bradycardia', rr: [1150, 1180, 1120, 1160] },
];

interface Props {
  inference: InferenceState;
  parsed: InferenceFormResult;
  model: TrainedModel | null;
  hasDataset: boolean;
  samples: readonly Sample[] | null;
  dispatch: Dispatch<Action>;
  onClassify: (rr: RRSequence) => void;
  onSaved: (fileName: string) => void;
  onSaveFailed: (message: string) => void;
}

export function ClassifyPage({ inference, parsed, model, hasDataset, samples, dispatch, onClassify, onSaved, onSaveFailed }: Props) {
  const { t, f, cls, fieldError } = useI18n();
  const c = t.classify;

  if (!model) {
    return hasDataset ? (
      <EmptyState title={c.noModelTitle} href={routeHref('training')} linkLabel={c.goToTraining}>
        {c.noModelTrain}
      </EmptyState>
    ) : (
      <EmptyState title={c.noModelTitle} href={routeHref('dataset')} linkLabel={c.goToDataset}>
        {c.noModelData}
      </EmptyState>
    );
  }

  const filled = parsed.rr;
  const meanRR = filled ? mean(filled) : null;
  const result = inference.result;
  const sameAsResult = result && filled && result.rr.every((v, i) => v === filled[i]);

  const pickRandom = () => {
    if (!samples?.length) return;
    const s = samples[Math.floor(Math.random() * samples.length)]!;
    dispatch({ type: 'INFERENCE_PRESET', rr: s.rr, source: { kind: 'dataset', id: s.id }, expected: s.label });
  };

  return (
    <PageLayout
      railLabel={c.railLabel}
      rail={
        <>
          <RailSection title={c.rrTitle} description={c.rrHint}>
            <fieldset className="grid grid-cols-2 gap-2">
              <legend className="sr-only">{c.rrLegend}</legend>
              {inference.input.map((v, i) => (
                <NumberField
                  key={i}
                  label={c.beat(i + 1)}
                  value={v}
                  onChange={(value) => dispatch({ type: 'INFERENCE_INPUT_CHANGED', index: i, value })}
                  placeholder={String(EXAMPLES[0]!.rr[i])}
                  inputMode="decimal"
                  error={fieldError(parsed.errors[i])}
                />
              ))}
            </fieldset>
            <p className="mt-2 text-[11px] text-slate-500" aria-live="polite">
              {meanRR ? c.meanText(f.int(meanRR), f.int(60000 / meanRR)) : c.fillHint}
            </p>
          </RailSection>

          <RailSection title={c.examples}>
            <div className="flex flex-wrap gap-2">
              {EXAMPLES.map((e) => (
                <Button key={e.cls} size="sm" onClick={() => dispatch({ type: 'INFERENCE_PRESET', rr: e.rr, source: { kind: 'example', cls: e.cls }, expected: null })}>
                  {cls(e.cls)}
                </Button>
              ))}
              <Button size="sm" icon={<DiceIcon />} disabled={!samples?.length} onClick={pickRandom} title={c.randomTitle}>
                {c.random}
              </Button>
            </div>
          </RailSection>

          <RailSection title={c.classifyTitle}>
            <Button
              variant="primary"
              className="w-full"
              icon={<HeartPulseIcon />}
              disabled={!filled}
              onClick={() => filled && onClassify(filled)}
              title={filled ? c.classifyTitleReady : c.classifyTitleMissing}
            >
              {c.classify}
            </Button>
          </RailSection>
        </>
      }
    >
      <PageHeader
        title={c.title}
        description={c.intro(f.list(model.classes.map(cls)), f.pct(model.outcome.evaluation?.accuracy))}
        actions={<ModelInfo model={model} />}
      />

      {result && sameAsResult ? (
        <section aria-live="polite" className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{c.predicted}</p>
            <p className="mt-1 text-3xl font-semibold" style={{ color: CLASS_SPECS[result.prediction.label].color }}>
              {cls(result.prediction.label)}
            </p>
            <dl className="mt-3 space-y-1 text-sm text-slate-600">
              <div className="flex gap-2">
                <dt>{c.confidence}</dt>
                <dd className="font-semibold tabular-nums text-slate-900">{f.pct(result.prediction.confidence)}</dd>
              </div>
              <div className="flex gap-2">
                <dt>{c.inferenceTime}</dt>
                <dd className="tabular-nums text-slate-900">{f.duration(result.elapsedMs)}</dd>
              </div>
              {inference.expected && (
                <div className={`flex gap-2 ${inference.expected === result.prediction.label ? 'text-emerald-700' : 'text-red-700'}`}>
                  <dt>{c.trueLabel}</dt>
                  <dd className="font-semibold">
                    {cls(inference.expected)} {inference.expected === result.prediction.label ? c.correct : c.wrong}
                  </dd>
                </div>
              )}
            </dl>
          </div>
          <div>
            <p className="mb-2 text-xs font-medium text-slate-700">{c.outputs}</p>
            <ul className="space-y-2">
              {RHYTHM_CLASSES.map((k) => (
                <li key={k} className="grid grid-cols-[7.5rem_1fr_3.5rem] items-center gap-3 text-sm">
                  <span className="text-slate-600">{cls(k)}</span>
                  <span className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                    <span className="block h-full rounded-full" style={{ width: `${Math.min(100, result.prediction.scores[k] * 100)}%`, backgroundColor: CLASS_SPECS[k].color }} />
                  </span>
                  <span className="text-right font-mono text-xs tabular-nums text-slate-700">{f.num(result.prediction.scores[k], 3)}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : (
        <Placeholder title={filled ? c.readyTitle : c.emptyTitle} className="h-40">
          {filled ? c.readyBody : c.emptyBody}
        </Placeholder>
      )}

      {filled && <SequenceLineChart rr={filled} onExported={onSaved} onExportFailed={onSaveFailed} />}
    </PageLayout>
  );
}
