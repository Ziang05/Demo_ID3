import { ArrowRight, Layers3, LockKeyhole } from 'lucide-react';
import { useState } from 'react';
import { gameDatasets } from '../../data/game/index.ts';
import { availableDifficulties, type DifficultyId } from '../../core/game/session.ts';
import { useGameStore } from '../../stores/game-store.ts';
import { navigate } from '../../app/router.ts';
import { Button } from '../../components/ui/button.tsx';
import { Card } from '../../components/ui/card.tsx';
import { worldPresentation } from './worlds.ts';
import { cn } from '../../lib/utils.ts';

export function WorldCards({ featured = false }: { featured?: boolean }) {
  const worlds = featured ? gameDatasets.slice(0, 3) : gameDatasets;
  return (
    <div className="world-grid">
      {worlds.map((dataset) => {
        const world = worldPresentation[dataset.domain.id]!;
        return (
          <a
            key={dataset.domain.id}
            href={`#/worlds/${dataset.domain.id}/difficulty`}
            className={cn('world-card', world.tone)}
          >
            <div className="world-card-top">
              <span className="world-icon" style={{ color: world.color }}>
                <world.icon size={29} strokeWidth={1.5} />
              </span>
              <ArrowRight size={19} className="world-arrow" />
            </div>
            <span className="eyebrow world-english">{dataset.domain.name}</span>
            <h3>{world.title}</h3>
            <p>{world.subtitle}</p>
            <div className="world-meta">
              <span>{dataset.samples.length} đối tượng</span>
              <span>{dataset.features.length} thuộc tính</span>
            </div>
          </a>
        );
      })}
    </div>
  );
}

export function WorldSelection() {
  return (
    <>
      <div className="page-heading">
        <span className="eyebrow">BƯỚC 01 / CHỌN LĨNH VỰC</span>
        <h1>Hôm nay, bạn khám phá gì?</h1>
        <p>Mỗi thế giới là một bộ manh mối mới. Chọn nơi bắt đầu hồ sơ của bạn.</p>
      </div>
      <WorldCards />
      <p className="data-note">
        {gameDatasets.reduce((total, dataset) => total + dataset.samples.length, 0)} đối tượng dành cho gameplay · Cả sáu lĩnh vực hỗ trợ Master 32 đối tượng.
      </p>
    </>
  );
}

export function DifficultySelection({ domainId }: { domainId: string }) {
  const dataset = gameDatasets.find((d) => d.domain.id === domainId);
  const [selected, setSelected] = useState<DifficultyId>('rookie');
  const start = useGameStore((s) => s.start);
  const session = useGameStore((s) => s.session);
  if (!dataset)
    return (
      <EmptyState
        title="Không tìm thấy lĩnh vực"
        description="Đường dẫn này không trỏ đến một bộ dữ liệu gameplay."
      />
    );
  const world = worldPresentation[domainId]!;
  return (
    <>
      <a href="#/worlds" className="back-link">
        ← Tất cả lĩnh vực
      </a>
      <div className="page-heading">
        <span className="eyebrow">BƯỚC 02 / CHỌN ĐỘ KHÓ</span>
        <h1>{world.title}</h1>
        <p>{dataset.samples.length} đối tượng đang chờ bạn. Hãy chọn độ thử thách phù hợp.</p>
      </div>
      <div className="difficulty-grid">
        {availableDifficulties(dataset).map((d, i) => (
          <button
            type="button"
            key={d.id}
            disabled={!d.available}
            aria-pressed={selected === d.id}
            className={cn('difficulty-card', selected === d.id && 'selected')}
            onClick={() => setSelected(d.id)}
          >
            <div className="difficulty-top">
              <span>{String(i + 1).padStart(2, '0')}</span>
              {!d.available ? (
                <LockKeyhole size={18} />
              ) : (
                <div className="difficulty-level">
                  {Array.from({ length: i + 1 }, (_, n) => (
                    <i key={n} />
                  ))}
                </div>
              )}
            </div>
            <h2>{d.label}</h2>
            <div className="difficulty-count">
              {d.size}
              <span> đối tượng / vòng</span>
            </div>
            <p>
              {d.available
                ? d.description
                : `Cần ${d.size} đối tượng; lĩnh vực hiện có ${dataset.samples.length}.`}
            </p>
          </button>
        ))}
      </div>
      <Card className="start-brief">
        <span className="brief-symbol">
          <Layers3 />
        </span>
        <div>
          <h2>Một hồ sơ, ba vòng suy luận.</h2>
          <p>
            Mỗi vòng chọn ngẫu nhiên một tập đối tượng và huấn luyện cây ID3 riêng. Số câu hỏi phụ
            thuộc cây thực tế.
          </p>
          {session && (
            <p className="text-warning">
              Bắt đầu hồ sơ mới sẽ thay phiên chơi hiện tại trong tab này.
            </p>
          )}
        </div>
        <Button
          onClick={() => {
            if (start(domainId, selected)) navigate('/game');
          }}
        >
          Bắt đầu hồ sơ <ArrowRight />
        </Button>
      </Card>
      <p className="data-note">
        Mẹo: hãy nghĩ đến một đối tượng có trong danh sách của vòng, rồi trả lời theo đặc điểm đã
        ghi.
      </p>
    </>
  );
}

export function EmptyState({
  title = 'Chưa có hồ sơ đang chơi',
  description = 'Chọn một lĩnh vực để bắt đầu hành trình suy luận.',
}: {
  title?: string;
  description?: string;
}) {
  return (
    <Card className="empty-state">
      <Layers3 size={38} />
      <h1>{title}</h1>
      <p>{description}</p>
      <Button asChild>
        <a href="#/worlds">
          Chọn lĩnh vực <ArrowRight />
        </a>
      </Button>
    </Card>
  );
}
