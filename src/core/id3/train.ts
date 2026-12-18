import type { Dataset, Feature, Sample } from '../../data/schema/types.ts';
import { validateDataset } from '../../data/validation/validate.ts';
import { classDistribution, entropy, majority } from './entropy.ts';
import { informationGain, selectBestAttribute } from './informationGain.ts';
import { createTrace } from './trace.ts';
import { treeStatistics } from './statistics.ts';
import type { NodeMetadata, TreeNode, StopReason } from './types.ts';

export function train(dataset: Dataset) {
  const validation = validateDataset(dataset);
  if (!validation.valid) throw new Error(validation.issues.filter(i => i.severity === 'error').map(i => `${i.code}: ${i.message}`).join('\n'));
  const input = structuredClone(dataset);
  const trace = createTrace();
  let nextId = 0;
  const allocate = () => `node-${nextId++}`;
  const build = (samples: Sample[], features: Feature[], nodeId: string, parent: NodeMetadata | null, stack: string[]): TreeNode => {
    const distribution = classDistribution(samples);
    const candidateLabels = Object.keys(distribution).sort();
    const metadata: NodeMetadata = { nodeId, parentNodeId: parent?.nodeId ?? null, depth: stack.length - 1,
      samples, sampleIds: samples.map(s => s.id), remainingAttributes: features.map(f => f.key), distribution,
      entropy: entropy(distribution), evaluations: [], majorityLabel: majority(distribution) ?? parent?.majorityLabel ?? null,
      candidateLabels: samples.length ? candidateLabels : parent?.candidateLabels ?? [] };
    trace.emit('NODE_ENTERED', metadata, { callStack: stack });
    trace.emit('ENTROPY_CALCULATED', metadata, { terms: Object.entries(distribution).map(([label, count]) => {
      const probability = count / samples.length;
      return { label, count, probability, contribution: -probability * Math.log2(probability) };
    }) });
    const reason: StopReason | undefined = !samples.length ? 'empty' : candidateLabels.length === 1 ? 'pure' : !features.length ? 'no-features' : undefined;
    trace.emit('STOP_CONDITION_CHECKED', metadata, { reason: reason ?? null });
    if (reason) {
      const ambiguous = metadata.candidateLabels.length > 1;
      trace.emit('LEAF_CREATED', metadata, { label: metadata.majorityLabel, candidates: metadata.candidateLabels, ambiguous, reason,
        explanation: reason === 'pure' ? 'Tất cả mẫu cùng nhãn.' : reason === 'empty' ? 'Tập rỗng: dùng majority cha hoặc null tại gốc.' : 'Hết thuộc tính: dùng majority, giữ danh sách ứng viên chưa phân biệt.' });
      return { kind: 'leaf', label: metadata.majorityLabel, reason, ambiguous, metadata };
    }
    metadata.evaluations = features.map(feature => {
      const evaluation = informationGain(samples, feature);
      trace.emit('ATTRIBUTE_EVALUATED', metadata, { evaluation });
      trace.emit('INFORMATION_GAIN_CALCULATED', metadata, { attribute: feature.key, parentEntropy: metadata.entropy, weightedEntropy: evaluation.weightedEntropy, gain: evaluation.gain });
      return evaluation;
    });
    const best = selectBestAttribute(metadata.evaluations);
    if (!best) throw new Error('Invariant: nonterminal node must have a feature');
    trace.emit('BEST_ATTRIBUTE_SELECTED', metadata, { attribute: best.attribute,
      ranking: metadata.evaluations.map(e => ({ attribute: e.attribute, gain: e.gain })).sort((a, b) => b.gain - a.gain),
      explanation: 'Gain lớn nhất; hòa trong 1e-12 chọn feature trước trong schema. Không dừng khi Gain = 0.' });
    const children: Record<string, TreeNode> = Object.create(null) as Record<string, TreeNode>;
    trace.emit('NODE_CREATED', metadata, { attribute: best.attribute });
    trace.emit('DATASET_SPLIT', metadata, { attribute: best.attribute, partitions: best.partitions });
    for (const partition of best.partitions) {
      const childNodeId = allocate();
      trace.emit('RECURSION_ENTERED', metadata, { childNodeId, branch: partition.value, callStack: [...stack, childNodeId] });
      children[partition.value] = build(partition.samples, features.filter(f => f.key !== best.attribute), childNodeId, metadata, [...stack, childNodeId]);
      trace.emit('RECURSION_EXITED', metadata, { childNodeId, branch: partition.value, callStack: stack });
    }
    return { kind: 'decision', attribute: best.attribute, children, metadata };
  };
  const tree = build(input.samples, input.features, allocate(), null, ['node-0']);
  const stats = treeStatistics(tree);
  trace.emit('TRAINING_COMPLETED', tree.metadata, { stats, rootNodeId: tree.metadata.nodeId });
  return { tree, trace: trace.events, stats, validation };
}
