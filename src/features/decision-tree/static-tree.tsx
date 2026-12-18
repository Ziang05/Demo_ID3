import { useMemo } from 'react';
import type { Dataset } from '../../data/schema/types.ts';
import type { TreeNode } from '../../core/id3/types.ts';
import type { ReplayState, ReplayNode } from '../../core/trace/replay.ts';
import { traverseTree } from '../../core/id3/statistics.ts';
import { TreeGraph } from './tree-graph.tsx';
import { NodeInspector } from './node-inspector.tsx';
import { useState } from 'react';
import { treePresentation } from './tree-presentation.ts';
export function StaticTree({ tree, dataset, pendingNodeIds, activeNodeId, onActivate, showInspector = true }: {
  tree: TreeNode; dataset: Dataset; pendingNodeIds?: readonly string[];
  activeNodeId?: string | null; onActivate?: (id: string) => void; showInspector?: boolean;
}) {
  const [selected, select] = useState<string | null>(null);
  const presentation = useMemo(() => treePresentation(tree, dataset), [tree, dataset]);
  const view = useMemo(() => {
    const nodes: Record<string, ReplayNode> = {};
    const edges: ReplayState['edges'] = [];
    const pending = new Set(pendingNodeIds);
    for (const node of traverseTree(tree)) {
      const waiting = pending.has(node.metadata.nodeId);
      nodes[node.metadata.nodeId] = {
        context: node.metadata,
        kind: waiting ? 'pending' : node.kind,
        attribute: node.kind === 'decision' ? node.attribute : null,
        label: !waiting && node.kind === 'leaf' ? node.label : null,
        reason: !waiting && node.kind === 'leaf' ? node.reason : null,
        explanation: waiting ? 'Chờ chọn thuộc tính tại node này.' : 'Cây được xây từ lựa chọn thuộc tính thực tế.',
        candidates: node.metadata.candidateLabels,
        ambiguous: !waiting && node.kind === 'leaf' && node.ambiguous,
        terms: null,
        evaluations: node.metadata.evaluations,
      };
      if (node.kind === 'decision')
        for (const [value, child] of Object.entries(node.children))
          edges.push({
            id: `${node.metadata.nodeId}/${child.metadata.nodeId}`,
            source: node.metadata.nodeId,
            target: child.metadata.nodeId,
            value,
          });
    }
    return {
      nodes,
      edges,
      callStack: [],
      current: null,
      stats: null,
      path: [],
    } satisfies ReplayState;
  }, [tree, pendingNodeIds]);
  const activePath: string[] = [];
  let active = activeNodeId ? view.nodes[activeNodeId] : undefined;
  while (active) {
    activePath.unshift(active.context.nodeId);
    active = active.context.parentNodeId ? view.nodes[active.context.parentNodeId] : undefined;
  }
  return (
    <>
      <TreeGraph replay={view} dataset={dataset} activePath={activePath} onInspect={id => { select(id); onActivate?.(id); }} nodeLabels={presentation.labels} pendingTitle="Chờ chọn thuộc tính" />
      {showInspector && <NodeInspector
        node={selected ? (view.nodes[selected] ?? null) : null}
        edges={view.edges}
        dataset={dataset}
        nodeLabels={presentation.labels}
        nodePaths={presentation.paths}
      />}
    </>
  );
}
