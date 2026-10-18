export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

interface Bounds {
  min: number;
  max: number;
}

export function parseInteger(raw: string, { min, max }: Bounds): Parsed<number> {
  const text = raw.trim();
  if (text === '') return { ok: false, error: 'Required' };
  if (!/^-?\d+$/.test(text)) return { ok: false, error: 'Must be a whole number' };
  const value = Number(text);
  if (value < min || value > max) return { ok: false, error: `Must be between ${min} and ${max}` };
  return { ok: true, value };
}

export function parseDecimal(raw: string, { min, max }: Bounds): Parsed<number> {
  const text = raw.trim().replace(',', '.');
  if (text === '') return { ok: false, error: 'Required' };
  const value = Number(text);
  if (!Number.isFinite(value)) return { ok: false, error: 'Must be a number' };
  if (value < min || value > max) return { ok: false, error: `Must be between ${min} and ${max}` };
  return { ok: true, value };
}

/** "8, 6" -> [8, 6] */
export function parseLayers(raw: string, { maxLayers, maxNeurons }: { maxLayers: number; maxNeurons: number }): Parsed<number[]> {
  const parts = raw
    .split(/[\s,;]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return { ok: false, error: 'Enter at least one layer size, e.g. 8, 6' };
  if (parts.length > maxLayers) return { ok: false, error: `At most ${maxLayers} hidden layers` };
  const sizes: number[] = [];
  for (const p of parts) {
    if (!/^\d+$/.test(p)) return { ok: false, error: `"${p}" is not a whole number` };
    const n = Number(p);
    if (n < 1 || n > maxNeurons) return { ok: false, error: `Each layer needs 1–${maxNeurons} neurons` };
    sizes.push(n);
  }
  return { ok: true, value: sizes };
}

export function errorOf<T>(p: Parsed<T>): string | undefined {
  return p.ok ? undefined : p.error;
}
