import type { RhythmClass, Sample } from '../../src/domain/classes';
import { generateDataset } from '../../src/domain/generator';

export const perClass = (normal: number, tachycardia = normal, bradycardia = normal): Record<RhythmClass, number> => ({ normal, tachycardia, bradycardia });

export const dataset = (n: number, seed = 42): Sample[] => [...generateDataset({ perClass: perClass(n), seed })];
