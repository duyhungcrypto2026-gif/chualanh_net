import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckSquare,
  Copy,
  FileCheck2,
  Leaf,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Utensils,
} from 'lucide-react';
import type { FoodClassification, HerbRiskLevel } from '../../shared/types';

export function EditorialReviewProfile({
  title,
  slug,
  authorName,
  reviewedDate,
  sourceKuCodes = [],
  onNavigate,
}: {
  title: string;
  slug: string;
  authorName: string;
  reviewedDate: string;
  sourceKuCodes?: string[];
  onNavigate: (path: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const year = reviewedDate.slice(0, 4) || '2026';
  const refCount = sourceKuCodes.length;

  const handleCopyCitation = async () => {
    const canonicalUrl = `https://chualanh.net/bai-viet/${slug}`;
    const citation = `${authorName} (${year}). "${title}". Thư viện tri thức chualanh.net. Truy cập tại: ${canonicalUrl}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(citation);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2400);
      }
    } catch {
      // Clipboard unavailable in restricted browser contexts
    }
  };

  return (
    <div
      data-testid="editorial-review-profile"
      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#ECEFE9] border border-[#DCE2D7] text-xs text-[#536058]"
    >
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#1E4D3B]">
          <FileCheck2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
          <span>Hồ sơ kiểm duyệt biên tập</span>
        </span>
        <span aria-hidden="true">·</span>
        <span>Biên soạn: {authorName}</span>
        <span aria-hidden="true">·</span>
        <span className="font-mono tabular-nums">Cập nhật: {reviewedDate}</span>
        <span aria-hidden="true">·</span>
        <span>
          {refCount > 0 ? `${refCount} nguồn đối chiếu` : 'Chuẩn kiểm duyệt YMYL 6 bước'}
        </span>
        <a
          href="/quy-trinh-bien-tap"
          onClick={(e) => {
            if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
              e.preventDefault();
              onNavigate('/quy-trinh-bien-tap');
            }
          }}
          className="font-semibold text-[#1E4D3B] hover:underline inline-flex items-center gap-0.5"
        >
          <span>Quy trình biên tập</span>
          <ArrowRight className="w-3 h-3" strokeWidth={1.5} aria-hidden="true" />
        </a>
      </div>

      <button
        type="button"
        onClick={handleCopyCitation}
        data-testid="copy-citation-btn"
        className="min-h-[34px] px-3 py-1 rounded-lg border border-[#DCE2D7] bg-[#FCFDFB] text-xs font-medium text-[#1D241F] hover:border-[#1E4D3B]/45 hover:text-[#1E4D3B] inline-flex items-center gap-1.5 transition-colors self-start sm:self-auto shrink-0 whitespace-nowrap"
      >
        {copied ? (
          <>
            <Check className="w-3.5 h-3.5 text-[#1E4D3B]" strokeWidth={1.5} aria-hidden="true" />
            <span className="text-[#1E4D3B]">Đã sao chép trích dẫn</span>
          </>
        ) : (
          <>
            <Copy className="w-3.5 h-3.5 text-[#1E4D3B]" strokeWidth={1.5} aria-hidden="true" />
            <span>Sao chép trích dẫn</span>
          </>
        )}
      </button>
    </div>
  );
}

export function EvidenceBadge(
  props:
    | { kind: 'herb'; riskLevel: HerbRiskLevel }
    | { kind: 'food'; classification: FoodClassification }
) {
  let label: string;
  let toneClass: string;
  let danger = false;

  if (props.kind === 'herb') {
    if (props.riskLevel === 'high_toxicity_risk') {
      label = 'Cảnh báo khoa học: Nguy cơ độc tính cao (FSANZ)';
      toneClass = 'bg-[#FBF2F2] border-[#E6CACA] text-[#9A3434]';
      danger = true;
    } else if (props.riskLevel === 'moderate_caution') {
      label = 'Bằng chứng: Tiền lâm sàng · Cần rà tương tác thuốc';
      toneClass = 'bg-[#F9F4EB] border-[#DCE2D7] text-[#8A5A2B]';
    } else {
      label = 'Bằng chứng: Truyền thống lâu đời & hồ sơ TGA';
      toneClass = 'bg-[#E6EFE9] border-[#BDD6C6] text-[#1E4D3B]';
    }
  } else {
    if (props.classification === 'prefer_q5') {
      label = 'Cơ sở: Thực dưỡng truyền thống & ngũ cốc nguyên hạt';
      toneClass = 'bg-[#E6EFE9] border-[#BDD6C6] text-[#1E4D3B]';
    } else if (props.classification === 'avoid_q3') {
      label = 'Cơ sở: Khuyến nghị dinh dưỡng hạn chế tinh luyện';
      toneClass = 'bg-[#FBF2F2] border-[#E6CACA] text-[#9A3434]';
      danger = true;
    } else {
      label = 'Cơ sở: Kinh nghiệm bếp Việt · Tùy chỉnh thể trạng';
      toneClass = 'bg-[#F9F4EB] border-[#DCE2D7] text-[#8A5A2B]';
    }
  }

  return (
    <span
      data-testid="evidence-badge"
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-medium leading-tight ${toneClass}`}
    >
      {danger ? (
        <ShieldAlert className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
      ) : (
        <ShieldCheck className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
      )}
      <span>{label}</span>
    </span>
  );
}

const TRUST_PROMISES = [
  {
    icon: ShieldCheck,
    title: 'Không bán thuốc thần kỳ',
    detail: 'Không hứa hẹn chữa khỏi bệnh 100% và không thay thế bác sĩ chuyên khoa.',
  },
  {
    icon: ShieldAlert,
    title: 'Không quảng cáo thảo mộc độc hại',
    detail: 'Khóa cứng giá bán và mọi nút /go/ với dược thảo nhóm độc tính cao.',
  },
  {
    icon: Lock,
    title: 'Dữ liệu chỉ lưu tại máy bạn',
    detail: 'Không yêu cầu tài khoản; tiến độ thói quen lưu cục bộ trong localStorage.',
  },
];

export function TrustPromiseBlock({ variant = 'footer' }: { variant?: 'footer' | 'editorial' }) {
  const isFooter = variant === 'footer';
  return (
    <section
      aria-label="Cam kết minh bạch — Chúng tôi KHÔNG làm gì"
      data-testid={`trust-promise-${variant}`}
      className={
        isFooter
          ? 'max-w-6xl mx-auto px-4 sm:px-6 pb-8'
          : 'sanctuary-card rounded-2xl p-6 sm:p-7 space-y-4'
      }
    >
      <div
        className={
          isFooter
            ? 'rounded-2xl bg-[#FCFDFB] border border-[#DCE2D7] p-5 sm:p-6 space-y-4'
            : 'space-y-4'
        }
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-xs font-semibold text-[#1E4D3B]">
            Cam kết minh bạch YMYL · Chúng tôi KHÔNG làm gì
          </p>
          <span className="text-[11px] text-[#536058]">Độc lập biên tập 100%</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {TRUST_PROMISES.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-start gap-2.5">
                <Icon
                  className="w-4 h-4 text-[#1E4D3B] shrink-0 mt-0.5"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-[#1D241F]">{item.title}</p>
                  <p className="text-xs leading-relaxed text-[#536058]">{item.detail}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function ArticleNextStepsStrip({ onNavigate }: { onNavigate: (path: string) => void }) {
  const pillars = [
    {
      kicker: '01 · Thực phẩm nên ăn',
      title: 'Tra cứu bảng Câu 3 & Câu 5',
      detail: 'Chọn ngũ cốc nguyên hạt, rau củ ấm và gia vị lên men phù hợp thể trạng.',
      route: '/thuc-pham',
      icon: Utensils,
    },
    {
      kicker: '02 · Dược thảo an toàn',
      title: 'Hồ sơ Dược thảo Úc chuẩn YMYL',
      detail: 'Đối chiếu mức bằng chứng, tương tác thuốc và danh mục cảnh báo độc tính.',
      route: '/duoc-thao-uc',
      icon: Leaf,
    },
    {
      kicker: '03 · Thói quen 7 ngày',
      title: 'Checklist Nhịp sinh học',
      detail: 'Thực hành từng bước nhỏ mỗi ngày, tự lưu cục bộ ngay trên thiết bị.',
      route: '/phac-do',
      icon: CheckSquare,
    },
  ];

  return (
    <section
      aria-label="Hành trình 3 trụ cột gợi ý tiếp theo"
      data-testid="article-next-steps"
      className="space-y-4 pt-6 border-t border-[#DCE2D7]"
    >
      <div className="space-y-1">
        <p className="text-xs font-semibold text-[#1E4D3B]">Bước thực hành tiếp theo</p>
        <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#1D241F]">
          Tiếp nối theo 3 trụ cột tự phục hồi
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {pillars.map((p) => {
          const Icon = p.icon;
          return (
            <button
              key={p.route}
              type="button"
              onClick={() => onNavigate(p.route)}
              className="sanctuary-card sanctuary-card-interactive text-left rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-[#1E4D3B]">
                  <Icon className="w-4 h-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  <span className="text-[11px] font-semibold">{p.kicker}</span>
                </div>
                <p className="font-serif text-base font-semibold text-[#1D241F] leading-snug">
                  {p.title}
                </p>
                <p className="text-xs leading-relaxed text-[#536058]">{p.detail}</p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E4D3B]">
                <span>Khám phá</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
