import React, { useState } from 'react';
import {
  BookOpen,
  CheckSquare,
  Compass,
  Leaf,
  Lock,
  Moon,
  Search,
  Sparkles,
  Sun,
  Utensils,
  X,
} from 'lucide-react';
import { useAdminAuth } from '../hooks/useAdminAuth';
import { useReaderPrefs, useScrollDirection } from '../hooks/useReaderPrefs';
import { PWAInstallButton } from './PwaControls';

export type AppRoute =
  | '/'
  | '/thuc-pham'
  | '/duoc-thao-uc'
  | '/phac-do'
  | '/trac-nghiem'
  | '/admin'
  | `/bai-viet/${string}`;

const NAV_ITEMS: Array<{ path: AppRoute; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }> = [
  { path: '/', label: 'Trang chủ', shortLabel: 'Trang chủ', icon: BookOpen },
  { path: '/thuc-pham', label: 'Thực phẩm', shortLabel: 'Thực phẩm', icon: Utensils },
  { path: '/duoc-thao-uc', label: 'Dược thảo', shortLabel: 'Dược thảo', icon: Leaf },
  { path: '/phac-do', label: 'Phác đồ', shortLabel: 'Phác đồ', icon: CheckSquare },
  { path: '/trac-nghiem', label: 'Trắc nghiệm', shortLabel: 'Âm–Dương', icon: Compass },
];

export function TopHeader({
  currentPath,
  onNavigate,
  onOpenSearch,
  onPrefetchRoute,
}: {
  currentPath: string;
  onNavigate: (path: string) => void;
  onOpenSearch?: () => void;
  onPrefetchRoute?: (path: string) => void;
}) {
  const { isAuthenticated, openAdminModal } = useAdminAuth();
  const { warmNight, toggleWarmNight } = useReaderPrefs();

  const handleAdminClick = () => {
    if (isAuthenticated) {
      onNavigate('/admin');
    } else {
      openAdminModal(() => onNavigate('/admin'));
    }
  };

  return (
    <header className="sticky top-0 z-30 h-14 md:h-16 bg-[#F8F6F1]/95 backdrop-blur-md border-b border-[#E2DDD2]">
      <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="font-serif text-xl font-bold tracking-tight text-[#1A4731] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A4731]"
        >
          chualanh.net
        </a>

        {/* Zone 2: 5 concise single-line text links */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden md:flex items-center gap-6 lg:gap-7 text-sm font-medium text-[#57534A]"
        >
          {NAV_ITEMS.map((item) => {
            const active =
              item.path === '/'
                ? currentPath === '/' || currentPath.startsWith('/bai-viet/')
                : currentPath.startsWith(item.path);
            return (
              <a
                key={item.path}
                href={item.path}
                onMouseEnter={() => onPrefetchRoute?.(item.path)}
                onFocus={() => onPrefetchRoute?.(item.path)}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.path);
                }}
                aria-current={active ? 'page' : undefined}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  active
                    ? 'text-[#1A4731] border-[#1A4731] font-semibold'
                    : 'border-transparent hover:text-[#1C1B18]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Compact reader utilities + 1 primary Admin CTA */}
        <div className="shrink-0 flex items-center gap-1.5 sm:gap-2">
          {onOpenSearch && (
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Tìm kiếm nhanh (Ctrl+K)"
              data-testid="header-search-btn"
              className="min-h-[40px] min-w-[40px] sm:px-2.5 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E2DDD2] bg-white text-[#57534A] hover:text-[#1A4731] hover:border-[#1A4731]/50 transition-colors"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
              <span className="hidden lg:inline font-mono text-[11px]">⌘K</span>
            </button>
          )}
          <button
            type="button"
            onClick={toggleWarmNight}
            aria-label={warmNight ? 'Tắt Chế độ Đọc Đêm Ấm' : 'Bật Chế độ Đọc Đêm Ấm'}
            aria-pressed={warmNight}
            data-testid="warm-night-toggle"
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-[#E2DDD2] bg-white text-[#57534A] hover:text-[#1A4731] hover:border-[#1A4731]/50 transition-colors"
          >
            {warmNight ? (
              <Sun className="w-4 h-4 text-[#D9A75A]" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
          <PWAInstallButton variant="header" />
          <button
            type="button"
            onClick={handleAdminClick}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 sm:px-4 py-2 rounded-lg bg-[#1A4731] text-white text-xs sm:text-sm font-medium hover:bg-[#133524] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A4731]"
          >
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isAuthenticated ? 'Bảng Quản trị' : 'Quản trị'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}

export function MobileBottomNav({
  currentPath,
  onNavigate,
}: {
  currentPath: string;
  onNavigate: (path: string) => void;
}) {
  const scrollDir = useScrollDirection();

  return (
    <nav
      aria-label="Thanh điều hướng di động"
      className={`md:hidden fixed bottom-0 left-0 right-0 z-40 h-[56px] pb-safe bg-[#F8F6F1]/95 backdrop-blur-md border-t border-[#E2DDD2] transition-transform duration-200 ${
        scrollDir === 'down' ? 'translate-y-full' : 'translate-y-0'
      }`}
    >
      <div className="grid grid-cols-5 h-full max-w-md mx-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            item.path === '/'
              ? currentPath === '/' || currentPath.startsWith('/bai-viet/')
              : currentPath.startsWith(item.path);
          return (
            <button
              key={item.path}
              type="button"
              onClick={() => onNavigate(item.path)}
              aria-current={active ? 'page' : undefined}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                active ? 'text-[#1A4731] font-semibold' : 'text-[#57534A]'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span className="text-[10px] leading-tight whitespace-nowrap">{item.shortLabel}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export function SiteFooter({ onNavigate }: { onNavigate: (path: string) => void }) {
  return (
    <footer className="mt-16 pb-20 md:pb-12 border-t border-[#E2DDD2] bg-[#F3F0E8]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div className="space-y-3">
          <p className="font-serif text-lg font-bold text-[#1A4731]">chualanh.net</p>
          <p className="text-sm leading-relaxed text-[#57534A]">
            Thư viện tri thức độc lập của <strong>Ban Biên Tập chualanh.net</strong> về thực dưỡng
            hiện đại, nhịp sinh học thuận tự nhiên và hồ sơ an toàn dược thảo Úc.
          </p>
          <div className="pt-1">
            <PWAInstallButton variant="footer" />
          </div>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-semibold text-[#1C1B18]">Chuyên mục chính</p>
          <div className="flex flex-col items-start gap-2 text-sm text-[#57534A]">
            <button
              type="button"
              onClick={() => onNavigate('/thuc-pham')}
              className="text-left hover:text-[#1A4731] transition-colors"
            >
              Tra cứu Thực phẩm Câu 3 &amp; Câu 5
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/duoc-thao-uc')}
              className="text-left hover:text-[#1A4731] transition-colors"
            >
              Hồ sơ Dược thảo Úc tham khảo
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/phac-do')}
              className="text-left hover:text-[#1A4731] transition-colors"
            >
              Phác đồ 7 bước &amp; Checklist thói quen
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/trac-nghiem')}
              className="text-left hover:text-[#1A4731] transition-colors"
            >
              Trắc nghiệm bữa ăn Âm – Dương 30 giây
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-semibold text-[#1C1B18]">Minh bạch &amp; Pháp lý YMYL</p>
          <div className="flex flex-col items-start gap-2 text-sm text-[#57534A]">
            <button
              type="button"
              onClick={() => onNavigate('/gioi-thieu')}
              className="text-left hover:text-[#1A4731] transition-colors"
            >
              Giới thiệu Ban Biên Tập
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/quy-trinh-bien-tap')}
              className="text-left hover:text-[#1A4731] transition-colors"
            >
              Quy trình Biên tập &amp; Kiểm duyệt
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/chinh-sach-rieng-tu')}
              className="text-left hover:text-[#1A4731] transition-colors"
            >
              Chính sách Riêng tư
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/mien-tru-trach-nhiem')}
              className="text-left hover:text-[#1A4731] transition-colors"
            >
              Miễn trừ Trách nhiệm YMYL
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/lien-he')}
              className="text-left hover:text-[#1A4731] transition-colors"
            >
              Liên hệ &amp; Góp ý hiệu đính
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-semibold text-[#1C1B18]">Chuẩn SEO &amp; Tri thức AI (GEO)</p>
          <div className="flex flex-col items-start gap-2 text-sm text-[#57534A]">
            <a href="/llms.txt" className="hover:text-[#1A4731] transition-colors">
              Bản đồ tri thức /llms.txt
            </a>
            <a href="/llms-full.txt" className="hover:text-[#1A4731] transition-colors">
              Toàn văn tri thức /llms-full.txt
            </a>
            <a href="/sitemap.xml" className="hover:text-[#1A4731] transition-colors">
              Sơ đồ trang /sitemap.xml
            </a>
            <a href="/robots.txt" className="hover:text-[#1A4731] transition-colors">
              Chính sách thu thập /robots.txt
            </a>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 border-t border-[#E2DDD2] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#57534A]">
        <span>© 2026 Ban Biên Tập chualanh.net. Xuất bản độc lập theo chuẩn minh bạch YMYL.</span>
        <span>Nội dung giáo dục tham khảo — Không thay thế chẩn đoán y khoa.</span>
      </div>
    </footer>
  );
}

export function AdminLoginModal() {
  const { isModalOpen, closeAdminModal, authStatus, loginWithToken, setupInitialToken } =
    useAdminAuth();
  const [tokenInput, setTokenInput] = useState('');
  const [confirmInput, setConfirmInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isModalOpen) return null;

  const isFirstRunSetup = authStatus?.mode === 'needs_setup';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!tokenInput.trim()) {
      setError('Vui lòng nhập mã Quản trị (ADMIN_TOKEN).');
      return;
    }

    if (isFirstRunSetup) {
      if (tokenInput.trim().length < 8) {
        setError('Mã Quản trị cần tối thiểu 8 ký tự.');
        return;
      }
      if (tokenInput.trim() !== confirmInput.trim()) {
        setError('Xác nhận mã Quản trị chưa khớp.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (isFirstRunSetup) {
        await setupInitialToken(tokenInput);
      } else {
        await loginWithToken(tokenInput);
      }
      setTokenInput('');
      setConfirmInput('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xác thực thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C1B18]/50 backdrop-blur-sm"
    >
      <div className="w-full max-w-md bg-white border border-[#E2DDD2] rounded-2xl p-6 sm:p-8 shadow-xl space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 id="admin-modal-title" className="font-serif text-2xl font-semibold text-[#1C1B18]">
              {isFirstRunSetup ? 'Khởi tạo Quản trị (Admin)' : 'Quản trị (Admin)'}
            </h2>
            <p className="text-sm text-[#57534A]">
              {isFirstRunSetup
                ? 'Chưa có ADMIN_TOKEN trong biến môi trường. Đặt mã quản trị lần đầu để mở khóa CMS, Phễu Đại Dương Sâu và AI Content Studio.'
                : 'Nhập mã ADMIN_TOKEN để xác thực quyền biên tập, tải ảnh R2 và quản trị Phễu.'}
            </p>
          </div>
          <button
            type="button"
            onClick={closeAdminModal}
            aria-label="Đóng hộp thoại Quản trị"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#57534A] hover:bg-[#EFECE4] transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="admin-token-input" className="block text-sm font-medium text-[#1C1B18]">
              {isFirstRunSetup ? 'Tạo mã ADMIN_TOKEN (tối thiểu 8 ký tự)' : 'Mã ADMIN_TOKEN'}
            </label>
            <input
              id="admin-token-input"
              type="password"
              autoFocus
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="Nhập mã xác thực quản trị..."
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm text-[#1C1B18] focus:outline-none focus:border-[#1A4731]"
            />
          </div>

          {isFirstRunSetup && (
            <div className="space-y-1.5">
              <label
                htmlFor="admin-token-confirm"
                className="block text-sm font-medium text-[#1C1B18]"
              >
                Xác nhận lại mã ADMIN_TOKEN
              </label>
              <input
                id="admin-token-confirm"
                type="password"
                value={confirmInput}
                onChange={(e) => setConfirmInput(e.target.value)}
                placeholder="Nhập lại mã quản trị..."
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm text-[#1C1B18] focus:outline-none focus:border-[#1A4731]"
              />
            </div>
          )}

          {error && (
            <p role="alert" className="text-sm text-[#9F2B2B] bg-[#FDF4F4] border border-[#E5B8B8] rounded-lg px-3.5 py-2.5">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={closeAdminModal}
              className="min-h-[44px] px-4 py-2 rounded-lg text-sm font-medium text-[#57534A] hover:bg-[#EFECE4] transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#1A4731] text-white text-sm font-semibold hover:bg-[#133524] disabled:opacity-60 transition-colors"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>
                {submitting
                  ? 'Đang xác thực...'
                  : isFirstRunSetup
                  ? 'Thiết lập & Mở CMS'
                  : 'Mở khóa CMS'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
