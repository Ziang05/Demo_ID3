import { Suspense, lazy, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleHelp,
  Fingerprint,
  GitBranch,
  ListFilter,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type { Dataset, Sample } from '../../data/schema/types.ts';
import { roundView, ROUNDS_PER_SESSION } from '../../core/game/session.ts';
import type { GameRound } from '../../core/game/session.ts';
import { useGameStore } from '../../stores/game-store.ts';
import { worldPresentation } from './worlds.ts';
import { EmptyState } from './world-selection.tsx';
import { Card } from '../../components/ui/card.tsx';
import { Button } from '../../components/ui/button.tsx';
import { cn } from '../../lib/utils.ts';
import { gameDatasets } from '../../data/game/index.ts';

const GameTree = lazy(() => import('../decision-tree/game-tree.tsx'));

function CandidateList({
  dataset,
  candidates,
  preparing,
}: {
  dataset: Dataset;
  candidates: Sample[];
  preparing: boolean;
}) {
  const remaining = new Set(candidates.map((s) => s.id));
  const source = gameDatasets.find(d => d.domain.id === dataset.domain.id) ?? dataset;
  return (
    <Card className="candidate-section">
      <div className="section-heading compact">
        <div>
          <span className="eyebrow">{preparing ? 'DANH SÁCH CỦA VÒNG' : 'THEO DÕI MANH MỐI'}</span>
          <h2>{preparing ? 'Bạn đang nghĩ đến ai?' : 'Các đối tượng trong hồ sơ'}</h2>
        </div>
        <span className="count-badge">
          {candidates.length}/{dataset.samples.length}
        </span>
      </div>
      <p className="small-muted">
        {preparing
          ? 'Chọn thầm một đối tượng. Mở thẻ để xem đặc điểm và dùng đúng quy ước khi trả lời.'
          : 'Đối tượng bị loại có tên gạch ngang và viền đứt. Bạn vẫn có thể mở thẻ để đối chiếu đặc điểm.'}
      </p>
      <div className="candidate-grid">
        {dataset.samples.map((sample, i) => (
          <details
            key={sample.id}
            className={cn('candidate', !remaining.has(sample.id) && 'eliminated')}
          >
            <summary aria-label={`${sample.label}${remaining.has(sample.id) ? '' : ' · Đã loại'}`}>
              <span className="candidate-number">{String(i + 1).padStart(2, '0')}</span>
              <span>{sample.label}</span>
              <CircleHelp size={14} />
            </summary>
            <dl>
              {source.features.map((feature) => (
                <div key={feature.key}>
                  <dt>{feature.label}</dt>
                  <dd>{source.samples.find(s => s.id === sample.id)?.attributes[feature.key]}</dd>
                </div>
              ))}
            </dl>
          </details>
        ))}
      </div>
      <details className="conventions">
        <summary>Quy ước phân loại & nguồn dữ liệu</summary>
        <ul>
          {dataset.provenance.conventions.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        {dataset.provenance.sources.map((source) => (
          <a key={source.url} href={source.url} target="_blank" rel="noreferrer">
            {source.title} ↗
          </a>
        ))}
        <p>Dữ liệu giáo dục tự biên soạn; các mẫu còn cần xác minh độc lập từng ô.</p>
      </details>
    </Card>
  );
}

function AlgorithmPanel({ round }: { round: GameRound }) {
  const { node } = roundView(round);
  const selected = node.kind === 'decision' ? node.attribute : null;
  const featureName = (key: string) =>
    round.dataset.features.find((f) => f.key === key)?.label ?? key;
  const rankings = [...node.metadata.evaluations].sort((a, b) => b.gain - a.gain);
  return (
    <Card className="algorithm-panel">
      <div className="panel-title">
        <GitBranch size={19} />
        <h2>Góc nhìn thuật toán</h2>
        <span className="tiny-pill">PREDICTION</span>
      </div>
      <p className="small-muted">
        Cây đã được huấn luyện trước vòng chơi. Mỗi câu trả lời chỉ đi theo một nhánh có sẵn.
      </p>
      <div className="algorithm-metrics">
        <div>
          <span>Ứng viên</span>
          <strong>{node.metadata.samples.length}</strong>
        </div>
        <div>
          <span>Entropy hiện tại</span>
          <strong>
            {node.metadata.entropy.toFixed(3)}
            <small> bit</small>
          </strong>
        </div>
      </div>
      <div className="algorithm-label">
        {selected ? 'INFORMATION GAIN TẠI NÚT' : 'ĐÃ ĐẾN NÚT LÁ'}
      </div>
      {rankings.length ? (
        <div className="gain-list">
          {rankings.map((e) => (
            <div className={cn('gain-row', e.attribute === selected && 'chosen')} key={e.attribute}>
              <div>
                <span>{featureName(e.attribute)}</span>
                <strong>{e.gain.toFixed(3)}</strong>
              </div>
              <div className="gain-track">
                <i
                  style={{
                    width: `${node.metadata.entropy ? Math.max(0, (e.gain / node.metadata.entropy) * 100) : 0}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="small-muted">
          {node.kind === 'leaf' && node.reason === 'pure'
            ? 'Các ứng viên còn lại có cùng nhãn. Không cần thêm câu hỏi.'
            : 'Không có phép chia tại nút này.'}
        </p>
      )}
      <div className="selection-note">
        <Sparkles size={16} />
        <p>
          {selected ? (
            <>
              ID3 chọn <strong>{featureName(selected)}</strong> từ Gain tính khi training. Hòa Gain:
              theo thứ tự schema.
            </>
          ) : (
            'Điều kiện dừng và kết quả lấy từ cây đã huấn luyện.'
          )}
        </p>
      </div>
      <div className="algorithm-label">DẤU VẾT SUY LUẬN</div>
      <ol className="trace-list">
        {round.trace
          .filter((e) => e.type === 'PREDICTION_STEP')
          .map((event) => (
            <li key={event.stepId}>
              <span className="trace-dot" />
              <div>
                <strong>{featureName(event.payload.attribute)}</strong>
                <span>{event.payload.answer}</span>
              </div>
              <small>{event.payload.candidates.length} ứng viên</small>
            </li>
          ))}
      </ol>
      {!round.answers.length && (
        <p className="small-muted">Manh mối đầu tiên sẽ xuất hiện khi bạn trả lời.</p>
      )}
      <div className="panel-foot">
        {round.training.stats.nodes} nút · Độ sâu tối đa {round.training.stats.maxDepth}
        <br />
        Thông số thật từ cây của vòng này.
      </div>
    </Card>
  );
}

export function GameArena() {
  const session = useGameStore((s) => s.session);
  const begin = useGameStore((s) => s.begin);
  const answer = useGameStore((s) => s.answer);
  const undo = useGameStore((s) => s.undo);
  const confirm = useGameStore((s) => s.confirm);
  const next = useGameStore((s) => s.next);
  const [mobilePanel, setMobilePanel] = useState<'game' | 'algorithm'>('game');
  if (!session) return <EmptyState />;
  const { round } = session;
  const { node, candidates } = roundView(round);
  const preparing = round.stage === 'memorize';
  const feature =
    node.kind === 'decision'
      ? round.dataset.features.find((f) => f.key === node.attribute)
      : undefined;
  const world = worldPresentation[session.domainId]!;
  return (
    <>
      <div className="arena-heading">
        <div>
          <span className="eyebrow">AI DETECTIVE / {world.title}</span>
          <h1>Phòng suy luận</h1>
        </div>
        <div
          className="round-progress"
          aria-label={`Vòng ${round.number} trên ${ROUNDS_PER_SESSION}`}
        >
          {Array.from({ length: ROUNDS_PER_SESSION }, (_, i) => (
            <span
              key={i}
              className={cn(
                i + 1 === round.number && 'current',
                i < session.outcomes.length && 'done',
              )}
            >
              {i < session.outcomes.length ? <Check size={14} /> : i + 1}
            </span>
          ))}
          <strong>
            Vòng {round.number}/{ROUNDS_PER_SESSION}
          </strong>
        </div>
      </div>
      <div className="mobile-tabs" role="group" aria-label="Nội dung phòng suy luận">
        <Button
          variant={mobilePanel === 'game' ? 'default' : 'ghost'}
          aria-pressed={mobilePanel === 'game'}
          onClick={() => setMobilePanel('game')}
        >
          <Search />
          Chơi suy luận
        </Button>
        <Button
          variant={mobilePanel === 'algorithm' ? 'default' : 'ghost'}
          aria-pressed={mobilePanel === 'algorithm'}
          onClick={() => setMobilePanel('algorithm')}
        >
          <GitBranch />
          Thuật toán
        </Button>
      </div>
      <div className="arena-grid">
        <div className={cn('arena-play', mobilePanel !== 'game' && 'mobile-hidden')}>
          {preparing ? (
            <Card className="question-card prepare-card">
              <span className="question-symbol">
                <Fingerprint size={30} />
              </span>
              <span className="eyebrow">GIỮ LẤY BÍ MẬT CỦA BẠN</span>
              <h2>Hãy nghĩ đến một đối tượng.</h2>
              <p>
                Xem danh sách phía dưới và ghi nhớ một cái tên. Đừng tiết lộ với AI. Khi sẵn sàng,
                chúng ta bắt đầu tìm manh mối.
              </p>
              <Button onClick={begin}>
                Tôi đã chọn xong <ArrowRight />
              </Button>
            </Card>
          ) : round.stage === 'resolved' && node.kind === 'leaf' ? (
            <Card className="question-card resolution-card" aria-live="polite">
              <span className="question-symbol">
                <TargetIcon />
              </span>
              <span className="eyebrow">KẾT QUẢ SUY LUẬN</span>
              <h2>{node.label ?? 'Chưa xác định được'}</h2>
              <p>
                {node.ambiguous
                  ? 'Chưa thể phân biệt chắc chắn các ứng viên.'
                  : `Sau ${round.answers.length} câu hỏi, đây là dự đoán của ID3. Có đúng đối tượng bạn đã nghĩ đến?`}
              </p>
              {!round.outcome ? (
                <div className="resolution-actions">
                  <Button onClick={() => confirm(true)}>
                    <Check />
                    Đúng, đã tìm ra!
                  </Button>
                  <Button variant="outline" onClick={() => confirm(false)}>
                    <X />
                    Chưa đúng
                  </Button>
                </div>
              ) : (
                <div className="outcome-note">
                  <p>
                    {round.outcome.confirmed
                      ? 'Đã ghi nhận kết quả bạn xác nhận.'
                      : 'Đã ghi nhận. Bạn có thể đối chiếu các đặc điểm trước vòng tiếp theo.'}
                  </p>
                  {session.outcomes.length < ROUNDS_PER_SESSION ? (
                    <Button onClick={next}>
                      Sang vòng tiếp theo <ArrowRight />
                    </Button>
                  ) : (
                    <Button asChild>
                      <a href="#/results">
                        Xem báo cáo hồ sơ <ArrowRight />
                      </a>
                    </Button>
                  )}
                </div>
              )}
            </Card>
          ) : (
            <Card className="question-card" aria-live="polite">
              <div className="question-top">
                <span className="pill">MANH MỐI {round.answers.length + 1}</span>
                <span className="small-muted">{candidates.length} ứng viên</span>
              </div>
              <h2>{feature?.question}</h2>
              <p>Chọn đặc điểm đúng với đối tượng bạn đang nghĩ đến.</p>
              <div className="answer-grid">
                {node.kind === 'decision' &&
                  feature?.values.map((value) => {
                    const count = node.children[value]?.metadata.samples.length ?? 0;
                    return (
                      <button
                        type="button"
                        key={`${node.metadata.nodeId}-${value}`}
                        className="answer-option"
                        disabled={!count}
                        onClick={() => answer(value)}
                      >
                        <span>{value}</span>
                        <small>{count} ứng viên</small>
                        <ArrowRight size={17} />
                      </button>
                    );
                  })}
              </div>
              <p className="answer-hint">
                <CircleHelp size={14} />
                Không chắc? Mở thẻ đối tượng phía dưới để đối chiếu.
              </p>
            </Card>
          )}
          {!preparing && !round.outcome && (
            <Button variant="ghost" size="sm" disabled={!round.answers.length} onClick={undo}>
              <ArrowLeft />
              Quay lại câu trước
            </Button>
          )}
          <CandidateList
            key={`${round.number}-${round.dataset.domain.id}`}
            dataset={round.dataset}
            candidates={preparing ? round.dataset.samples : candidates}
            preparing={preparing}
          />
          <div className="arena-bottom">
            <ListFilter size={15} />
            <span>Tập đối tượng chỉ thuộc vòng này.</span>
            <Button asChild variant="ghost" size="sm">
              <a href="#/worlds">
                <RotateCcw />
                Đổi lĩnh vực
              </a>
            </Button>
          </div>
        </div>
        <div className={cn('arena-algorithm', mobilePanel !== 'algorithm' && 'mobile-hidden')}>
          <AlgorithmPanel round={round} />
        </div>
      </div>
      <Suspense fallback={<p role="status">Đang mở cây quyết định…</p>}>
        <GameTree key={`${session.domainId}/${round.number}`} />
      </Suspense>
    </>
  );
}

function TargetIcon() {
  return <Search size={30} />;
}
