import React, { useEffect, useState } from 'react';
import { Lock, LogOut } from 'lucide-react';
import { useAdminAuth } from '../../hooks/useAdminAuth';
import { apiClient, ApiUnauthorizedError, type AdminDashboardResponse } from '../../services/api';
import { AdminFunnelPanel } from './AdminFunnelPanel';
import { AdminAiStudioPanel } from './AdminAiStudioPanel';
import {
  AdminContentPanel,
  AdminMediaR2Panel,
  AdminSeoGeoPanel,
} from './AdminContentAndMediaPanels';

type AdminTab = 'dashboard' | 'content' | 'funnel' | 'ai-studio' | 'seo-geo' | 'media';

const TABS: Array<{ id: AdminTab; label: string }> = [
  { id: 'dashboard', label: 'Tổng quan' },
  { id: 'content', label: 'Bài viết & Tri thức' },
  { id: 'funnel', label: 'Phễu Đại Dương Sâu' },
  { id: 'ai-studio', label: 'AI Content Studio' },
  { id: 'seo-geo', label: 'SEO/GEO & Cache' },
  { id: 'media', label: 'Thư viện R2' },
];

export function AdminCmsPage({
  initialTab = 'dashboard',
  onDataMutated,
}: {
  initialTab?: AdminTab;
  onDataMutated: () => void;
}) {
  const { adminToken, isAuthenticated, openAdminModal, logout, handleUnauthorized } = useAdminAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);
  const [dashboard, setDashboard] = useState<AdminDashboardResponse | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!adminToken || activeTab !== 'dashboard') return;
    apiClient
      .getAdminDashboard(adminToken)
      .then((data) => setDashboard(data))
      .catch((err) => {
        if (err instanceof ApiUnauthorizedError) handleUnauthorized();
      });
  }, [adminToken, activeTab, handleUnauthorized]);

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

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E2DDD2] pb-5">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#1A4731]">
            Ban Biên Tập chualanh.net · Phiên quản trị đã xác thực
          </p>
          <h1 className="font-serif text-3xl font-semibold text-[#1C1B18]">
            Trung tâm Quản trị CMS &amp; Phễu
          </h1>
        </div>
        <button
          type="button"
          onClick={logout}
          className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#D8D1C2] text-sm font-medium text-[#57534A] hover:text-[#1C1B18] hover:bg-[#EFECE4] self-start sm:self-auto"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>Khóa phiên Admin</span>
        </button>
      </div>

      {/* Responsive Admin Tabs */}
      <div
        role="tablist"
        aria-label="Phân hệ quản trị"
        className="flex items-center gap-1.5 overflow-x-auto p-1.5 bg-[#EFECE4] rounded-xl"
      >
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[42px] px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-white text-[#1A4731] font-semibold shadow-sm'
                  : 'text-[#57534A] hover:text-[#1C1B18]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'dashboard' && dashboard && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: 'Bài viết đã xuất bản',
                value: dashboard.counts.articlesPublished,
                sub: `${dashboard.counts.articlesReview} bài chờ duyệt`,
              },
              {
                label: 'Lượt nhấp Phễu /go/*',
                value: dashboard.counts.totalFunnelClicks,
                sub: `${dashboard.topCtas.length} CTA có tương tác`,
              },
              {
                label: 'Hồ sơ Thực phẩm & Thảo mộc',
                value: dashboard.counts.foods + dashboard.counts.herbs,
                sub: `${dashboard.counts.highRiskHerbsBlocked} nhóm độc tính bị chặn CTA`,
              },
              {
                label: 'Tri thức Grounding & R2',
                value: dashboard.counts.knowledgeUnits + dashboard.counts.mediaAssets,
                sub: `${dashboard.counts.kvEntries} khóa cache KV hoạt động`,
              },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="bg-white border border-[#E2DDD2] rounded-xl p-5 space-y-1.5"
              >
                <p className="text-xs text-[#57534A]">{kpi.label}</p>
                <p className="font-mono tabular-nums text-3xl font-semibold text-[#1C1B18]">
                  {kpi.value}
                </p>
                <p className="text-xs text-[#57534A]">{kpi.sub}</p>
              </div>
            ))}
          </div>

          {/* Top Funnel CTAs & Daily Clicks */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white border border-[#E2DDD2] rounded-xl p-5 sm:p-6 space-y-4">
              <h2 className="font-serif text-xl font-semibold text-[#1C1B18]">
                Lượt nhấp Phễu theo ngày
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

            <section className="bg-white border border-[#E2DDD2] rounded-xl p-5 sm:p-6 space-y-4">
              <h2 className="font-serif text-xl font-semibold text-[#1C1B18]">
                Top CTA chuyển đổi cao nhất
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

          {/* CMS Audit Trail */}
          <section className="bg-white border border-[#E2DDD2] rounded-xl p-5 sm:p-6 space-y-3">
            <h2 className="font-serif text-xl font-semibold text-[#1C1B18]">
              Nhật ký kiểm toán quản trị (cms_audit_logs)
            </h2>
            <ul className="divide-y divide-[#E2DDD2] text-sm">
              {dashboard.auditLogs.slice(0, 8).map((log) => (
                <li
                  key={log.id}
                  className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                >
                  <div>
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

      {activeTab === 'content' && (
        <AdminContentPanel
          token={adminToken}
          onUnauthorized={handleUnauthorized}
          onDataMutated={onDataMutated}
        />
      )}

      {activeTab === 'funnel' && (
        <AdminFunnelPanel
          token={adminToken}
          onUnauthorized={handleUnauthorized}
          onDataMutated={onDataMutated}
        />
      )}

      {activeTab === 'ai-studio' && (
        <AdminAiStudioPanel
          token={adminToken}
          onUnauthorized={handleUnauthorized}
          onDataMutated={onDataMutated}
        />
      )}

      {activeTab === 'seo-geo' && (
        <AdminSeoGeoPanel token={adminToken} onUnauthorized={handleUnauthorized} />
      )}

      {activeTab === 'media' && (
        <AdminMediaR2Panel token={adminToken} onUnauthorized={handleUnauthorized} />
      )}
    </div>
  );
}
