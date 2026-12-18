import type { ReplayNode, ReplayEdge } from '../../core/trace/replay.ts';
import type { Dataset } from '../../data/schema/types.ts';
import { Card } from '../../components/ui/card.tsx';
import { SampleTable } from '../dataset/sample-table.tsx';

export function NodeInspector({
  node,
  edges,
  dataset,
  nodeLabels = {},
  nodePaths = {},
}: {
  node: ReplayNode | null;
  edges: readonly ReplayEdge[];
  dataset: Dataset;
  nodeLabels?: Readonly<Record<string, string>>;
  nodePaths?: Readonly<Record<string, string>>;
}) {
  const name = (key: string) => dataset.features.find((f) => f.key === key)?.label ?? key;
  return (
    <Card className="node-inspector" data-testid="node-inspector">
      <span className="eyebrow">NODE INSPECTOR</span>
      <h2 className="section-title">{node ? (nodeLabels[node.context.nodeId] ?? node.context.nodeId) : 'Chọn một nút trên cây'}</h2>
      {node ? (
        <>
          {nodePaths[node.context.nodeId] && <p className="challenge-node-path"><strong>Đường đi:</strong> {nodePaths[node.context.nodeId]}</p>}
          <dl className="inspector-metrics">
            <div>
              <dt>Loại nút</dt>
              <dd>{node.kind}</dd>
            </div>
            <div>
              <dt>Entropy</dt>
              <dd>{node.context.entropy.toFixed(6)} bit</dd>
            </div>
            <div>
              <dt>Độ sâu</dt>
              <dd>{node.context.depth}</dd>
            </div>
            <div>
              <dt>Mẫu</dt>
              <dd>{node.context.samples.length}</dd>
            </div>
          </dl>
          <p>
            <strong>Phân bố:</strong>{' '}
            {Object.entries(node.context.distribution)
              .map(([label, count]) => `${label}: ${count}`)
              .join(', ') || '∅'}
          </p>
          <p>
            <strong>Thuộc tính còn lại:</strong>{' '}
            {node.context.remainingAttributes.map(name).join(', ') || 'Không còn'}
          </p>
          <p>
            <strong>Thuộc tính chọn:</strong> {node.attribute ? name(node.attribute) : 'Chưa chọn'}
          </p>
          {node.reason && (
            <p>
              <strong>Stopping reason:</strong> {node.reason} · {node.explanation}
            </p>
          )}
          {node.kind === 'leaf' && (
            <p>
              <strong>Kết quả:</strong> {node.label ?? 'null'} ·{' '}
              {node.ambiguous
                ? `Chưa phân biệt: ${node.candidates.join(', ')}`
                : 'Lá không mâu thuẫn'}
            </p>
          )}
          <div className="gain-numbers">
            {node.evaluations.map((e) => (
              <div key={e.attribute}>
                <span>{name(e.attribute)}</span>
                <strong>IG {e.gain.toFixed(6)}</strong>
              </div>
            ))}
          </div>
          <p>
            <strong>Child branches:</strong>{' '}
            {edges
              .filter((e) => e.source === node.context.nodeId)
              .map((e) => `${e.value} → ${nodeLabels[e.target] ?? e.target}`)
              .join('; ') || 'Chưa có nhánh tại bước đang xem'}
          </p>
          <SampleTable samples={node.context.samples} features={dataset.features} />
        </>
      ) : (
        <p className="small-muted">
          Inspector chỉ đọc dữ liệu đã xuất hiện tại bước hiện tại; chọn nút không thay đổi
          execution step.
        </p>
      )}
    </Card>
  );
}
