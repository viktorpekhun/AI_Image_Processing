import { RHYTHM_CLASSES, type Sample } from '../domain/classes';
import type { EvaluationResult } from '../domain/metrics';
import { sequenceStats } from '../domain/stats';
import type { EpochPoint } from '../domain/training';
import type { LogMessage } from '../i18n/messages';
import type { LogEntry } from '../state/appReducer';

/* CRLF + UTF-8 BOM so the files open correctly in Excel on Windows. */
const BOM = '﻿';
const EOL = '\r\n';

const toCsv = (rows: (string | number)[][]) => BOM + rows.map((r) => r.join(',')).join(EOL) + EOL;
const round = (v: number, d = 2) => Number(v.toFixed(d));
const cell = (v: number | null) => (v === null ? '' : round(v, 4));

export const DATASET_CSV_HEADER = ['id', 'rr1_ms', 'rr2_ms', 'rr3_ms', 'rr4_ms', 'mean_rr_ms', 'sd_rr_ms', 'bpm', 'label'];

export function datasetToCsv(samples: readonly Sample[]): string {
  return toCsv([
    DATASET_CSV_HEADER,
    ...samples.map((s) => {
      const st = sequenceStats(s.rr);
      return [s.id, ...s.rr, round(st.mean), round(st.sd), round(st.bpm, 1), s.label];
    }),
  ]);
}

export function curveToCsv(curve: readonly EpochPoint[]): string {
  return toCsv([['epoch', 'training_error'], ...curve.map((p) => [p.iteration, p.error])]);
}

export function evaluationToCsv(e: EvaluationResult): string {
  return toCsv([
    ['actual \\ predicted', ...RHYTHM_CLASSES],
    ...RHYTHM_CLASSES.map((a) => [a, ...RHYTHM_CLASSES.map((p) => e.matrix[a][p])]),
    [],
    ['class', 'precision', 'recall', 'f1', 'support'],
    ...RHYTHM_CLASSES.map((c) => {
      const m = e.perClass[c];
      return [c, cell(m.precision), cell(m.recall), cell(m.f1), m.support];
    }),
    [],
    ['accuracy', round(e.accuracy, 4), `${e.correct}/${e.total}`],
  ]);
}

/** The log in the current UI language; `text` renders one message. */
export function logToText(log: readonly LogEntry[], text: (m: LogMessage) => string): string {
  return log.map((e) => `${new Date(e.at).toISOString()}  ${e.level.toUpperCase().padEnd(7)}  ${text(e.message)}`).join(EOL) + EOL;
}
