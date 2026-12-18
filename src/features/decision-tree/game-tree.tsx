import { useMemo, useState } from 'react';
import { useGameStore } from '../../stores/game-store.ts';
import { roundView } from '../../core/game/session.ts';
import { replayTrace } from '../../core/trace/replay.ts';
import { Card } from '../../components/ui/card.tsx';
import { TreeGraph } from './tree-graph.tsx';
import { NodeInspector } from './node-inspector.tsx';

export default function GameTree() {
  const session = useGameStore((s) => s.session);
  const [selected, select] = useState<string | null>(null);
  const training = session?.round.training;
  const replay = useMemo(
    () => (training ? replayTrace(training.trace, training.trace.length - 1) : null),
    [training],
  );
  if (!session || !replay) return null;
  const path = roundView(session.round).path;
  return (
    <div className="game-tree-section">
      <Card>
        <span className="eyebrow">PREDICTION · CÂY ĐÃ HUẤN LUYỆN</span>
        <h2 className="section-title">Đường đi suy luận của vòng</h2>
        <p className="small-muted">
          Cây đầy đủ của vòng hiện tại. Các nút và nhánh màu lime là đường đi theo câu trả lời của
          bạn.
        </p>
        <TreeGraph
          replay={replay}
          dataset={session.round.dataset}
          activePath={path}
          onInspect={select}
        />
      </Card>
      <NodeInspector
        node={selected ? (replay.nodes[selected] ?? null) : null}
        edges={replay.edges}
        dataset={session.round.dataset}
      />
    </div>
  );
}
