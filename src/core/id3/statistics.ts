import type { TreeNode, TreeStatistics } from './types.ts';

export function* traverseTree(node: TreeNode): Generator<TreeNode> {
  yield node;
  if (node.kind === 'decision') for (const child of Object.values(node.children)) yield* traverseTree(child);
}
export function treeStatistics(root: TreeNode): TreeStatistics {
  const nodes = [...traverseTree(root)];
  const leaves = nodes.filter(n => n.kind === 'leaf');
  const samples = root.metadata.samples.length;
  return { nodes: nodes.length, leaves: leaves.length, maxDepth: Math.max(...nodes.map(n => n.metadata.depth)), samples,
    averageQuestions: samples ? leaves.reduce((sum, n) => sum + n.metadata.depth * n.metadata.samples.length, 0) / samples : 0,
    ambiguousLeaves: leaves.filter(n => n.kind === 'leaf' && n.ambiguous).length };
}
