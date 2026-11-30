import { RHYTHM_CLASSES, RR_DOMAIN, type RhythmClass, type RRSequence, type Sample } from '../domain/classes';
import type { ImportFailure } from '../i18n/messages';

/** A load failure with a language-neutral reason. */
export class ImportError extends Error {
  constructor(readonly reason: ImportFailure) {
    super(reason.code);
    this.name = 'ImportError';
  }
}

export interface ImportResult {
  samples: Sample[];
  skipped: number;
}

export const MAX_IMPORT_BYTES = 20 * 1024 * 1024;

const isClass = (v: unknown): v is RhythmClass => typeof v === 'string' && (RHYTHM_CLASSES as readonly string[]).includes(v);

function toSequence(values: unknown[]): RRSequence | null {
  if (values.length !== 4) return null;
  const nums = values.map(Number);
  if (nums.some((n) => !Number.isFinite(n) || n < RR_DOMAIN.min || n > RR_DOMAIN.max)) return null;
  return [nums[0]!, nums[1]!, nums[2]!, nums[3]!];
}

function fromJson(text: string): ImportResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new ImportError({ code: 'invalidJson' });
  }
  const rows: unknown[] = Array.isArray(data)
    ? data
    : data && typeof data === 'object' && Array.isArray((data as { samples?: unknown }).samples)
      ? (data as { samples: unknown[] }).samples
      : [];
  if (rows.length === 0) throw new ImportError({ code: 'jsonShape' });
  const samples: Sample[] = [];
  let skipped = 0;
  for (const row of rows) {
    const r = row as { rr?: unknown; label?: unknown };
    const rr = Array.isArray(r.rr) ? toSequence(r.rr) : null;
    if (rr && isClass(r.label)) samples.push({ id: samples.length, rr, label: r.label });
    else skipped++;
  }
  return { samples, skipped };
}

/** Accepts the app's own CSV export, or any CSV with rr1..rr4 + label columns. */
function fromCsv(text: string): ImportResult {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim() !== '');
  const header = (lines.shift() ?? '').split(/[,;]/).map((h) => h.trim().toLowerCase());
  const rrCols = [1, 2, 3, 4].map((i) => header.findIndex((h) => h === `rr${i}` || h === `rr${i}_ms`));
  const labelCol = header.indexOf('label');
  if (rrCols.some((c) => c < 0) || labelCol < 0) throw new ImportError({ code: 'csvColumns' });
  const samples: Sample[] = [];
  let skipped = 0;
  for (const line of lines) {
    const cells = line.split(/[,;]/).map((c) => c.trim());
    const rr = toSequence(rrCols.map((c) => cells[c]));
    const label = cells[labelCol]?.toLowerCase();
    if (rr && isClass(label)) samples.push({ id: samples.length, rr, label });
    else skipped++;
  }
  return { samples, skipped };
}

export async function importDatasetFile(file: File): Promise<ImportResult> {
  if (file.size > MAX_IMPORT_BYTES) throw new ImportError({ code: 'tooLarge', maxMb: MAX_IMPORT_BYTES / 1024 / 1024 });
  const text = await file.text();
  const ext = file.name.toLowerCase().split('.').pop();
  const result = ext === 'json' ? fromJson(text) : ext === 'csv' ? fromCsv(text) : null;
  if (!result) throw new ImportError({ code: 'unsupportedType' });
  if (result.samples.length === 0) throw new ImportError({ code: 'noValidRows' });
  return result;
}
