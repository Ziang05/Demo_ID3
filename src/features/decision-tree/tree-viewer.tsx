import { useMemo, useState } from 'react';
import { catalogEntry } from '../../data/catalog.ts';
import { useLabStore } from '../../stores/lab-store.ts';
import { useGameStore } from '../../stores/game-store.ts';
import { replayTrace } from '../../core/trace/replay.ts';
import { roundView } from '../../core/game/session.ts';
import { DatasetSelect } from '../dataset/dataset-controls.tsx';
import { TreeGraph } from './tree-graph.tsx';
import { NodeInspector } from './node-inspector.tsx';
import { Card } from '../../components/ui/card.tsx';

export default function TreeViewer() {
  const lab = useLabStore();
  const session = useGameStore((s) => s.session);
  const [game, setGame] = useState(false);
  const [selected, select] = useState<string | null>(null);
  const training = game && session ? session.round.training : lab.training;
  const dataset = game && session ? session.round.dataset : catalogEntry(lab.key).dataset;
  const replay = useMemo(() => replayTrace(training.trace, training.trace.length - 1), [training]);
  const path = game && session ? roundView(session.round).path : [];
  return (
    <>
      <div className="page-heading">
        <span className="eyebrow">CẤU TRÚC THẬT TỪ ID3</span>
        <h1>Decision Tree Viewer</h1>
        <p>Xem cây đầy đủ, kiểm tra từng nút hoặc theo dõi đường prediction của phiên đang chơi.</p>
      </div>
      <Card>
        <div className="lab-toolbar">
          <label className="dataset-select">
            Nguồn cây
            <select
              aria-label="Nguồn cây"
              value={game ? 'game' : 'dataset'}
              onChange={(e) => {
                setGame(e.target.value === 'game');
                select(null);
              }}
            >
              <option value="dataset">Dataset trong Lab</option>
              <option value="game" disabled={!session}>
                Vòng gameplay hiện tại
              </option>
            </select>
          </label>
          {!game && (
            <DatasetSelect
              value={lab.key}
              onChange={(key) => {
                lab.load(key);
                select(null);
              }}
            />
          )}
          <span className="tiny-pill">{game ? 'PREDICTION' : 'CÂY ĐẦY ĐỦ'}</span>
        </div>
        <TreeGraph replay={replay} dataset={dataset} activePath={path} onInspect={select} />
      </Card>
      <NodeInspector
        node={selected ? (replay.nodes[selected] ?? null) : null}
        edges={replay.edges}
        dataset={dataset}
      />
    </>
  );
}
