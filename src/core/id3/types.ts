import type { Sample } from '../../data/schema/types.ts';
import type { Distribution } from './entropy.ts';
import type { AttributeEvaluation } from './informationGain.ts';

export type StopReason = 'pure' | 'empty' | 'no-features';
export interface NodeContext {
  nodeId: string; parentNodeId: string | null; depth: number;
  sampleIds: string[]; samples: Sample[]; distribution: Distribution;
  remainingAttributes: string[]; entropy: number;
}
export interface NodeMetadata extends NodeContext { evaluations: AttributeEvaluation[]; majorityLabel: string | null; candidateLabels: string[] }
export interface DecisionNode { kind: 'decision'; attribute: string; children: Record<string, TreeNode>; metadata: NodeMetadata }
export interface LeafNode { kind: 'leaf'; label: string | null; reason: StopReason; ambiguous: boolean; metadata: NodeMetadata }
export type TreeNode = DecisionNode | LeafNode;
export interface TreeStatistics { nodes: number; leaves: number; maxDepth: number; averageQuestions: number; samples: number; ambiguousLeaves: number }
