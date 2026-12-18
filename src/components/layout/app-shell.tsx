import type { ReactNode } from 'react';
import {
  BookOpen,
  ChevronRight,
  Compass,
  Fingerprint,
  Home,
  ShieldCheck,
  ArrowUpRight,
  FlaskConical,
  Database,
  GitBranch,
  ScanSearch,
} from 'lucide-react';
import { cn } from '../../lib/utils.ts';
import { useGameStore } from '../../stores/game-store.ts';
import { sessionStatistics } from '../../core/game/session.ts';
import { Button } from '../ui/button.tsx';

export function AppShell({ path, children }: { path: string; children: ReactNode }) {
  const session = useGameStore((s) => s.session);
  const nav = [
    { href: '/', label: 'Tổng quan', icon: Home },
    { href: '/worlds', label: 'Khám phá lĩnh vực', icon: Compass },
    { href: '/human', label: 'Human Detective', icon: ScanSearch },
    { href: '/challenge', label: 'Algorithm Challenge', icon: GitBranch },
    { href: '/campaign', label: 'Campaign & thống kê', icon: Compass },
    { href: '/lab', label: 'Training Lab', icon: FlaskConical },
    { href: '/tree', label: 'Cây quyết định', icon: GitBranch },
    { href: '/datasets', label: 'Dataset Explorer', icon: Database },
    { href: '/guide', label: 'Cách chơi & ID3', icon: BookOpen },
  ];
  const title =
    path === '/'
      ? 'Tổng quan'
      : path === '/game'
        ? 'Phòng suy luận'
        : path === '/results'
          ? 'Báo cáo hồ sơ'
          : path === '/guide'
            ? 'Sổ tay thám tử'
            : path === '/lab'
              ? 'Training Lab'
              : path === '/tree'
                ? 'Cây quyết định'
                : path === '/datasets'
                  ? 'Dataset Explorer'
                  : 'Khám phá lĩnh vực';
  return (
    <div className="app-shell">
      <a
        className="skip-link"
        tabIndex={0}
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById('main-content')?.focus();
        }}
      >
        Đến nội dung chính
      </a>
      <aside className="sidebar">
        <a className="brand" href="#/" aria-label="ID3 Detective — Trang chủ">
          <span className="brand-symbol">
            <Fingerprint size={27} />
          </span>
          <span>
            ID3<span className="brand-light"> Detective</span>
            <small>THINK. QUESTION. DISCOVER.</small>
          </span>
        </a>
        <div className="sidebar-caption">KHÔNG GIAN SUY LUẬN</div>
        <nav aria-label="Điều hướng chính">
          {nav.map((item) => (
            <a
              key={item.href}
              href={`#${item.href}`}
              aria-current={
                (item.href === '/' ? path === '/' : path.startsWith(item.href)) ? 'page' : undefined
              }
              className={cn(
                'nav-item',
                (item.href === '/' ? path === '/' : path.startsWith(item.href)) && 'active',
              )}
            >
              <item.icon size={18} />
              <span>{item.label}</span>
            </a>
          ))}
        </nav>
        {session && (
          <a
            href={`#${sessionStatistics(session).finished ? '/results' : '/game'}`}
            className="session-link"
          >
            <span className="status-dot" />
            Hồ sơ hiện tại
            <ArrowUpRight size={16} />
          </a>
        )}
        <div className="sidebar-bottom">
          <ShieldCheck size={20} />
          <strong>Phiên chơi của riêng bạn</strong>
          <p>
            Không tài khoản. Không phòng chờ.
            <br />
            Sẵn sàng khi bạn sẵn sàng.
          </p>
          <span className="version">ID3 · HỌC QUA TRÒ CHƠI</span>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="breadcrumb">
            <Fingerprint size={17} />
            <span>Không gian thám tử</span>
            <ChevronRight size={14} />
            <strong>{path === '/human' ? 'Human Detective' : path === '/challenge' ? 'Algorithm Challenge' : path === '/campaign' ? 'Campaign & thống kê' : title}</strong>
          </div>
          <span className="local-status">
            <span className="status-dot" />
            Xử lý trên thiết bị
          </span>
        </header>
        <main id="main-content" tabIndex={-1} className="main-content">
          {children}
        </main>
        <footer className="footer">
          <span>
            ID3 Detective <span className="footer-dash">/</span> Học cách máy tính suy luận.
          </span>
          <Button asChild variant="ghost" size="sm">
            <a href="#/guide">
              Sổ tay thám tử <ArrowUpRight />
            </a>
          </Button>
        </footer>
      </div>
    </div>
  );
}
