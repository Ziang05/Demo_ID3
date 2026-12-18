import { Component, Suspense, lazy, useEffect, useRef, type ReactNode } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { AlertCircle, ArrowRight, BookOpen, X } from 'lucide-react';
import { AppShell } from '../components/layout/app-shell.tsx';
import { Home } from '../features/game/home.tsx';
import {
  DifficultySelection,
  EmptyState,
  WorldSelection,
} from '../features/game/world-selection.tsx';
import { GameArena } from '../features/game/game-arena.tsx';
import { ResultsScreen } from '../features/results/results-screen.tsx';
import { useGameStore } from '../stores/game-store.ts';
import { useRoute } from './router.ts';
import { Button } from '../components/ui/button.tsx';
import { Card } from '../components/ui/card.tsx';

const TrainingLab = lazy(() => import('../features/training-lab/training-lab.tsx'));
const DatasetExplorer = lazy(() => import('../features/dataset/dataset-explorer.tsx'));
const TreeViewer = lazy(() => import('../features/decision-tree/tree-viewer.tsx'));
const HumanDetective = lazy(() =>
  import('../features/game/expansion.tsx').then((m) => ({ default: m.HumanDetective })),
);
const AlgorithmChallenge = lazy(() =>
  import('../features/game/expansion.tsx').then((m) => ({ default: m.AlgorithmChallenge })),
);
const Campaign = lazy(() =>
  import('../features/game/expansion.tsx').then((m) => ({ default: m.Campaign })),
);

function Guide() {
  return (
    <>
      <div className="page-heading">
        <span className="eyebrow">SỔ TAY THÁM TỬ</span>
        <h1>Tò mò là đủ để bắt đầu.</h1>
        <p>Hiểu cách chơi và những gì ID3 thực sự đang làm.</p>
      </div>
      <div className="guide-grid">
        <Card>
          <BookOpen className="text-primary mb-5" />
          <h2 className="section-title">Một bí mật, ba vòng chơi</h2>
          <ol className="guide-steps">
            <li>Chọn lĩnh vực và độ khó. Cấp độ chỉ mở khi đủ đối tượng.</li>
            <li>
              Mỗi vòng hiển thị một tập đối tượng ngẫu nhiên. Hãy chọn thầm một đối tượng trong danh
              sách, xem đặc điểm để trả lời theo đúng quy ước.
            </li>
            <li>
              Bấm “Tôi đã chọn xong”, trả lời từng câu hỏi. Bạn có thể quay lại câu trước khi chưa
              xác nhận kết quả.
            </li>
            <li>
              Khi đến nút lá, ID3 đưa ra dự đoán. Hãy xác nhận đúng hoặc chưa đúng, rồi sang vòng
              tiếp theo.
            </li>
            <li>Hoàn thành ba vòng để xem báo cáo; có thể chơi lại hoặc đổi lĩnh vực.</li>
          </ol>
          <Button asChild>
            <a href="#/worlds">
              Mở hồ sơ đầu tiên <ArrowRight />
            </a>
          </Button>
        </Card>
        <div className="guide-side">
          <Card>
            <span className="eyebrow">TRAINING → PREDICTION</span>
            <h2 className="section-title">Huấn luyện trước, suy luận sau.</h2>
            <p>
              Trước mỗi vòng, ID3 xây toàn bộ cây từ dataset. Entropy đo độ bất định của các nhãn;
              Information Gain đo mức giảm bất định sau một phép chia.
            </p>
            <p>
              ID3 chọn thuộc tính có Gain lớn nhất tại mỗi nút. Nếu hòa, chọn theo thứ tự schema.
              Câu trả lời của bạn sau đó chỉ đi theo nhánh của cây này, không huấn luyện lại.
            </p>
            <p>
              Các số Entropy, Gain và số ứng viên trong phòng suy luận lấy từ kết quả tính thực của
              engine.
            </p>
          </Card>
          <Card>
            <h2 className="section-title">Những điều cần biết</h2>
            <p>
              ID3 là thuật toán greedy, không bảo đảm cây tối ưu toàn cục. Cùng vector khác nhãn là
              giới hạn thông tin của schema; các ví dụ đó đã được tách khỏi gameplay.
            </p>
            <p>
              Các dataset do dự án tự biên soạn và còn cần kiểm chứng từng ô. Hãy chơi theo quy ước
              được ghi trong vòng. Kết quả trên dataset huấn luyện không chứng minh khả năng tổng
              quát hóa.
            </p>
            <p>
              Phiên chơi được giữ trong bộ nhớ riêng của tab. Tải lại trang hoặc đóng tab sẽ kết
              thúc phiên.
            </p>
          </Card>
        </div>
      </div>
    </>
  );
}

function RouteScreen({ path }: { path: string }) {
  if (path === '/') return <Home />;
  if (path === '/worlds') return <WorldSelection />;
  const world = /^\/worlds\/([a-z-]+)\/difficulty$/.exec(path);
  if (world?.[1]) return <DifficultySelection key={world[1]} domainId={world[1]} />;
  if (path === '/game') return <GameArena />;
  if (path === '/results') return <ResultsScreen />;
  if (path === '/guide') return <Guide />;
  if (path === '/lab') return <TrainingLab />;
  if (path === '/datasets') return <DatasetExplorer />;
  if (path === '/tree') return <TreeViewer />;
  if (path === '/human') return <HumanDetective />;
  if (path === '/challenge') return <AlgorithmChallenge />;
  if (path === '/campaign') return <Campaign />;
  return (
    <EmptyState
      title="Chưa tìm thấy trang này"
      description="Đường dẫn không hợp lệ. Bạn có thể quay về danh sách lĩnh vực để tiếp tục."
    />
  );
}

export function App() {
  const path = useRoute();
  const previousPath = useRef(path);
  const error = useGameStore((s) => s.error);
  const clearError = useGameStore((s) => s.clearError);
  useEffect(() => {
    document.title = `${path === '/game' ? 'Phòng suy luận' : path === '/results' ? 'Báo cáo hồ sơ' : 'Khám phá & suy luận'} | ID3 Detective`;
    if (previousPath.current !== path)
      document.getElementById('main-content')?.focus({ preventScroll: true });
    previousPath.current = path;
    window.scrollTo(0, 0);
  }, [path]);
  return (
    <MotionConfig reducedMotion="user">
      <AppShell path={path}>
        {error && (
          <div className="error-banner" role="alert">
            <AlertCircle size={19} />
            <span>{error}</span>
            <Button
              variant="ghost"
              size="icon"
              onClick={clearError}
              aria-label="Đóng thông báo lỗi"
            >
              <X />
            </Button>
          </div>
        )}
        <AnimatePresence mode="wait">
          <motion.div
            key={path}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
          >
            <Suspense fallback={<Card role="status">Đang mở không gian phân tích…</Card>}>
              <RouteScreen path={path} />
            </Suspense>
          </motion.div>
        </AnimatePresence>
      </AppShell>
    </MotionConfig>
  );
}

export class AppErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed)
      return (
        <main className="fatal-error">
          <AlertCircle size={36} />
          <h1>Không thể tiếp tục hồ sơ</h1>
          <p>Hãy khởi tạo phiên mới để thử lại.</p>
          <Button
            onClick={() => {
              useGameStore.getState().reset();
              window.location.hash = '/worlds';
              this.setState({ failed: false });
            }}
          >
            Về danh sách lĩnh vực
          </Button>
        </main>
      );
    return this.props.children;
  }
}
