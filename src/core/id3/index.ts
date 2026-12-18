export { classDistribution, entropy, majority } from './entropy.ts';
export { partitionDataset, informationGain, selectBestAttribute, TIE_EPSILON } from './informationGain.ts';
export { train } from './train.ts';
export { predict } from './predict.ts';
export { traverseTree, treeStatistics } from './statistics.ts';
export type { TreeNode, DecisionNode, LeafNode, NodeContext, NodeMetadata, TreeStatistics, StopReason } from './types.ts';
export type { TraceEvent, TraceType } from './trace.ts';
export type { AttributeEvaluation, Partition } from './informationGain.ts';
