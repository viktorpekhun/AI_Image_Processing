/** Language-neutral validation error; the UI turns it into text in the current language. */
export type FieldError =
  | { code: 'required' }
  | { code: 'integer' }
  | { code: 'number' }
  | { code: 'range'; min: number; max: number }
  | { code: 'layersEmpty' }
  | { code: 'layersTooMany'; max: number }
  | { code: 'layerNotInteger'; value: string }
  | { code: 'layerRange'; max: number };

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: FieldError };

interface Bounds {
  min: number;
  max: number;
}

const fail = (error: FieldError): { ok: false; error: FieldError } => ({ ok: false, error });

export function parseInteger(raw: string, { min, max }: Bounds): Parsed<number> {
  const text = raw.trim();
  if (text === '') return fail({ code: 'required' });
  if (!/^-?\d+$/.test(text)) return fail({ code: 'integer' });
  const value = Number(text);
  if (value < min || value > max) return fail({ code: 'range', min, max });
  return { ok: true, value };
}

/** Accepts both "0.3" and "0,3" (Ukrainian decimal comma). */
export function parseDecimal(raw: string, { min, max }: Bounds): Parsed<number> {
  const text = raw.trim().replace(',', '.');
  if (text === '') return fail({ code: 'required' });
  const value = Number(text);
  if (!Number.isFinite(value)) return fail({ code: 'number' });
  if (value < min || value > max) return fail({ code: 'range', min, max });
  return { ok: true, value };
}

/** "8, 6" -> [8, 6] */
export function parseLayers(raw: string, { maxLayers, maxNeurons }: { maxLayers: number; maxNeurons: number }): Parsed<number[]> {
  const parts = raw
    .split(/[\s,;]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return fail({ code: 'layersEmpty' });
  if (parts.length > maxLayers) return fail({ code: 'layersTooMany', max: maxLayers });
  const sizes: number[] = [];
  for (const p of parts) {
    if (!/^\d+$/.test(p)) return fail({ code: 'layerNotInteger', value: p });
    const n = Number(p);
    if (n < 1 || n > maxNeurons) return fail({ code: 'layerRange', max: maxNeurons });
    sizes.push(n);
  }
  return { ok: true, value: sizes };
}

export function errorOf<T>(p: Parsed<T>): FieldError | undefined {
  return p.ok ? undefined : p.error;
}
