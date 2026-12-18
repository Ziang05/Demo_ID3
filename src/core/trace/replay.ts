import type { NodeContext, StopReason, TreeStatistics } from '../id3/types.ts';
import type { AttributeEvaluation } from '../id3/informationGain.ts';
import type { TraceEvent, TraceType } from '../id3/trace.ts';

export interface ReplayNode {
  context: NodeContext;
  kind: 'pending' | 'decision' | 'leaf';
  attribute: string | null;
  label: string | null;
  reason: StopReason | null;
  explanation: string;
  candidates: string[];
  ambiguous: boolean;
  terms: Extract<TraceEvent, { type: 'ENTROPY_CALCULATED' }>['payload']['terms'] | null;
  evaluations: AttributeEvaluation[];
}
export interface ReplayEdge {
  id: string;
  source: string;
  target: string;
  value: string;
}
export interface ReplayState {
  nodes: Record<string, ReplayNode>;
  edges: ReplayEdge[];
  callStack: string[];
  current: TraceEvent | null;
  stats: TreeStatistics | null;
  path: string[];
}

/** Projection only: consumes a trace prefix, never trains or reads the final tree. */
export function replayTrace(trace: readonly TraceEvent[], index: number): ReplayState {
  const state: ReplayState = {
    nodes: Object.create(null) as Record<string, ReplayNode>,
    edges: [],
    callStack: [],
    current: null,
    stats: null,
    path: [],
  };
  for (const event of trace.slice(0, Math.max(0, Math.min(trace.length, Math.floor(index) + 1)))) {
    state.current = event;
    if (event.type === 'NODE_ENTERED') {
      const context: NodeContext = {
        nodeId: event.nodeId,
        parentNodeId: event.parentNodeId,
        depth: event.depth,
        sampleIds: event.sampleIds,
        samples: event.samples,
        distribution: event.distribution,
        remainingAttributes: event.remainingAttributes,
        entropy: event.entropy,
      };
      state.nodes[event.nodeId] = {
        context,
        kind: 'pending',
        attribute: null,
        label: null,
        reason: null,
        explanation: '',
        candidates: [],
        ambiguous: false,
        terms: null,
        evaluations: [],
      };
      state.callStack = event.payload.callStack;
    }
    const node = state.nodes[event.nodeId];
    switch (event.type) {
      case 'ENTROPY_CALCULATED':
        if (node) node.terms = event.payload.terms;
        break;
      case 'ATTRIBUTE_EVALUATED':
        if (node) node.evaluations.push(event.payload.evaluation);
        break;
      case 'BEST_ATTRIBUTE_SELECTED':
        if (node) {
          node.attribute = event.payload.attribute;
          node.explanation = event.payload.explanation;
        }
        break;
      case 'NODE_CREATED':
        if (node) {
          node.kind = 'decision';
          node.attribute = event.payload.attribute;
        }
        break;
      case 'LEAF_CREATED':
        if (node) {
          node.kind = 'leaf';
          node.label = event.payload.label;
          node.reason = event.payload.reason;
          node.explanation = event.payload.explanation;
          node.candidates = event.payload.candidates;
          node.ambiguous = event.payload.ambiguous;
        }
        break;
      case 'RECURSION_ENTERED':
        state.edges.push({
          id: `${event.nodeId}/${event.payload.childNodeId}`,
          source: event.nodeId,
          target: event.payload.childNodeId,
          value: event.payload.branch,
        });
        state.callStack = event.payload.callStack;
        break;
      case 'RECURSION_EXITED':
        state.callStack = event.payload.callStack;
        break;
      case 'TRAINING_COMPLETED':
        state.stats = event.payload.stats;
        state.callStack = [];
        break;
      case 'PREDICTION_STEP':
        if (!state.path.length) state.path.push(event.nodeId);
        if (event.payload.nextNodeId) state.path.push(event.payload.nextNodeId);
        break;
      case 'PREDICTION_COMPLETED':
        state.path = event.payload.path;
        break;
    }
  }
  return {
    ...state,
    edges: state.edges.filter((e) => state.nodes[e.source] && state.nodes[e.target]),
  };
}

export const PSEUDOCODE = [
  'ID3(S, A): vào nút, ghi nhận dataset và stack',
  '  Tính phân bố nhãn và H(S) = −Σ p log₂ p',
  '  Nếu rỗng / thuần / hết thuộc tính: tạo Leaf',
  '  Với mỗi thuộc tính: phân hoạch S theo giá trị',
  '    Gain = H(S) − Σ weight × H(partition)',
  '  Chọn Gain lớn nhất; hòa theo thứ tự schema',
  '  Tạo Decision Node và các nhánh',
  '  Với mỗi nhánh: gọi đệ quy ID3(Sᵥ, A − best)',
  '  Trở về nút cha sau mỗi lời gọi',
  'Trả cây và thống kê; kết thúc training',
] as const;
export const PSEUDOCODE_LINE: Record<TraceType, number> = {
  NODE_ENTERED: 0,
  ENTROPY_CALCULATED: 1,
  STOP_CONDITION_CHECKED: 2,
  LEAF_CREATED: 2,
  ATTRIBUTE_EVALUATED: 3,
  INFORMATION_GAIN_CALCULATED: 4,
  BEST_ATTRIBUTE_SELECTED: 5,
  NODE_CREATED: 6,
  DATASET_SPLIT: 6,
  RECURSION_ENTERED: 7,
  RECURSION_EXITED: 8,
  TRAINING_COMPLETED: 9,
  PREDICTION_STEP: 9,
  PREDICTION_COMPLETED: 9,
};
