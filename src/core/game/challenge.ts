import type { Dataset, Sample, Feature } from '../../data/schema/types.ts';
import type { TreeNode, NodeMetadata } from '../id3/types.ts';
import { classDistribution, entropy, majority } from '../id3/entropy.ts';
import { informationGain } from '../id3/informationGain.ts';
import { train } from '../id3/train.ts';
import { predict } from '../id3/predict.ts';
import { treeStatistics } from '../id3/statistics.ts';
export function buildChallenge(dataset: Dataset, choices: Readonly<Record<string, string>>) {
  const baseline = train(dataset);
  const frontier: { id: string; samples: Sample[]; features: Feature[] }[] = [];
  function build(
    samples: Sample[],
    features: Feature[],
    id: string,
    parent: NodeMetadata | null,
  ): TreeNode {
    const distribution = classDistribution(samples);
    const metadata: NodeMetadata = {
      nodeId: id,
      parentNodeId: parent?.nodeId ?? null,
      depth: parent ? parent.depth + 1 : 0,
      samples,
      sampleIds: samples.map((s) => s.id),
      distribution,
      entropy: entropy(distribution),
      remainingAttributes: features.map((f) => f.key),
      evaluations: [],
      majorityLabel: majority(distribution) ?? parent?.majorityLabel ?? null,
      candidateLabels: samples.length
        ? Object.keys(distribution).sort()
        : (parent?.candidateLabels ?? []),
    };
    const reason = !samples.length
      ? 'empty'
      : Object.keys(distribution).length === 1
        ? 'pure'
        : !features.length
          ? 'no-features'
          : null;
    if (reason)
      return {
        kind: 'leaf',
        label: metadata.majorityLabel,
        reason,
        ambiguous: metadata.candidateLabels.length > 1,
        metadata,
      };
    metadata.evaluations = features.map((f) => informationGain(samples, f));
    const feature = features.find((f) => f.key === choices[id]);
    if (!feature) {
      if (choices[id]) throw new Error('Thuộc tính không còn khả dụng tại nút.');
      frontier.push({ id, samples, features });
      return {
        kind: 'leaf',
        label: metadata.majorityLabel,
        reason: 'no-features',
        ambiguous: true,
        metadata,
      };
    }
    const evaluation = metadata.evaluations.find((e) => e.attribute === feature.key)!;
    const children = Object.fromEntries(
      evaluation.partitions.map((p) => [
        p.value,
        build(
          p.samples,
          features.filter((f) => f.key !== feature.key),
          `${id}/${encodeURIComponent(p.value)}`,
          metadata,
        ),
      ]),
    );
    return { kind: 'decision', attribute: feature.key, children, metadata };
  }
  const tree = build(dataset.samples, dataset.features, 'root', null);
  function metrics(candidate: TreeNode) {
    return {
      ...treeStatistics(candidate),
      correct: dataset.samples.filter((s) => predict(candidate, s.attributes).label === s.label)
        .length,
      total: dataset.samples.length,
    };
  }
  return {
    tree,
    baseline: baseline.tree,
    frontier,
    comparison: frontier.length ? null : { manual: metrics(tree), id3: metrics(baseline.tree) },
  };
}
