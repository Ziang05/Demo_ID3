import type { AttributeEvaluation, Partition } from './informationGain.ts';
import type { NodeContext, StopReason, TreeStatistics } from './types.ts';

type Payloads = {
  STOP_CONDITION_CHECKED: { reason: StopReason | null };
  NODE_ENTERED: { callStack: string[] };
  ENTROPY_CALCULATED: { terms: { label: string; count: number; probability: number; contribution: number }[] };
  ATTRIBUTE_EVALUATED: { evaluation: AttributeEvaluation };
  INFORMATION_GAIN_CALCULATED: { attribute: string; parentEntropy: number; weightedEntropy: number; gain: number };
  BEST_ATTRIBUTE_SELECTED: { attribute: string; ranking: { attribute: string; gain: number }[]; explanation: string };
  NODE_CREATED: { attribute: string };
  DATASET_SPLIT: { attribute: string; partitions: Partition[] };
  RECURSION_ENTERED: { childNodeId: string; branch: string; callStack: string[] };
  RECURSION_EXITED: { childNodeId: string; branch: string; callStack: string[] };
  LEAF_CREATED: { label: string | null; candidates: string[]; ambiguous: boolean; reason: StopReason; explanation: string };
  TRAINING_COMPLETED: { stats: TreeStatistics; rootNodeId: string };
  PREDICTION_STEP: { attribute: string; answer: string | null; nextNodeId: string | null; candidates: string[]; fallback: boolean };
  PREDICTION_COMPLETED: { label: string | null; path: string[]; candidates: string[]; fallback: boolean; ambiguous: boolean; questions: number; reason: string };
};
export type TraceType = keyof Payloads;
export type TraceEvent = { [K in TraceType]: NodeContext & { type: K; stepId: number; payload: Payloads[K] } }[TraceType];
export interface TraceEmitter { events: TraceEvent[]; emit: <K extends TraceType>(type: K, context: NodeContext, payload: Payloads[K]) => void }
/** Snapshots isolate replay data from later mutations of the tree or caller input. */
export function createTrace(): TraceEmitter {
  const events: TraceEvent[] = [];
  return { events, emit(type, context, payload) {
    // Callers may pass NodeMetadata. Snapshot only the declared context, not its
    // full evaluations/partitions again on every selection, recursion or answer.
    const { nodeId, parentNodeId, depth, sampleIds, samples, distribution, remainingAttributes, entropy } = context;
    events.push(structuredClone({ nodeId, parentNodeId, depth, sampleIds, samples, distribution, remainingAttributes, entropy, type, stepId: events.length, payload }) as TraceEvent);
  } };
}
