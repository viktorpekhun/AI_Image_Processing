import { FEATURE_COUNT } from '../../domain/normalize';
import { useI18n } from '../../i18n/I18nProvider';
import type { TrainedModel } from '../../state/appReducer';
import { InfoPopover, InfoTable } from '../layout/InfoPopover';

/** The "info" icon for the trained model. */
export function ModelInfo({ model }: { model: TrainedModel }) {
  const { t, f, cls } = useI18n();
  const i = t.training.info;
  const o = model.outcome;
  return (
    <InfoPopover label={i.label} title={i.title}>
      <InfoTable
        rows={[
          [i.library, 'brain.js 2.0.0-beta.24 (NeuralNetwork)'],
          [i.topology, `${FEATURE_COUNT} → ${model.config.hiddenLayers.join(' → ')} → 3 (sigmoid)`],
          [i.trainedOn, f.list(model.classes.map(cls))],
          [i.split, i.splitText(f.int(o.trainCount), f.int(o.testCount))],
          [i.epochs, i.epochsText(f.int(o.finalIteration), f.int(model.config.iterations), o.stoppedEarly)],
          [i.learningRate, f.dec(model.config.learningRate)],
          [i.errorThresh, f.dec(model.config.errorThresh)],
          [i.finalError, f.num(o.finalError, 5)],
          [i.trainTime, f.duration(o.trainMs)],
          [i.evalTime, f.duration(o.evalMs)],
          [i.trainedAt, f.time(model.trainedAt)],
        ]}
      />
    </InfoPopover>
  );
}
