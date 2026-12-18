import type { Sample } from '../../data/schema/types.ts';

export type Distribution = Record<string, number>;
export function classDistribution(samples: readonly Sample[]): Distribution {
  const result: Distribution = Object.create(null) as Distribution;
  for (const s of samples) result[s.label] = (result[s.label] ?? 0) + 1;
  return result;
}
export function entropy(distribution: Distribution): number {
  const counts = Object.values(distribution);
  if (counts.some(c => !Number.isFinite(c) || c < 0)) throw new Error('Counts must be finite and nonnegative');
  const total = counts.reduce((sum, n) => sum + n, 0);
  return total === 0 ? 0 : Math.max(0, -counts.reduce((sum, n) => n === 0 ? sum : sum + (n / total) * Math.log2(n / total), 0));
}
export function majority(distribution: Distribution): string | null {
  return Object.keys(distribution).sort().reduce<string | null>((best, label) => best === null || (distribution[label] ?? 0) > (distribution[best] ?? 0) ? label : best, null);
}
