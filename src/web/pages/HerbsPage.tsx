import React, { useMemo, useState } from 'react';
import { ArrowRight, ShieldAlert } from 'lucide-react';
import type { AustralianHerb, FunnelCtaMapping, HerbRiskLevel } from '../../shared/types';
import { resolveSafeHerbCtaSlug } from '../../shared/ymyl';
import { EDITORIAL_IMAGES } from '../../data/seedData';
import {
  EditorialImage,
  ToxicityAlertCard,
  YmylDisclaimerBanner,
} from '../components/CoreEditorialBlocks';
import { EvidenceBadge } from '../components/TrustSignals';

type RiskFilter = 'all' | HerbRiskLevel;

const RISK_LABELS: Record<HerbRiskLevel, string> = {
  low: 'Tham khảo phổ biến',
  moderate_caution: 'Cần thận trọng tương tác',
  high_toxicity_risk: 'Cảnh báo độc tính cao',
};

function formatVnd(amount: number): string {
  if (!amount || amount <= 0) return 'Không kinh doanh';
  return `${amount.toLocaleString('vi-VN')} ₫`;
}

export function HerbsPage({
  herbs,
  ctas,
  onNavigate,
}: {
  herbs: AustralianHerb[];
  ctas: FunnelCtaMapping[];
  onNavigate?: (path: string) => void;
}) {
  const [riskFilter, setRiskFilter] = useState<RiskFilter>('all');

  const handleDetailNav = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (onNavigate && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      onNavigate(path);
    }
  };

  const filtered = useMemo(() => {
    if (riskFilter === 'all') return herbs;
    return herbs.filter((h) => h.risk_level === riskFilter);
  }, [herbs, riskFilter]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 space-y-12">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        <div className="lg:col-span-7 space-y-4">
          <p className="text-xs font-semibold text-[#1E4D3B]">
            Hồ sơ tham khảo chuẩn YMYL · Ban Biên Tập chualanh.net
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1D241F] leading-tight">
            Dược thảo Úc tham khảo &amp; Cảnh báo an toàn
          </h1>
          <p className="text-base leading-[1.75] text-[#536058] max-w-2xl">
            Tổng hợp hồ sơ thảo mộc Úc theo hệ cơ quan, hướng dẫn tham khảo và phân cấp rủi ro minh
            bạch. Mọi nguyên liệu thuộc nhóm độc tính cao đều bật cảnh báo và chặn tuyệt đối liên
            kết bán hàng.
          </p>
        </div>
        <div className="lg:col-span-5 rounded-3xl overflow-hidden border border-[#DCE2D7] bg-[#FCFDFB]">
          <EditorialImage
            src={EDITORIAL_IMAGES.herbs}
            alt="Thảo mộc Úc khô và chai thủy tinh hổ phách trên nền đá tự nhiên"
            aspectClass="aspect-[4/3]"
          />
        </div>
      </section>

      {/* Risk Filter Tabs */}
      <div
        role="tablist"
        aria-label="Lọc theo mức độ an toàn dược thảo"
        className="flex flex-wrap items-center gap-2 p-1.5 bg-[#ECEFE9] border border-[#DCE2D7] rounded-2xl w-full sm:w-fit"
      >
        {(
          [
            { id: 'all', label: `Tất cả (${herbs.length})` },
            { id: 'low', label: 'Tham khảo phổ biến' },
            { id: 'moderate_caution', label: 'Cần thận trọng' },
            { id: 'high_toxicity_risk', label: 'Độc tính cao' },
          ] as Array<{ id: RiskFilter; label: string }>
        ).map((tab) => {
          const active = riskFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setRiskFilter(tab.id)}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#FCFDFB] text-[#1E4D3B] font-semibold shadow-sm'
                  : 'text-[#536058] hover:text-[#1D241F]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Herbs Grid */}
      <section aria-label="Danh mục dược thảo Úc" className="space-y-6">
        {filtered.map((herb) => {
          const isHighRisk = herb.risk_level === 'high_toxicity_risk';
          const safeCtaSlug = resolveSafeHerbCtaSlug(herb);
          const matchedCta = safeCtaSlug
            ? ctas.find((c) => c.cta_slug === safeCtaSlug) || null
            : null;

          return (
            <article
              key={herb.id}
              data-testid={`herb-card-${herb.slug}`}
              className="sanctuary-card rounded-3xl p-6 sm:p-8 space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#DCE2D7] pb-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={
                        isHighRisk
                          ? 'font-semibold text-[#9A3434] inline-flex items-center gap-1'
                          : 'font-semibold text-[#1E4D3B]'
                      }
                    >
                      {isHighRisk && <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />}
                      {RISK_LABELS[herb.risk_level]}
                    </span>
                    <span aria-hidden="true" className="text-[#536058]">
                      ·
                    </span>
                    <span className="text-[#536058]">{herb.organ_system}</span>
                  </div>
                  <h2 className="font-serif text-2xl font-semibold text-[#1D241F]">
                    <a
                      href={`/duoc-thao-uc/${herb.slug}`}
                      onClick={(e) => handleDetailNav(e, `/duoc-thao-uc/${herb.slug}`)}
                      className="hover:text-[#1E4D3B] transition-colors"
                    >
                      {herb.name}
                    </a>
                  </h2>
                  <p className="text-xs font-mono text-[#536058]">{herb.english_name}</p>
                  <div className="pt-1">
                    <EvidenceBadge kind="herb" riskLevel={herb.risk_level} />
                  </div>
                </div>

                {!isHighRisk && herb.reference_price_vnd > 0 && (
                  <div className="sm:text-right shrink-0">
                    <p className="text-xs text-[#536058]">Giá tham khảo</p>
                    <p className="font-mono tabular-nums text-lg font-semibold text-[#1D241F]">
                      {formatVnd(herb.reference_price_vnd)}
                    </p>
                  </div>
                )}
              </div>

              <p className="text-[15px] sm:text-base leading-relaxed text-[#1D241F]">
                {herb.summary}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                <div className="space-y-1.5">
                  <p className="font-semibold text-[#1D241F]">Hướng dẫn tham khảo</p>
                  <p className="leading-relaxed text-[#536058]">{herb.usage_guide}</p>
                </div>
                <div className="space-y-1.5">
                  <p className="font-semibold text-[#1D241F]">
                    {isHighRisk ? 'Trạng thái quản lý & Khuyến cáo' : 'Lưu ý an toàn & Tương tác'}
                  </p>
                  <p className="leading-relaxed text-[#536058]">
                    {isHighRisk
                      ? 'Thuộc danh mục kiểm soát độc tính nghiêm ngặt (FSANZ). Chỉ lưu hồ sơ giáo dục cảnh báo và vô hiệu hóa hoàn toàn liên kết thương mại.'
                      : herb.safety_warning}
                  </p>
                </div>
              </div>

              <div>
                <a
                  href={`/duoc-thao-uc/${herb.slug}`}
                  onClick={(e) => handleDetailNav(e, `/duoc-thao-uc/${herb.slug}`)}
                  data-testid={`herb-detail-link-${herb.slug}`}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1E4D3B] hover:underline"
                >
                  <span>Xem hồ sơ chi tiết</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                </a>
              </div>

              {isHighRisk ? (
                <ToxicityAlertCard herbName={herb.name} warningText={herb.safety_warning} />
              ) : (
                safeCtaSlug && (
                  <div className="pt-4 border-t border-[#DCE2D7] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <p className="text-sm text-[#536058]">
                      {matchedCta?.subcopy ||
                        'Xem thông tin nguồn gốc và quy cách đóng gói tại trang phân phối đối tác.'}
                    </p>
                    <a
                      href={`/go/${encodeURIComponent(safeCtaSlug)}`}
                      className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1E4D3B] text-white text-sm font-semibold hover:bg-[#163B2D] transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>{matchedCta?.button_label || 'Xem thông tin sản phẩm'}</span>
                      <ArrowRight className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                    </a>
                  </div>
                )
              )}
            </article>
          );
        })}
      </section>

      <YmylDisclaimerBanner />
    </div>
  );
}
