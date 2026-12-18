import type { Feature, Sample } from '../../data/schema/types.ts';
import { classDistribution, entropy, type Distribution } from './entropy.ts';

export interface Partition { value: string; samples: Sample[]; sampleIds: string[]; distribution: Distribution; entropy: number; weight: number; weightedEntropy: number }
export interface AttributeEvaluation { attribute: string; partitions: Partition[]; weightedEntropy: number; gain: number }
export function partitionDataset(samples: readonly Sample[], feature: Feature): Partition[] {
  const buckets = new Map(feature.values.map(v => [v, [] as Sample[]]));
  for (const s of samples) {
    const value = s.attributes[feature.key];
    const bucket = value === undefined ? undefined : buckets.get(value);
    if (!bucket) throw new Error(`Invalid ${feature.key} in sample ${s.id}`);
    bucket.push(s);
  }
  return feature.values.map(value => {
    const subset = buckets.get(value) ?? [];
    const distribution = classDistribution(subset);
    const h = entropy(distribution);
    const weight = samples.length ? subset.length / samples.length : 0;
    return { value, samples: subset, sampleIds: subset.map(s => s.id), distribution, entropy: h, weight, weightedEntropy: weight * h };
  });
}
export function informationGain(samples: readonly Sample[], feature: Feature): AttributeEvaluation {
  const partitions = partitionDataset(samples, feature);
  const weightedEntropy = partitions.reduce((sum, p) => sum + p.weightedEntropy, 0);
  const gain = entropy(classDistribution(samples)) - weightedEntropy;
  return { attribute: feature.key, partitions, weightedEntropy, gain: Math.abs(gain) < 1e-12 ? 0 : gain };
}
export const TIE_EPSILON = 1e-12;
/** Input order is schema order; ties within epsilon preserve the first feature. */
export function selectBestAttribute(evaluations: readonly AttributeEvaluation[]): AttributeEvaluation | undefined {
  return evaluations.reduce<AttributeEvaluation | undefined>((best, item) => !best || item.gain > best.gain + TIE_EPSILON ? item : best, undefined);
}
