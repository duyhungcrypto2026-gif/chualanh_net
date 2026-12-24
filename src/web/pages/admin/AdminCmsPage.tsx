import React, { useEffect, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  Bot,
  FileText,
  GitBranch,
  Globe,
  Image as ImageIcon,
  LayoutDashboard,
  Leaf,
  Lock,
  LogOut,
  Menu,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react';
import { useAdminAuth } from '../../hooks/useAdminAuth';
import { apiClient, ApiUnauthorizedError, type AdminDashboardResponse } from '../../services/api';
import { AdminFunnelPanel } from './AdminFunnelPanel';
import { AdminAiStudioPanel } from './AdminAiStudioPanel';
import { AdminContentFactoryPanel } from './AdminContentFactoryPanel';
import {
  AdminContentPanel,
  AdminMediaR2Panel,
  AdminSeoGeoPanel,
} from './AdminContentAndMediaPanels';
import {
  AdminFoodsPanel,
  AdminHerbsPanel,
  AdminKnowledgeAndProtocolsPanel,
} from './AdminCatalogPanels';
import { AdminGlossaryDiagramsPanel } from './AdminGlossaryDiagramsPanel';

export type AdminSection =
  | 'dashboard'
  | 'content-factory'
  | 'articles'
  | 'foods'
  | 'herbs'
  | 'knowledge'
  | 'glossary'
  | 'funnel'
  | 'seo-geo'
  | 'ai-studio'
  | 'media';

const SIDEBAR_ITEMS: Array<{
  id: AdminSection;
  path: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', path: '/admin', label: 'Tổng quan', icon: LayoutDashboard },
  {
    id: 'content-factory',
    path: '/admin/content-factory',
    label: 'Nhà máy bài tự động',
    icon: Bot,
  },
  { id: 'articles', path: '/admin/articles', label: 'Bài viết CMS', icon: FileText },
  { id: 'foods', path: '/admin/foods', label: 'Thực phẩm Câu 3/5', icon: Utensils },
  { id: 'herbs', path: '/admin/herbs', label: 'Dược thảo Úc', icon: Leaf },
  { id: 'knowledge', path: '/admin/knowledge', label: 'Tri thức & Phác đồ', icon: BookOpen },
  { id: 'glossary', path: '/admin/glossary', label: 'Từ điển & Sơ đồ', icon: BookMarked },
  { id: 'funnel', path: '/admin/funnel', label: 'Phễu Đại Dương Sâu', icon: GitBranch },
  { id: 'seo-geo', path: '/admin/seo-geo', label: 'SEO/GEO & Cache', icon: Globe },
  { id: 'ai-studio', path: '/admin/ai-studio', label: 'AI Content Studio', icon: Sparkles },
  { id: 'media', path: '/admin/media', label: 'Thư viện R2', icon: ImageIcon },
];

export function AdminCmsPage({
  initialSection = 'dashboard',
  onNavigate,
  onDataMutated,
}: {
  initialSection?: AdminSection;
  onNavigate: (path: string) => void;
  onDataMutated: () => void;
}) {
  const { adminToken, isAuthenticated, openAdminModal, logout, handleUnauthorized } = useAdminAuth();
  const [activeSection, setActiveSection] = useState<AdminSection>(initialSection);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [dashboard, setDashboard] = useState<AdminDashboardResponse | null>(null);

  useEffect(() => {
    setActiveSection(initialSection);
  }, [initialSection]);

  useEffect(() => {
    if (!adminToken || activeSection !== 'dashboard') return;
    apiClient
      .getAdminDashboard(adminToken)
      .then((data) => setDashboard(data))
      .catch((err) => {
        if (err instanceof ApiUnauthorizedError) handleUnauthorized();
      });
  }, [adminToken, activeSection, handleUnauthorized]);

  const handleSelectSection = (item: (typeof SIDEBAR_ITEMS)[number]) => {
    setActiveSection(item.id);
    setDrawerOpen(false);
    onNavigate(item.path);
  };

  if (!isAuthenticated || !adminToken) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 pt-16 text-center space-y-5">
        <div className="w-12 h-12 rounded-2xl bg-[#EFECE4] border border-[#E2DDD2] flex items-center justify-center mx-auto">
          <Lock className="w-5 h-5 text-[#1A4731]" aria-hidden="true" />
        </div>
        <h1 className="font-serif text-3xl font-semibold text-[#1C1B18]">
          Khu vực Quản trị (Admin CMS)
        </h1>
        <p className="text-sm leading-relaxed text-[#57534A]">
          Toàn bộ thao tác biên tập, cấu hình Phễu Đại Dương Sâu, tải ảnh R2 và chạy AI Content
          Factory đều được bảo vệ bằng <code>Authorization: Bearer &lt;ADMIN_TOKEN&gt;</code>.
        </p>
        <button
          type="button"
          onClick={() => openAdminModal()}
          className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#1A4731] text-white text-sm font-semibold hover:bg-[#133524]"
        >
          <span>Mở hộp thoại xác thực Quản trị</span>
        </button>
      </div>
    );
  }

  const currentMeta = SIDEBAR_ITEMS.find((s) => s.id === activeSection) || SIDEBAR_ITEMS[0];

  const renderSidebarLinks = () => (
    <nav aria-label="Điều hướng phân hệ Quản trị" className="space-y-1">
      {SIDEBAR_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = activeSection === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleSelectSection(item)}
            aria-current={active ? 'page' : undefined}
            className={`w-full min-h-[42px] flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors text-left whitespace-nowrap ${
              active
                ? 'bg-[#1A4731] text-white font-semibold'
                : 'text-[#57534A] hover:text-[#1C1B18] hover:bg-[#EFECE4]'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8">
      {/* Contextual Top Bar */}
      <div className="flex items-center justify-between gap-4 border-b border-[#E2DDD2] pb-4 mb-6">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Mở danh mục quản trị"
            className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-[#D8D1C2] bg-white text-[#1C1B18]"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <p className="text-xs text-[#57534A] truncate">
              Quản trị chualanh.net · {currentMeta.label}
            </p>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1B18] truncate">
              Trung tâm Quản trị CMS &amp; AI Factory
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={logout}
          className="min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#D8D1C2] text-xs sm:text-sm font-medium text-[#57534A] hover:text-[#1C1B18] hover:bg-[#EFECE4] whitespace-nowrap shrink-0"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>Khóa phiên</span>
        </button>
      </div>

      {/* Mobile Drawer Sidebar */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#1C1B18]/40"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-[#F8F6F1] border-r border-[#E2DDD2] p-5 flex flex-col justify-between overflow-y-auto">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#E2DDD2] pb-3">
                <span className="font-serif text-lg font-semibold text-[#1C1B18]">
                  Danh mục CMS
                </span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Đóng danh mục quản trị"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#57534A]"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
              {renderSidebarLinks()}
            </div>
            <p className="text-xs text-[#57534A] pt-6">Ban Biên Tập chualanh.net</p>
          </aside>
        </div>
      )}

      {/* Desktop 240px Sidebar + Fluid Main Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="hidden lg:block lg:col-span-3 xl:col-span-3 bg-white border border-[#E2DDD2] rounded-xl p-3 sticky top-20">
          {renderSidebarLinks()}
        </aside>

        <div className="lg:col-span-9 min-w-0">
          {activeSection === 'dashboard' && dashboard && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    label: 'Bài viết đã xuất bản',
                    value: dashboard.counts.articlesPublished,
                    sub: `${dashboard.counts.articlesReview} chờ duyệt · ${dashboard.counts.articlesDraft ?? 0} nháp`,
                  },
                  {
                    label: 'Lượt nhấp Phễu /go/*',
                    value: dashboard.counts.totalFunnelClicks,
                    sub: `Mobile ${dashboard.clicksByDevice?.mobile ?? 0} · Desktop ${dashboard.clicksByDevice?.desktop ?? 0}`,
                  },
                  {
                    label: 'Thực phẩm & Thảo mộc',
                    value: dashboard.counts.foods + dashboard.counts.herbs,
                    sub: `${dashboard.counts.highRiskHerbsBlocked} hồ sơ độc tính khóa CTA`,
                  },
                  {
                    label: 'Tri thức & Phác đồ',
                    value: dashboard.counts.knowledgeUnits + dashboard.counts.protocols,
                    sub: `${dashboard.counts.mediaAssets} ảnh R2 · ${dashboard.counts.kvEntries} KV`,
                  },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="bg-white border border-[#E2DDD2] rounded-xl p-4 sm:p-5 space-y-1.5"
                  >
                    <p className="text-xs text-[#57534A]">{kpi.label}</p>
                    <p className="font-mono tabular-nums text-3xl font-semibold text-[#1C1B18]">
                      {kpi.value}
                    </p>
                    <p className="text-xs text-[#57534A]">{kpi.sub}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <section className="bg-white border border-[#E2DDD2] rounded-xl p-5 space-y-4">
                  <h2 className="font-serif text-xl font-semibold text-[#1C1B18]">
                    Lượt nhấp Phễu 7 ngày gần nhất
                  </h2>
                  <div className="space-y-3">
                    {dashboard.dailyClicks.map((row) => {
                      const maxClicks = Math.max(...dashboard.dailyClicks.map((d) => d.clicks), 1);
                      const pct = Math.max(12, Math.round((row.clicks / maxClicks) * 100));
                      return (
                        <div key={row.date} className="space-y-1">
                          <div className="flex justify-between text-xs text-[#57534A] font-mono tabular-nums">
                            <span>{row.date}</span>
                            <span>{row.clicks} lượt</span>
                          </div>
                          <div className="h-2.5 rounded-full bg-[#EFECE4] overflow-hidden">
                            <div
                              className="h-full bg-[#1A4731] rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section className="bg-white border border-[#E2DDD2] rounded-xl p-5 space-y-4">
                  <h2 className="font-serif text-xl font-semibold text-[#1C1B18]">
                    Top CTA Phễu hiệu quả nhất
                  </h2>
                  <ul className="divide-y divide-[#E2DDD2]">
                    {dashboard.topCtas.map((row) => (
                      <li
                        key={row.cta_slug}
                        className="py-3 flex items-center justify-between text-sm"
                      >
                        <span className="font-mono text-xs text-[#1A4731]">/go/{row.cta_slug}</span>
                        <span className="font-mono tabular-nums font-semibold text-[#1C1B18]">
                          {row.clicks} lượt
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>

              <section className="bg-white border border-[#E2DDD2] rounded-xl p-5 space-y-3">
                <h2 className="font-serif text-xl font-semibold text-[#1C1B18]">
                  Nhật ký kiểm toán quản trị (cms_audit_logs)
                </h2>
                <ul className="divide-y divide-[#E2DDD2] text-sm">
                  {dashboard.auditLogs.slice(0, 10).map((log) => (
                    <li
                      key={log.id}
                      className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                    >
                      <div className="min-w-0">
                        <span className="font-mono text-xs text-[#1A4731] mr-2">{log.action}</span>
                        <span className="text-[#1C1B18]">{log.summary}</span>
                      </div>
                      <span className="font-mono text-xs text-[#57534A] tabular-nums shrink-0">
                        {log.created_at.slice(0, 16).replace('T', ' ')}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          )}

          {activeSection === 'content-factory' && (
            <AdminContentFactoryPanel
              token={adminToken}
              onUnauthorized={handleUnauthorized}
              onDataMutated={onDataMutated}
              onNavigate={onNavigate}
            />
          )}

          {activeSection === 'articles' && (
            <AdminContentPanel
              token={adminToken}
              onUnauthorized={handleUnauthorized}
              onDataMutated={onDataMutated}
            />
          )}

          {activeSection === 'foods' && (
            <AdminFoodsPanel
              token={adminToken}
              onUnauthorized={handleUnauthorized}
              onDataMutated={onDataMutated}
            />
          )}

          {activeSection === 'herbs' && (
            <AdminHerbsPanel
              token={adminToken}
              onUnauthorized={handleUnauthorized}
              onDataMutated={onDataMutated}
            />
          )}

          {activeSection === 'knowledge' && (
            <AdminKnowledgeAndProtocolsPanel
              token={adminToken}
              onUnauthorized={handleUnauthorized}
              onDataMutated={onDataMutated}
            />
          )}

          {activeSection === 'glossary' && (
            <AdminGlossaryDiagramsPanel
              token={adminToken}
              onUnauthorized={handleUnauthorized}
              onDataMutated={onDataMutated}
            />
          )}

          {activeSection === 'funnel' && (
            <AdminFunnelPanel
              token={adminToken}
              onUnauthorized={handleUnauthorized}
              onDataMutated={onDataMutated}
            />
          )}

          {activeSection === 'ai-studio' && (
            <AdminAiStudioPanel
              token={adminToken}
              onUnauthorized={handleUnauthorized}
              onDataMutated={onDataMutated}
            />
          )}

          {activeSection === 'seo-geo' && (
            <AdminSeoGeoPanel token={adminToken} onUnauthorized={handleUnauthorized} />
          )}

          {activeSection === 'media' && (
            <AdminMediaR2Panel token={adminToken} onUnauthorized={handleUnauthorized} />
          )}
        </div>
      </div>
    </div>
  );
}
