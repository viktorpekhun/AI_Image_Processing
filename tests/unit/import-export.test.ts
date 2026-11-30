import { describe, expect, it } from 'vitest';
import { summarizeDataset } from '../../src/components/dataset/datasetSummary';
import { RHYTHM_CLASSES } from '../../src/domain/classes';
import { mean, stdDev } from '../../src/domain/stats';
import { datasetToCsv } from '../../src/export/csv';
import { ImportError, importDatasetFile, MAX_IMPORT_BYTES } from '../../src/export/importDataset';
import { buildDatasetExport, toJson } from '../../src/export/json';
import { dataset } from './helpers';

const info = (n: number) => ({ samples: dataset(n), source: 'generated' as const, fileName: null, seed: 42, createdAt: 0 });
const failure = async (file: File) => {
  try {
    await importDatasetFile(file);
  } catch (e) {
    if (e instanceof ImportError) return e.reason.code;
    throw e;
  }
  return 'no error';
};

describe('CSV export', () => {
  it('writes a UTF-8 BOM, CRLF line endings, a header and one row per sequence', () => {
    const csv = datasetToCsv(dataset(5));
    expect(csv.startsWith('﻿id,rr1_ms,rr2_ms,rr3_ms,rr4_ms,mean_rr_ms,sd_rr_ms,bpm,label\r\n')).toBe(true);
    expect(csv.trim().split('\r\n')).toHaveLength(1 + 15);
  });
});

describe('dataset import', () => {
  it('reads back a CSV saved by the app (round trip)', async () => {
    const samples = dataset(20);
    const r = await importDatasetFile(new File([datasetToCsv(samples)], 'data.csv'));
    expect(r.skipped).toBe(0);
    expect(r.samples.map((s) => [s.rr, s.label])).toEqual(samples.map((s) => [s.rr, s.label]));
  });

  it('reads back a JSON saved by the app (round trip)', async () => {
    const d = info(20);
    const r = await importDatasetFile(new File([toJson(buildDatasetExport(d))], 'data.json'));
    expect(r.samples.map((s) => [s.rr, s.label])).toEqual(d.samples.map((s) => [s.rr, s.label]));
  });

  it('accepts a plain CSV with rr1..rr4 and semicolons, skipping invalid rows', async () => {
    const csv = 'rr1;rr2;rr3;rr4;label\n800;810;820;830;normal\n100;810;820;830;normal\n800;810;820;830;unknown\n450;440;455;445;TACHYCARDIA\n';
    const r = await importDatasetFile(new File([csv], 'plain.csv'));
    expect(r.samples).toHaveLength(2);
    expect(r.skipped).toBe(2);
    expect(r.samples[1]?.label).toBe('tachycardia');
  });

  it('rejects unsupported, broken or empty files with a specific reason', async () => {
    expect(await failure(new File(['x'], 'image.png'))).toBe('unsupportedType');
    expect(await failure(new File(['{not json'], 'a.json'))).toBe('invalidJson');
    expect(await failure(new File(['{"a":1}'], 'a.json'))).toBe('jsonShape');
    expect(await failure(new File(['a,b\n1,2'], 'a.csv'))).toBe('csvColumns');
    expect(await failure(new File(['rr1,rr2,rr3,rr4,label\n1,1,1,1,normal'], 'a.csv'))).toBe('noValidRows');
  });

  it('rejects files above the size limit before reading them', async () => {
    const big = new File([new Uint8Array(MAX_IMPORT_BYTES + 1)], 'big.csv');
    expect(await failure(big)).toBe('tooLarge');
  });
});

describe('dataset summary', () => {
  it('matches a direct computation', () => {
    const d = info(50);
    const s = summarizeDataset(d);
    for (const c of RHYTHM_CLASSES) {
      const g = d.samples.filter((x) => x.label === c);
      const all = g.flatMap((x) => [...x.rr]);
      expect(s[c]?.count).toBe(g.length);
      expect(s[c]?.min).toBe(all.reduce((a, b) => Math.min(a, b)));
      expect(s[c]?.max).toBe(all.reduce((a, b) => Math.max(a, b)));
      expect(s[c]?.meanRR).toBeCloseTo(mean(g.map((x) => mean(x.rr))));
      expect(s[c]?.meanSd).toBeCloseTo(mean(g.map((x) => stdDev(x.rr))));
    }
  });

  it('handles 150 000 sequences without exceeding the call stack (regression)', () => {
    expect(() => summarizeDataset(info(50000))).not.toThrow();
  });

  it('returns null for a class without sequences', () => {
    const d = { ...info(5), samples: info(5).samples.filter((s) => s.label !== 'normal') };
    expect(summarizeDataset(d).normal).toBeNull();
  });
});
