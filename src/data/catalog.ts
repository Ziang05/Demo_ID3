import type { Dataset } from './schema/types.ts';
import { gameDatasets } from './game/index.ts';
import { assertDataset } from './validation/validate.ts';
import tennis from './benchmarks/play-tennis.json';
import pure from './benchmarks/pure.json';
import balanced from './benchmarks/balanced.json';
import perfect from './benchmarks/perfect.json';
import tie from './benchmarks/tie.json';
import multi from './benchmarks/multi-value.json';
import xor from './benchmarks/xor.json';
import empty from './benchmarks/empty.json';
import emptyBranch from './benchmarks/empty-branch.json';

export type DatasetGroup = 'game' | 'benchmark';
export interface CatalogEntry {
  key: string;
  group: DatasetGroup;
  dataset: Dataset;
}
export const GROUP_NAMES: Record<DatasetGroup, string> = {
  game: 'Gameplay',
  benchmark: 'Benchmark',
};
const benchmarks: Dataset[] = [
  tennis,
  pure,
  balanced,
  perfect,
  tie,
  multi,
  xor,
  empty,
  emptyBranch,
].map((d) => {
  assertDataset(d);
  return d;
});
export const datasetCatalog: CatalogEntry[] = [
  ...gameDatasets.map((dataset) => ({
    key: `game/${dataset.domain.id}`,
    group: 'game' as const,
    dataset,
  })),
  ...benchmarks.map((dataset) => ({
    key: `benchmark/${dataset.domain.id}`,
    group: 'benchmark' as const,
    dataset,
  })),
];
export function catalogEntry(key: string): CatalogEntry {
  const entry = datasetCatalog.find((d) => d.key === key);
  if (!entry) throw new Error('Không tìm thấy dataset.');
  return entry;
}
