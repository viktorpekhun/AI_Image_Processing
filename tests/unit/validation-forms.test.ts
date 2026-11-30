import { describe, expect, it } from 'vitest';
import { parseDecimal, parseInteger, parseLayers } from '../../src/lib/validation';
import { DEFAULT_TRAIN_FORM } from '../../src/state/appReducer';
import { parseGenForm, parseInferenceForm, parseTrainForm, selectTrainingData } from '../../src/state/forms';
import { dataset } from './helpers';

describe('field parsing', () => {
  it('parses integers and rejects empty, fractional and out-of-range input', () => {
    expect(parseInteger('120', { min: 0, max: 50000 })).toEqual({ ok: true, value: 120 });
    expect(parseInteger(' ', { min: 0, max: 10 })).toEqual({ ok: false, error: { code: 'required' } });
    expect(parseInteger('1.5', { min: 0, max: 10 })).toEqual({ ok: false, error: { code: 'integer' } });
    expect(parseInteger('11', { min: 0, max: 10 })).toEqual({ ok: false, error: { code: 'range', min: 0, max: 10 } });
  });

  it('accepts both decimal separators and rejects non-numbers', () => {
    expect(parseDecimal('0,3', { min: 0, max: 1 })).toEqual({ ok: true, value: 0.3 });
    expect(parseDecimal('0.3', { min: 0, max: 1 })).toEqual({ ok: true, value: 0.3 });
    expect(parseDecimal('abc', { min: 0, max: 1 })).toEqual({ ok: false, error: { code: 'number' } });
  });

  it('parses hidden layers and enforces their limits', () => {
    const lim = { maxLayers: 4, maxNeurons: 64 };
    expect(parseLayers('8, 6', lim)).toEqual({ ok: true, value: [8, 6] });
    expect(parseLayers('8;6 4', lim)).toEqual({ ok: true, value: [8, 6, 4] });
    expect(parseLayers('', lim)).toEqual({ ok: false, error: { code: 'layersEmpty' } });
    expect(parseLayers('1,2,3,4,5', lim)).toEqual({ ok: false, error: { code: 'layersTooMany', max: 4 } });
    expect(parseLayers('8, x', lim)).toEqual({ ok: false, error: { code: 'layerNotInteger', value: 'x' } });
    expect(parseLayers('65', lim)).toEqual({ ok: false, error: { code: 'layerRange', max: 64 } });
  });
});

describe('generation form', () => {
  it('accepts the defaults (360 sequences) without warnings', () => {
    const r = parseGenForm({ normal: '120', tachycardia: '120', bradycardia: '120', seed: '42' });
    expect(r.options).toEqual({ perClass: { normal: 120, tachycardia: 120, bradycardia: 120 }, seed: 42 });
    expect(r.belowMinimum).toBe(false);
  });

  it('warns at the 250-sequence boundary but allows generation', () => {
    expect(parseGenForm({ normal: '250', tachycardia: '0', bradycardia: '0', seed: '1' }).belowMinimum).toBe(true);
    expect(parseGenForm({ normal: '251', tachycardia: '0', bradycardia: '0', seed: '1' }).belowMinimum).toBe(false);
  });

  it('refuses an empty dataset and invalid values', () => {
    expect(parseGenForm({ normal: '0', tachycardia: '0', bradycardia: '0', seed: '1' })).toMatchObject({ options: null, formError: 'noSequences' });
    expect(parseGenForm({ normal: '50001', tachycardia: '1', bradycardia: '1', seed: '1' }).errors.normal?.code).toBe('range');
    expect(parseGenForm({ normal: '1', tachycardia: '1', bradycardia: '1', seed: 'abc' }).errors.seed?.code).toBe('integer');
  });
});

describe('training form', () => {
  it('accepts the defaults', () => {
    expect(parseTrainForm(DEFAULT_TRAIN_FORM).config).toEqual({ iterations: 10000, learningRate: 0.3, errorThresh: 0.005, hiddenLayers: [8, 6], testRatio: 0.2 });
  });

  it('rejects learning rate 1, which brain.js does not accept (regression)', () => {
    const r = parseTrainForm({ ...DEFAULT_TRAIN_FORM, learningRate: '1' });
    expect(r.config).toBeNull();
    expect(r.errors.learningRate).toEqual({ code: 'range', min: 0.001, max: 0.99 });
    expect(parseTrainForm({ ...DEFAULT_TRAIN_FORM, learningRate: '0.99' }).config?.learningRate).toBe(0.99);
  });

  it('rejects epochs and test share outside their limits', () => {
    expect(parseTrainForm({ ...DEFAULT_TRAIN_FORM, iterations: '0' }).errors.iterations?.code).toBe('range');
    expect(parseTrainForm({ ...DEFAULT_TRAIN_FORM, testRatio: '0.6' }).errors.testRatio?.code).toBe('range');
  });
});

describe('classification form', () => {
  it('waits for all four values without showing errors', () => {
    expect(parseInferenceForm(['800', '', '', ''])).toEqual({ rr: null, errors: [undefined, undefined, undefined, undefined] });
  });

  it('rejects values outside 300–1500 ms and accepts valid ones', () => {
    expect(parseInferenceForm(['299', '800', '800', '800']).errors[0]?.code).toBe('range');
    expect(parseInferenceForm(['820', '840', '810', '830']).rr).toEqual([820, 840, 810, 830]);
  });
});

describe('training data selection', () => {
  const ds = { samples: dataset(10), source: 'generated' as const, fileName: null, seed: 1, createdAt: 0 };
  const all = { normal: true, tachycardia: true, bradycardia: true };

  it('blocks training without a dataset', () => {
    expect(selectTrainingData(null, all).blockers).toEqual([{ code: 'noDataset' }]);
  });

  it('requires at least two classes', () => {
    expect(selectTrainingData(ds, { normal: true, tachycardia: false, bradycardia: false }).blockers).toEqual([{ code: 'needTwoClasses' }]);
  });

  it('requires at least two sequences per selected class', () => {
    const tiny = { ...ds, samples: [...ds.samples.filter((s) => s.label !== 'bradycardia'), { id: 999, rr: [1200, 1200, 1200, 1200] as const, label: 'bradycardia' as const }] };
    expect(selectTrainingData(tiny, all).blockers).toEqual([{ code: 'classTooSmall', cls: 'bradycardia' }]);
  });

  it('returns only the selected classes when training is allowed', () => {
    const r = selectTrainingData(ds, { normal: true, tachycardia: true, bradycardia: false });
    expect(r.blockers).toEqual([]);
    expect(r.samples).toHaveLength(20);
    expect(r.classes).toEqual(['normal', 'tachycardia']);
  });
});
