import { createTrace } from './trace.ts';
import type { TreeNode } from './types.ts';

export function predict(tree: TreeNode, answers: Readonly<Record<string, string>>) {
  const trace = createTrace();
  const path: string[] = [];
  let node = tree;
  let questions = 0;
  let fallback = false;
  let reason = '';
  while (true) {
    path.push(node.metadata.nodeId);
    if (node.kind === 'leaf') { reason = node.reason; fallback = node.reason !== 'pure'; break; }
    questions++;
    const answer = Object.hasOwn(answers, node.attribute) ? answers[node.attribute] ?? null : null;
    const child = answer !== null && Object.hasOwn(node.children, answer) ? node.children[answer] : undefined;
    fallback = !child;
    trace.emit('PREDICTION_STEP', node.metadata, { attribute: node.attribute, answer, nextNodeId: child?.metadata.nodeId ?? null,
      candidates: child?.metadata.candidateLabels ?? node.metadata.candidateLabels, fallback });
    if (!child) { reason = answer === null ? 'missing-answer' : 'unseen-value'; break; }
    node = child;
  }
  const label = node.kind === 'leaf' ? node.label : node.metadata.majorityLabel;
  const candidates = node.metadata.candidateLabels;
  const ambiguous = candidates.length > 1;
  const result = { label, path, candidates, fallback, ambiguous, questions, reason };
  trace.emit('PREDICTION_COMPLETED', node.metadata, result);
  return { ...result, trace: trace.events };
}
