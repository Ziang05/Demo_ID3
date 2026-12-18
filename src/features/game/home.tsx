import {
  ArrowRight,
  ArrowUpRight,
  Fingerprint,
  GitBranch,
  Lightbulb,
  ScanSearch,
  ShieldCheck,
  Target,
} from 'lucide-react';
import { gameDatasets } from '../../data/game/index.ts';
import { ROUNDS_PER_SESSION, sessionStatistics } from '../../core/game/session.ts';
import { useGameStore } from '../../stores/game-store.ts';
import { Button } from '../../components/ui/button.tsx';
import { Card } from '../../components/ui/card.tsx';
import { WorldCards } from './world-selection.tsx';

export function Home() {
  const session = useGameStore((s) => s.session);
  const total = gameDatasets.reduce((sum, d) => sum + d.samples.length, 0);
  return (
    <>
      <div className="home-intro">
        <span className="eyebrow">
          <span className="status-dot" /> PHÒNG ĐIỀU TRA ĐÃ SẴN SÀNG
        </span>
        <span className="intro-note">Một chút tò mò. Một chuỗi suy luận.</span>
      </div>
      <div className="hero-grid">
        <section className="hero-card">
          <div className="hero-copy">
            <span className="pill">
              <ScanSearch size={14} /> AI DETECTIVE
            </span>
            <h1>
              Bạn giữ bí mật.
              <br />
              <span>ID3 tìm câu trả lời.</span>
            </h1>
            <p>
              Hãy nghĩ đến một đối tượng. Mỗi câu trả lời là một manh mối để cây quyết định tiến gần
              hơn đến bí mật của bạn.
            </p>
            <div className="hero-actions">
              <Button asChild>
                <a href="#/worlds">
                  Bắt đầu suy luận <ArrowRight />
                </a>
              </Button>
              <Button asChild variant="ghost">
                <a href="#/guide">
                  Cách chơi <ArrowUpRight />
                </a>
              </Button>
            </div>
            <div className="hero-foot">
              <ShieldCheck size={15} />
              <span>Không cần đăng nhập</span>
              <i />
              <span>Chơi độc lập trên thiết bị</span>
            </div>
          </div>
          <div className="radar-art" aria-hidden="true">
            <div className="radar-grid" />
            <div className="radar-circle ring-one" />
            <div className="radar-circle ring-two" />
            <div className="radar-circle ring-three" />
            <div className="radar-cross horizontal" />
            <div className="radar-cross vertical" />
            <div className="radar-fingerprint">
              <Fingerprint size={98} strokeWidth={1} />
            </div>
            <span className="radar-dot dot-a" />
            <span className="radar-dot dot-b" />
            <span className="radar-dot dot-c" />
            <span className="radar-tag tag-a">QUAN SÁT</span>
            <span className="radar-tag tag-b">ĐẶT CÂU HỎI</span>
            <span className="radar-tag tag-c">SUY LUẬN</span>
            <span className="radar-caption">FOLLOW THE CLUES.</span>
          </div>
        </section>
        <Card className="briefing-card">
          <span className="eyebrow">NHIỆM VỤ CỦA BẠN</span>
          <h2>
            Nghĩ như một
            <br />
            thám tử.
          </h2>
          <ol className="mission-list">
            <li>
              <span>01</span>
              <div>
                <strong>Chọn một thế giới</strong>
                <p>Khám phá lĩnh vực bạn yêu thích.</p>
              </div>
            </li>
            <li>
              <span>02</span>
              <div>
                <strong>Giữ một bí mật</strong>
                <p>Nghĩ đến đối tượng trong danh sách.</p>
              </div>
            </li>
            <li>
              <span>03</span>
              <div>
                <strong>Lần theo manh mối</strong>
                <p>Trả lời và xem ID3 thu hẹp ứng viên.</p>
              </div>
            </li>
          </ol>
          <div className="briefing-footer">
            <Lightbulb size={18} />
            <p>Không cần biết Machine Learning để bắt đầu.</p>
          </div>
        </Card>
      </div>
      {session && (
        <Card className="resume-card">
          <div>
            <span className="eyebrow">HỒ SƠ CỦA BẠN</span>
            <h2>
              {sessionStatistics(session).finished
                ? 'Báo cáo đã sẵn sàng.'
                : `Bạn đang ở vòng ${session.round.number}/${ROUNDS_PER_SESSION}.`}
            </h2>
          </div>
          <Button asChild variant="outline">
            <a href={`#${sessionStatistics(session).finished ? '/results' : '/game'}`}>
              {sessionStatistics(session).finished ? 'Xem kết quả' : 'Tiếp tục hồ sơ'}{' '}
              <ArrowRight />
            </a>
          </Button>
        </Card>
      )}
      <div className="stats-strip">
        <div>
          <span className="stat-icon">
            <Target />
          </span>
          <strong>{total}</strong>
          <span>đối tượng để khám phá</span>
        </div>
        <div>
          <span className="stat-icon">
            <ScanSearch />
          </span>
          <strong>{gameDatasets.length}</strong>
          <span>lĩnh vực khác nhau</span>
        </div>
        <div>
          <span className="stat-icon">
            <GitBranch />
          </span>
          <strong>{ROUNDS_PER_SESSION}</strong>
          <span>vòng trong mỗi hồ sơ</span>
        </div>
      </div>
      <div className="section-heading">
        <div>
          <span className="eyebrow">BẮT ĐẦU TỪ SỰ TÒ MÒ</span>
          <h2>Chọn thế giới của bạn</h2>
        </div>
        <Button asChild variant="ghost">
          <a href="#/worlds">
            Xem tất cả lĩnh vực <ArrowRight />
          </a>
        </Button>
      </div>
      <WorldCards featured />
      <Card className="learning-note">
        <GitBranch size={23} />
        <div>
          <h3>Đằng sau mỗi câu hỏi là một phép tính.</h3>
          <p>
            ID3 dùng Information Gain để chọn thuộc tính. Bạn có thể xem Entropy, Gain và ứng viên
            ngay trong lúc chơi.
          </p>
        </div>
        <a href="#/guide" aria-label="Đọc về thuật toán ID3">
          <ArrowUpRight size={22} />
        </a>
      </Card>
    </>
  );
}
