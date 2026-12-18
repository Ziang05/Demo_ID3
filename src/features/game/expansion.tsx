import { useMemo, useRef, useState } from 'react';
import { Card } from '../../components/ui/card.tsx';
import { Button } from '../../components/ui/button.tsx';
import { gameDatasets } from '../../data/game/index.ts';
import {
  availableDifficulties,
  createSession,
  sessionStatistics,
  type DifficultyId,
} from '../../core/game/session.ts';
import { humanOptions } from '../../core/game/human.ts';
import { buildChallenge } from '../../core/game/challenge.ts';
import { useExpansionStore, campaignStages } from '../../stores/expansion-store.ts';
import { useGameStore } from '../../stores/game-store.ts';
import { SampleTable } from '../dataset/sample-table.tsx';
import { navigate } from '../../app/router.ts';
import { StaticTree } from '../decision-tree/static-tree.tsx';
import { treePresentation } from '../decision-tree/tree-presentation.ts';
function Setup({ onStart }: { onStart: (domain: string, difficulty: DifficultyId) => void }) {
  const [domain, setDomain] = useState('animals'),
    [difficulty, setDifficulty] = useState<DifficultyId>('rookie');
  const dataset = gameDatasets.find((d) => d.domain.id === domain)!;
  return (
    <Card>
      <div className="lab-toolbar">
        <label className="dataset-select">
          Lĩnh vực
          <select
            aria-label="Lĩnh vực chế độ"
            value={domain}
            onChange={(e) => {
              setDomain(e.target.value);
              setDifficulty('rookie');
            }}
          >
            {gameDatasets.map((d) => (
              <option key={d.domain.id} value={d.domain.id}>
                {d.domain.name}
              </option>
            ))}
          </select>
        </label>
        <label className="dataset-select">
          Độ khó
          <select
            aria-label="Độ khó chế độ"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as DifficultyId)}
          >
            {availableDifficulties(dataset).map((d) => (
              <option key={d.id} value={d.id} disabled={!d.available}>
                {d.label} · {d.size} đối tượng{!d.available ? ' · Chưa đủ dữ liệu' : ''}
              </option>
            ))}
          </select>
        </label>
        <Button onClick={() => onStart(domain, difficulty)}>Bắt đầu thử thách</Button>
      </div>
    </Card>
  );
}
export function HumanDetective() {
  const state = useExpansionStore();
  const game = state.human;
  const options = game ? humanOptions(game) : [];
  return (
    <>
      <div className="page-heading">
        <span className="eyebrow">BẠN LÀ NGƯỜI ĐẶT CÂU HỎI</span>
        <h1>Human Detective</h1>
        <p>
          Hệ thống chọn bí mật một đối tượng. Chọn thuộc tính để nhận câu trả lời, rồi tự đưa ra dự
          đoán.
        </p>
      </div>
      <Setup onStart={state.startHuman} />
      {state.error && <p role="alert">{state.error}</p>}
      {game && (
        <>
          <Card className="lab-current-data">
            <h2 className="section-title">
              {game.candidateIds.length} ứng viên · {game.turns.length} câu hỏi
            </h2>
            {game.guess === null ? (
              <>
                <div className="answer-grid">
                  {options.map((e) => (
                    <Button
                      variant="outline"
                      key={e.attribute}
                      onClick={() => state.ask(e.attribute)}
                    >
                      {game.dataset.features.find((f) => f.key === e.attribute)?.label}
                    </Button>
                  ))}
                </div>
                <h3 className="section-title mt-6">Đưa ra dự đoán</h3>
                <div className="answer-grid">
                  {game.dataset.samples
                    .filter((s) => game.candidateIds.includes(s.id))
                    .map((s) => (
                      <Button key={s.id} variant="secondary" onClick={() => state.guess(s.id)}>
                        {s.label}
                      </Button>
                    ))}
                </div>
              </>
            ) : (
              <div role="status">
                <h2>{game.guess === game.targetId ? 'Bạn đã tìm đúng!' : 'Dự đoán chưa đúng.'}</h2>
                <p>
                  Đối tượng bí mật:{' '}
                  {game.dataset.samples.find((s) => s.id === game.targetId)?.label}
                </p>
              </div>
            )}
          </Card>
          <Card className="lab-current-data">
            <h2 className="section-title">So sánh Gain tại cùng trạng thái</h2>
            <p className="small-muted">
              Điểm mỗi câu = 1000 × Gain đã chọn / Gain tốt nhất. Nếu best Gain = 0, không tính điểm
              câu đó.
            </p>
            <div className="data-table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Thuộc tính</th>
                    <th>Câu trả lời</th>
                    <th>Gain chọn</th>
                    <th>Best Gain</th>
                    <th>Điểm</th>
                  </tr>
                </thead>
                <tbody>
                  {game.turns.map((t) => (
                    <tr key={t.attribute}>
                      <td>{game.dataset.features.find(f => f.key === t.attribute)?.label ?? t.attribute}</td>
                      <td>{t.answer}</td>
                      <td>{t.gain.toFixed(6)}</td>
                      <td>{t.bestGain.toFixed(6)}</td>
                      <td>{t.score ?? 'Gain = 0: không tính điểm'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <SampleTable
              samples={game.dataset.samples.filter((s) => game.candidateIds.includes(s.id))}
              features={game.dataset.features}
            />
          </Card>
        </>
      )}
    </>
  );
}
export function AlgorithmChallenge() {
  function subset(domain: string, difficulty: DifficultyId) {
    const source = gameDatasets.find(d => d.domain.id === domain)!;
    const ids = new Set(createSession(source, difficulty).round.dataset.samples.map(s => s.id));
    return { ...source, samples: source.samples.filter(s => ids.has(s.id)) };
  }
  const [dataset, setDataset] = useState(
    () => subset('animals', 'rookie'),
  );
  const [choices, setChoices] = useState<Record<string, string>>({});
  const [activeNode, setActiveNode] = useState('root');
  const nodeControls = useRef(new Map<string, HTMLDetailsElement>());
  const result = useMemo(() => buildChallenge(dataset, choices), [dataset, choices]);
  const presentation = useMemo(() => treePresentation(result.tree, dataset), [result.tree, dataset]);
  const pendingNodeIds = useMemo(() => result.frontier.map(node => node.id), [result.frontier]);
  const currentNode = result.frontier.find(node => node.id === activeNode)
    ?? result.frontier.find(node => node.id.startsWith(`${activeNode}/`))
    ?? result.frontier[0];
  return (
    <>
      <div className="page-heading">
        <span className="eyebrow">TỰ XÂY CÂY QUYẾT ĐỊNH</span>
        <h1>Algorithm Challenge</h1>
        <p>Chọn thuộc tính cho từng nút. So sánh cây của bạn với ID3 trên chính tập dữ liệu này.</p>
      </div>
      <Setup
        onStart={(domain, difficulty) => {
          setDataset(subset(domain, difficulty));
          setChoices({});
          setActiveNode('root');
        }}
      />
      <Card className="lab-current-data">
        <h2 className="section-title">Các phép chia của bạn</h2>
        <Button variant="outline" onClick={() => { setChoices({}); setActiveNode('root'); }}>
          Reset cây người chơi
        </Button>
        <div className={`challenge-workbench${result.comparison ? ' is-complete' : ''}`}>
          <div className="challenge-live-tree" data-testid="challenge-live-tree">
            <h3 className="section-title">Cây người chơi</h3>
            <p className="small-muted">{currentNode ? `Đang chọn tại ${presentation.labels[currentNode.id]} · còn ${result.frontier.length} node cần chọn thuộc tính. Bấm node đang chờ trên cây để chọn node cần xử lý.` : 'Đã hoàn tất cây thủ công.'}</p>
            <StaticTree tree={result.tree} dataset={dataset} pendingNodeIds={pendingNodeIds} activeNodeId={currentNode?.id ?? null} showInspector={Boolean(result.comparison)} onActivate={id => {
              if (!pendingNodeIds.includes(id)) return;
              setActiveNode(id);
              const control = nodeControls.current.get(id);
              if (control) {
                control.open = true;
                if (control.parentElement) control.parentElement.scrollTop = control.offsetTop;
                control.querySelector('select')?.focus({ preventScroll: !window.matchMedia('(max-width: 1000px)').matches });
              }
            }} />
          </div>
          {!result.comparison && <div className="challenge-frontier" role="region" aria-label="Chọn thuộc tính cho các node" tabIndex={0}>
          {result.frontier.map((node) => (
          <details key={node.id} open className={`schema-feature${node.id === currentNode?.id ? ' is-active' : ''}`} ref={element => {
            if (element) nodeControls.current.set(node.id, element);
            else nodeControls.current.delete(node.id);
          }}>
            <summary>{presentation.labels[node.id]} · {node.samples.length} mẫu</summary>
            <p className="challenge-node-path">{presentation.paths[node.id]}</p>
            <label className="dataset-select">Chọn thuộc tính tại nút
              <select aria-label={`Chia ${presentation.labels[node.id]}`} value="" onFocus={() => setActiveNode(node.id)} onChange={event => { setActiveNode(node.id); setChoices({ ...choices, [node.id]: event.target.value }); }}>
                <option value="" disabled>Chọn một thuộc tính…</option>
                {node.features.map(feature => <option key={feature.key} value={feature.key}>{feature.label}</option>)}
              </select>
            </label>
            <SampleTable samples={node.samples} features={node.features} />
          </details>
          ))}
          </div>}
        </div>
        <ol className="source-conventions">
          {Object.entries(choices).map(([node, feature]) => (
            <li key={node}>
              <strong>{presentation.labels[node]}</strong> → {dataset.features.find(f => f.key === feature)?.label ?? feature}
              <p className="challenge-node-path">{presentation.paths[node]}</p>
            </li>
          ))}
        </ol>
        {result.comparison && (
          <>
            <h2 className="section-title mt-6">So sánh hoàn tất trên cùng dataset</h2>
            <div className="data-table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Cây</th>
                    <th>Nút</th>
                    <th>Lá</th>
                    <th>Độ sâu</th>
                    <th>Câu hỏi TB</th>
                    <th>Đúng trên tập train</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(result.comparison).map(([name, m]) => (
                    <tr key={name}>
                      <th>{name === 'manual' ? 'Người chơi' : 'ID3'}</th>
                      <td>{m.nodes}</td>
                      <td>{m.leaves}</td>
                      <td>{m.maxDepth}</td>
                      <td>{m.averageQuestions.toFixed(3)}</td>
                      <td>
                        {m.correct}/{m.total}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="data-note">
              ID3 greedy không bảo đảm tối ưu toàn cục. Kết quả training không đo generalization.
              Các nhánh rỗng vẫn được tính trong thống kê cả hai cây.
            </p>
            <h3 className="section-title mt-6">Cây ID3</h3>
            <StaticTree tree={result.baseline} dataset={dataset} />
          </>
        )}
      </Card>
    </>
  );
}
export function Campaign() {
  const state = useExpansionStore();
  const session = useGameStore((s) => s.session);
  return (
    <>
      <div className="page-heading">
        <span className="eyebrow">TỪ ROOKIE ĐẾN GRAND CHALLENGE</span>
        <h1>Campaign Map</h1>
        <p>
          Mỗi chặng gồm ba vòng AI Detective. Xác nhận đúng cả ba vòng để mở cấp tiếp theo của lĩnh
          vực.
        </p>
      </div>
      {state.error && <p role="alert">{state.error}</p>}
      {state.campaign && (
        <Card className="resume-card">
          <div>
            <h2>
              Chặng {state.campaign.index + 1}/{state.campaign.ids.length}
            </h2>
            <p>
              {
                campaignStages.find((s) => s.id === state.campaign?.ids[state.campaign.index])
                  ?.label
              }
            </p>
            <a className="text-primary" href="#/game">
              Tiếp tục chơi →
            </a>
          </div>
          <Button onClick={state.claim}>Ghi nhận chặng đã hoàn thành</Button>
        </Card>
      )}
      <div className="world-grid">
        {gameDatasets.map((d) => {
          const levels = availableDifficulties(d);
          return (
            <Card key={d.domain.id}>
              <h2 className="section-title">{d.domain.name}</h2>
              <div className="guide-side">
                {levels.map((level, i) => {
                  const unlocked =
                    level.available &&
                    (i === 0 || state.completed.includes(`${d.domain.id}/${levels[i - 1]!.id}`));
                  return (
                    <Button
                      key={level.id}
                      variant="outline"
                      disabled={!unlocked}
                      onClick={() => {
                        state.startCampaign([`${d.domain.id}/${level.id}`]);
                        if (useExpansionStore.getState().campaign) navigate('/game');
                      }}
                    >
                      {level.label} · {level.size}{' '}
                      {state.completed.includes(`${d.domain.id}/${level.id}`)
                        ? '✓'
                        : !unlocked
                          ? '· Khóa'
                          : ''}
                    </Button>
                  );
                })}
              </div>
            </Card>
          );
        })}
      </div>
      <Card className="lab-current-data">
        <h2 className="section-title">Grand Challenge · Sáu thế giới</h2>
        <p>
          Chuỗi sáu lĩnh vực, mỗi lĩnh vực ba vòng Rookie. Các vòng dùng subset hợp lệ và cây ID3
          thực.
        </p>
        <Button
          onClick={() => {
            state.startCampaign(gameDatasets.map((d) => `${d.domain.id}/rookie`));
            navigate('/game');
          }}
        >
          Bắt đầu Grand Challenge
        </Button>
      </Card>
      <Card className="lab-current-data">
        <h2 className="section-title">Thống kê cá nhân trong tab</h2>
        <p>
          Human Detective: {state.wins}/{state.played} lần đoán đúng. Campaign:{' '}
          {state.completed.length} chặng đã mở khóa.
        </p>
        {session && (
          <p>
            Phiên AI hiện tại: {sessionStatistics(session).confirmed}/
            {sessionStatistics(session).completed} vòng được xác nhận;{' '}
            {sessionStatistics(session).questions} câu hỏi.
          </p>
        )}
        <p className="data-note">
          Không có bảng xếp hạng chung. Tiến trình chỉ trong bộ nhớ tab, mất khi tải lại.
        </p>
      </Card>
    </>
  );
}
