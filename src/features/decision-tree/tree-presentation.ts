import type { TreeNode } from '../../core/id3/types.ts';
import type { Dataset } from '../../data/schema/types.ts';

/** Display names only. Keep the actual IDs used by choices, edges and prediction unchanged. */
export function treePresentation(tree: TreeNode, dataset: Dataset) {
  const labels: Record<string, string> = {};
  const paths: Record<string, string> = {};
  let index = 0;
  function visit(node: TreeNode, path: string) {
    labels[node.metadata.nodeId] = index === 0 ? 'Gốc' : `Nút ${index}`;
    index++;
    paths[node.metadata.nodeId] = path;
    if (node.kind === 'decision') {
      const feature = dataset.features.find(f => f.key === node.attribute)?.label ?? node.attribute;
      for (const [value, child] of Object.entries(node.children)) visit(child, `${path} → ${feature} = ${value}`);
    }
  }
  visit(tree, 'Gốc');
  return { labels, paths };
}
