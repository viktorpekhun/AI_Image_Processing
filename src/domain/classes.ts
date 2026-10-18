export type RhythmClass = 'normal' | 'tachycardia' | 'bradycardia';

/** Fixed order — defines the one-hot output layout of the network. */
export const RHYTHM_CLASSES: readonly RhythmClass[] = ['normal', 'tachycardia', 'bradycardia'];

/** One sample: 4 consecutive RR (inter-beat) intervals in milliseconds. */
export type RRSequence = readonly [number, number, number, number];

export interface Sample {
  readonly id: number;
  readonly rr: RRSequence;
  readonly label: RhythmClass;
}

export interface ClassSpec {
  readonly label: RhythmClass;
  readonly displayName: string;
  /** Range of the per-sample mean RR interval, ms. */
  readonly meanRR: readonly [number, number];
  /** Range of the beat-to-beat standard deviation, ms. */
  readonly sdRR: readonly [number, number];
  readonly bpm: readonly [number, number];
  /** Plain hex so colors survive SVG -> PNG export (no CSS classes). */
  readonly color: string;
}

/**
 * Bands are widened ±2 bpm past the clinical 60/100 bpm cutoffs, so adjacent
 * classes overlap (brady/normal share 968–1034 ms, normal/tachy share 588–612 ms).
 * SD shrinks as heart rate rises, which mirrors real heart-rate variability.
 */
export const CLASS_SPECS: Readonly<Record<RhythmClass, ClassSpec>> = {
  normal: {
    label: 'normal',
    displayName: 'Normal',
    meanRR: [588, 1034],
    sdRR: [20, 50],
    bpm: [58, 102],
    color: '#16a34a',
  },
  tachycardia: {
    label: 'tachycardia',
    displayName: 'Tachycardia',
    meanRR: [333, 612],
    sdRR: [8, 25],
    bpm: [98, 180],
    color: '#dc2626',
  },
  bradycardia: {
    label: 'bradycardia',
    displayName: 'Bradycardia',
    meanRR: [968, 1500],
    sdRR: [25, 60],
    bpm: [40, 62],
    color: '#2563eb',
  },
};

/** Global RR domain: used for clamping at generation and for normalization. */
export const RR_DOMAIN = { min: 300, max: 1500 } as const;

export function rrToBpm(rrMs: number): number {
  return 60000 / rrMs;
}
