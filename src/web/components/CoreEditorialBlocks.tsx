import React, { useState } from 'react';
import { AlertTriangle, ArrowRight, Check, CheckSquare, Leaf, ShieldCheck } from 'lucide-react';
import type { FunnelCtaMapping, MicroHabitSwap } from '../../shared/types';
import { YMYL_GLOBAL_DISCLAIMER } from '../../shared/ymyl';
import { useHabitChecklist } from '../hooks/useHabitChecklist';

export function EditorialImage({
  src,
  alt,
  aspectClass = 'aspect-[4/3]',
  className = '',
  eager = false,
}: {
  src?: string | null;
  alt: string;
  aspectClass?: string;
  className?: string;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${aspectClass} ${className} flex flex-col items-center justify-center bg-[#EFECE4] border border-[#E2DDD2] text-[#57534A] px-6 text-center`}
        aria-label={alt}
      >
        <Leaf className="w-6 h-6 text-[#1A4731]/60 mb-2" aria-hidden="true" />
        <span className="font-serif text-sm text-[#1C1B18]/80">{alt}</span>
      </div>
    );
  }

  return (
    <div className={`${aspectClass} ${className} overflow-hidden bg-[#EFECE4]`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
}

export function MicroHabitSwapCard({
  swap,
  onNavigate,
}: {
  swap: MicroHabitSwap;
  onNavigate?: (path: string) => void;
}) {
  const { commitMicroHabit, hasCommittedHabit } = useHabitChecklist();
  const committed = hasCommittedHabit(swap.after);

  const handleCommit = () => {
    commitMicroHabit({
      title: swap.after,
      detail: `Thay cho: ${swap.before}. Tác động: ${swap.impact}`,
      timeNeeded: swap.timeNeeded,
    });
  };

  return (
    <section
      aria-label="Đổi thói quen nhỏ hôm nay"
      data-testid="micro-habit-swap-card"
      className="my-8 bg-white border border-[#E2DDD2] rounded-xl p-6 sm:p-8"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#E2DDD2]">
        <h3 className="font-serif text-xl font-semibold text-[#1C1B18]">
          Đổi một thói quen nhỏ hôm nay
        </h3>
        <span className="text-xs font-medium text-[#57534A]">{swap.timeNeeded}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-5">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-[#57534A]">Thói quen cũ nên giảm</p>
          <p className="text-[15px] leading-relaxed text-[#57534A] line-through decoration-[#9F2B2B]/50">
            {swap.before}
          </p>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-[#1A4731]">Thói quen thuận tự nhiên thay thế</p>
          <p className="text-[15px] leading-relaxed font-medium text-[#1C1B18]">{swap.after}</p>
        </div>
      </div>

      <div className="pt-4 border-t border-[#E2DDD2] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-sm text-[#57534A]">
          <strong className="font-semibold text-[#1C1B18]">Tác động tích cực: </strong>
          {swap.impact}
        </p>

        <div className="flex items-center gap-2 shrink-0">
          {!committed ? (
            <button
              type="button"
              data-testid="commit-micro-habit-btn"
              onClick={handleCommit}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1A4731] text-white text-xs sm:text-sm font-semibold hover:bg-[#133524] transition-colors whitespace-nowrap"
            >
              <CheckSquare className="w-4 h-4" aria-hidden="true" />
              <span>Tôi sẽ thử hôm nay</span>
            </button>
          ) : (
            <button
              type="button"
              data-testid="committed-micro-habit-link"
              onClick={() => (onNavigate ? onNavigate('/phac-do') : (window.location.href = '/phac-do'))}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#EDF5F0] border border-[#C6DFD0] text-[#1A4731] text-xs sm:text-sm font-semibold hover:opacity-90 transition-colors whitespace-nowrap"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>Đã thêm vào Checklist 7 ngày</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

export function FunnelCtaBox({
  cta,
  fallbackSlug,
  fallbackHeadline,
  fallbackSubcopy,
  fallbackButtonLabel,
}: {
  cta?: FunnelCtaMapping | null;
  fallbackSlug?: string | null;
  fallbackHeadline?: string;
  fallbackSubcopy?: string;
  fallbackButtonLabel?: string;
}) {
  const slug = cta?.cta_slug || fallbackSlug;
  if (!slug) return null;

  const headline = cta?.headline || fallbackHeadline || 'Tham khảo sản phẩm đồng hành lối sống';
  const subcopy =
    cta?.subcopy ||
    fallbackSubcopy ||
    'Xem thêm thông tin thành phần, nguồn gốc và hướng dẫn tham khảo tại hệ thống phân phối chung.';
  const buttonLabel = cta?.button_label || fallbackButtonLabel || 'Xem chi tiết tham khảo';

  return (
    <aside
      aria-label={headline}
      className="my-8 bg-[#EFECE4] border border-[#D8D1C2] rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6"
    >
      <div className="space-y-2 max-w-xl">
        <p className="text-xs font-medium text-[#57534A]">
          Gợi ý tham khảo từ Ban Biên Tập chualanh.net
        </p>
        <h3 className="font-serif text-xl font-semibold text-[#1C1B18]">{headline}</h3>
        <p className="text-[15px] leading-relaxed text-[#57534A]">{subcopy}</p>
        <p className="text-[11px] leading-relaxed text-[#6E695E] pt-1">
          Tiết lộ minh bạch: Liên kết có thể dẫn tới hệ thống phân phối đối tác của chualanh.net; nội
          dung biên tập luôn độc lập và không thay thế tư vấn y khoa.
        </p>
      </div>

      <a
        href={`/go/${encodeURIComponent(slug)}`}
        rel="nofollow sponsored"
        className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-[#1A4731] text-white text-sm font-semibold hover:bg-[#133524] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A4731]"
      >
        <span>{buttonLabel}</span>
        <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </a>
    </aside>
  );
}

export function ToxicityAlertCard({
  herbName,
  warningText,
}: {
  herbName: string;
  warningText: string;
}) {
  return (
    <div
      role="alert"
      data-testid="toxicity-alert-card"
      className="bg-[#FDF4F4] border border-[#E5B8B8] rounded-xl p-5 sm:p-6 space-y-2"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-[#9F2B2B] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1.5">
          <p className="text-sm font-bold text-[#9F2B2B]">
            Cảnh báo độc tính cao — Không gắn liên kết mua hàng
          </p>
          <p className="text-sm leading-relaxed text-[#4E1A1A]">
            <strong>{herbName}:</strong> {warningText}
          </p>
        </div>
      </div>
    </div>
  );
}

export function YmylDisclaimerBanner({ compact = false }: { compact?: boolean }) {
  return (
    <aside
      aria-label="Tuyên bố miễn trừ trách nhiệm YMYL"
      className={`bg-[#F3F0E8] border border-[#E2DDD2] rounded-xl ${
        compact ? 'px-4 py-3.5' : 'px-5 py-4 sm:px-6 sm:py-5'
      }`}
    >
      <div className="flex items-start gap-3">
        <ShieldCheck className="w-4 h-4 text-[#1A4731] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-xs sm:text-[13px] leading-relaxed text-[#57534A]">
          <strong className="font-semibold text-[#1C1B18]">Lưu ý minh bạch YMYL: </strong>
          {YMYL_GLOBAL_DISCLAIMER}
        </p>
      </div>
    </aside>
  );
}
