import { useEffect, useMemo, useState } from 'react';
import {
  Background,
  Controls,
  Handle,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import dagre from '@dagrejs/dagre';
import '@xyflow/react/dist/style.css';
import type { ReplayState } from '../../core/trace/replay.ts';
import type { Dataset } from '../../data/schema/types.ts';
import { Button } from '../../components/ui/button.tsx';

type VisualNode = Node<
  { title: string; subtitle: string; kind: string; active: boolean; inspect: () => void },
  'id3'
>;
function Id3Node({ data }: NodeProps<VisualNode>) {
  return (
    <>
      <Handle type="target" position={Position.Top} />
      <button
        type="button"
        className={`id3-node nodrag nopan ${data.kind} ${data.active ? 'highlighted' : ''}`}
        onClick={data.inspect}
        aria-label={`Kiểm tra nút ${data.title}`}
        title={data.title}
      >
        <small>
          {data.kind === 'leaf' ? 'LEAF' : data.kind === 'decision' ? 'DECISION' : 'ĐANG XỬ LÝ'}
        </small>
        <strong>{data.title}</strong>
        <span>{data.subtitle}</span>
      </button>
      <Handle type="source" position={Position.Bottom} />
    </>
  );
}
const nodeTypes = { id3: Id3Node };

function Canvas({
  replay,
  dataset,
  activePath,
  onInspect,
  viewMode,
  nodeLabels,
  pendingTitle = 'Vào nút',
}: {
  replay: ReplayState;
  dataset: Dataset;
  activePath: readonly string[];
  onInspect: (id: string) => void;
  viewMode?: 'standard' | 'focus' | 'expanded';
  nodeLabels?: Readonly<Record<string, string>>;
  pendingTitle?: string;
}) {
  const [showEmpty, setShowEmpty] = useState(false);
  const { fitView } = useReactFlow();
  const graph = useMemo(() => {
    const visible = Object.values(replay.nodes).filter(
      (n) => showEmpty || n.context.samples.length > 0 || n.context.parentNodeId === null,
    );
    const ids = new Set(visible.map((n) => n.context.nodeId));
    const edges = replay.edges.filter((e) => ids.has(e.source) && ids.has(e.target));
    const layout = new dagre.graphlib.Graph().setDefaultEdgeLabel(() => ({}));
    layout.setGraph({ rankdir: 'TB', nodesep: 30, ranksep: 80 });
    visible.forEach((n) => layout.setNode(n.context.nodeId, { width: 200, height: 100 }));
    edges.forEach((e) => layout.setEdge(e.source, e.target));
    dagre.layout(layout);
    const nodes: VisualNode[] = visible.map((n) => {
      const position = layout.node(n.context.nodeId);
      const feature = dataset.features.find((f) => f.key === n.attribute);
      return {
        id: n.context.nodeId,
        ariaLabel: nodeLabels?.[n.context.nodeId] ?? n.context.nodeId,
        type: 'id3',
        position: { x: position.x - 100, y: position.y - 50 },
        data: {
          title:
            n.kind === 'leaf' ? (n.label ?? '∅ · Không có nhãn') : (feature?.label ?? pendingTitle),
          subtitle: `${nodeLabels?.[n.context.nodeId] ?? n.context.nodeId} · ${n.context.samples.length} mẫu · H=${n.context.entropy.toFixed(3)}`,
          kind: n.kind,
          active: activePath.includes(n.context.nodeId),
          inspect: () => onInspect(n.context.nodeId),
        },
      };
    });
    return {
      nodes,
      edges: edges.map((e) => ({
        ...e,
        ariaLabel: `${nodeLabels?.[e.source] ?? e.source} → ${nodeLabels?.[e.target] ?? e.target}: ${e.value}`,
        label: e.value,
        type: 'smoothstep',
        animated: false,
        style: {
          stroke:
            activePath.includes(e.source) && activePath.includes(e.target) ? '#BEF264' : '#698776',
          strokeWidth: activePath.includes(e.target) ? 3 : 1.4,
        },
        labelStyle: { fill: '#E8F1EC', fontSize: 11 },
        labelBgStyle: { fill: '#1D3028' },
      })),
    };
  }, [replay.nodes, replay.edges, dataset, showEmpty, activePath, onInspect, nodeLabels, pendingTitle]);
  const count = graph.nodes.length;
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fitView({ padding: '15%', maxZoom: 1 });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [count, fitView, viewMode]);
  return (
    <>
      <div className="tree-toolbar">
        <label>
          <input
            type="checkbox"
            checked={showEmpty}
            onChange={(e) => setShowEmpty(e.target.checked)}
          />{' '}
          Hiện nhánh rỗng
        </label>
        <span>
          {count}/{Object.keys(replay.nodes).length} nút đang hiển thị
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            void fitView({ padding: '15%', maxZoom: 1 });
          }}
        >
          Fit view
        </Button>
      </div>
      <div className="tree-canvas" aria-label="Cây quyết định tương tác">
        <ReactFlow
          nodes={graph.nodes}
          edges={graph.edges}
          nodeTypes={nodeTypes}
          nodesDraggable={false}
          nodesConnectable={false}
          autoPanOnNodeFocus={false}
          edgesReconnectable={false}
          deleteKeyCode={null}
          minZoom={0.03}
          maxZoom={2.5}
          fitView
          fitViewOptions={{ padding: '15%', maxZoom: 1 }}
          className="dark"
        >
          <Background color="#49665A" gap={24} />
          <Controls showInteractive={false} position="bottom-left" />
        </ReactFlow>
      </div>
      <p className="small-muted">
        Kéo để pan, cuộn/chụm để zoom. Click nút để kiểm tra. Nhánh rỗng chỉ bị ẩn khỏi hình, không
        bị xóa khỏi cây hay thống kê.
      </p>
    </>
  );
}

export function TreeGraph(props: {
  pendingTitle?: string;
  nodeLabels?: Readonly<Record<string, string>>;
  viewMode?: 'standard' | 'focus' | 'expanded';
  replay: ReplayState;
  dataset: Dataset;
  activePath: readonly string[];
  onInspect: (id: string) => void;
}) {
  return (
    <ReactFlowProvider>
      <Canvas {...props} />
    </ReactFlowProvider>
  );
}
