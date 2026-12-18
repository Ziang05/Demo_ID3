import { ArrowRight, Check, FileCheck2, RotateCcw, X } from 'lucide-react';
import { DIFFICULTIES, ROUNDS_PER_SESSION, sessionStatistics } from '../../core/game/session.ts';
import { useGameStore } from '../../stores/game-store.ts';
import { worldPresentation } from '../game/worlds.ts';
import { EmptyState } from '../game/world-selection.tsx';
import { Card } from '../../components/ui/card.tsx';
import { Button } from '../../components/ui/button.tsx';
import { navigate } from '../../app/router.ts';

export function ResultsScreen() {
  const session = useGameStore((s) => s.session);
  const start = useGameStore((s) => s.start);
  if (!session)
    return (
      <EmptyState
        title="Chưa có kết quả"
        description="Hoàn thành hồ sơ để xem kết quả ba vòng suy luận."
      />
    );
  const stats = sessionStatistics(session);
  if (!stats.finished)
    return (
      <Card className="empty-state">
        <FileCheck2 size={38} />
        <h1>Hồ sơ vẫn đang mở</h1>
        <p>
          Bạn đã hoàn thành {stats.completed}/{ROUNDS_PER_SESSION} vòng. Hãy tiếp tục để nhận báo
          cáo.
        </p>
        <Button asChild>
          <a href="#/game">
            Tiếp tục hồ sơ <ArrowRight />
          </a>
        </Button>
      </Card>
    );
  return (
    <>
      <div className="page-heading">
        <span className="eyebrow">HỒ SƠ ĐÃ HOÀN THÀNH</span>
        <h1>Mỗi manh mối, một khám phá.</h1>
        <p>
          {worldPresentation[session.domainId]?.title} ·{' '}
          {DIFFICULTIES.find((d) => d.id === session.difficulty)?.label}
        </p>
      </div>
      <Card className="results-hero">
        <div className="result-emblem">
          <FileCheck2 size={46} strokeWidth={1.3} />
        </div>
        <div>
          <span className="eyebrow">BA VÒNG SUY LUẬN</span>
          <h2>{stats.confirmed}/3 kết quả được bạn xác nhận</h2>
          <p>Thuật toán đặt câu hỏi. Bạn là người xác nhận bí mật cuối cùng.</p>
        </div>
      </Card>
      <div className="result-stats">
        <Card>
          <span>Vòng đã hoàn thành</span>
          <strong>{stats.completed}</strong>
        </Card>
        <Card>
          <span>Tổng số câu hỏi</span>
          <strong>{stats.questions}</strong>
        </Card>
        <Card>
          <span>Trung bình câu hỏi / vòng</span>
          <strong>{stats.averageQuestions.toFixed(2)}</strong>
        </Card>
      </div>
      <Card>
        <h2 className="section-title">Nhìn lại hồ sơ</h2>
        <div className="result-rounds">
          {session.outcomes.map((o, i) => (
            <div key={i}>
              <span className="result-round-number">0{i + 1}</span>
              <div>
                <h3>{o.label ?? 'Chưa xác định'}</h3>
                <p>
                  {o.questions} câu hỏi · {o.confirmed ? 'Bạn xác nhận đúng' : 'Bạn báo chưa đúng'}
                </p>
              </div>
              <span className={o.confirmed ? 'result-ok' : 'result-missed'}>
                {o.confirmed ? <Check size={20} /> : <X size={20} />}
              </span>
            </div>
          ))}
        </div>
        <p className="data-note">
          Xác nhận của người chơi không phải phép đo độ chính xác tổng quát trên dữ liệu chưa thấy.
        </p>
      </Card>
      <div className="results-actions">
        <Button
          onClick={() => {
            if (start(session.domainId, session.difficulty)) navigate('/game');
          }}
        >
          <RotateCcw />
          Chơi lại lĩnh vực này
        </Button>
        <Button variant="outline" asChild>
          <a href="#/worlds">
            Khám phá lĩnh vực khác <ArrowRight />
          </a>
        </Button>
      </div>
    </>
  );
}
