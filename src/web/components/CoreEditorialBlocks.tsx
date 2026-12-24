import React, { useState } from 'react';
import { AlertTriangle, ArrowRight, Check, CheckSquare, Leaf, ShieldCheck } from 'lucide-react';
import type { FunnelCtaMapping, MicroHabitSwap } from '../../shared/types';
import { YMYL_GLOBAL_DISCLAIMER } from '../../shared/ymyl';
import { useHabitChecklist } from '../hooks/useHabitChecklist';

function buildResponsiveWebpSrcSet(src: string): string | undefined {
  const match = /^\/src\/assets\/images\/([a-zA-Z0-9_-]+)\.webp$/.exec(src);
  if (!match) return undefined;
  const mobileSrc = `/src/assets/images/mobile-640w/${match[1]}-640w.webp`;
  return `${mobileSrc} 640w, ${src} 1200w`;
}

const BUNDLED_BOTANICAL_FALLBACKS = [
  '/src/assets/images/hero_macrobiotic_table_1797954987266.webp',
  '/src/assets/images/foods_whole_grains_1797954989895.webp',
  '/src/assets/images/herbs_australian_botanical_1797954988830.webp',
  '/src/assets/images/protocol_morning_breath_1797954990975.webp',
  '/src/assets/images/cover_01_macrobiotic_comparison_1797999169792.webp',
  '/src/assets/images/cover_02_integrated_medicine_1797999169820.webp',
  '/src/assets/images/cover_03_yin_yang_kitchen_1797999170192.webp',
];

function pickDeterministicFallback(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return BUNDLED_BOTANICAL_FALLBACKS[hash % BUNDLED_BOTANICAL_FALLBACKS.length];
}

export function EditorialImage({
  src,
  alt,
  aspectClass = 'aspect-[4/3]',
  className = '',
  eager = false,
  hoverZoom = false,
  watermarked = true,
  sizes = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 640px',
}: {
  src?: string | null;
  alt: string;
  aspectClass?: string;
  className?: string;
  eager?: boolean;
  hoverZoom?: boolean;
  watermarked?: boolean;
  sizes?: string;
}) {
  const [fallbackStage, setFallbackStage] = useState<0 | 1 | 2>(0);
  const [prevSrc, setPrevSrc] = useState(src);

  if (prevSrc !== src) {
    setPrevSrc(src);
    setFallbackStage(0);
  }

  const resolvedSrc =
    fallbackStage === 0 && src
      ? src
      : fallbackStage <= 1
      ? pickDeterministicFallback(`${src || ''}|${alt}`)
      : null;

  if (!resolvedSrc || fallbackStage === 2) {
    return (
      <div
        className={`${aspectClass} ${className} flex flex-col items-center justify-center bg-[#ECEFE9] border border-[#DCE2D7] text-[#536058] px-6 text-center`}
        aria-label={alt}
      >
        <Leaf className="w-6 h-6 text-[#1E4D3B]/60 mb-2" strokeWidth={1.5} aria-hidden="true" />
        <span className="font-serif text-sm text-[#1D241F]/80">{alt}</span>
      </div>
    );
  }

  const srcSet = buildResponsiveWebpSrcSet(resolvedSrc);

  return (
    <div className={`relative ${aspectClass} ${className} overflow-hidden bg-[#ECEFE9]`}>
      <img
        src={resolvedSrc}
        srcSet={srcSet}
        sizes={srcSet ? sizes : undefined}
        alt={alt}
        referrerPolicy="no-referrer"
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : undefined}
        decoding="async"
        onError={() =>
          setFallbackStage((stage) => {
            if (stage === 0 && src && !src.startsWith('/src/assets/images/')) return 1;
            return 2;
          })
        }
        className={`w-full h-full object-cover ${
          hoverZoom ? 'transition-transform duration-500 ease-out group-hover:scale-[1.02]' : ''
        }`}
      />
      {watermarked && (
        <span
          aria-hidden="true"
          data-testid="botanical-watermark"
          className="botanical-watermark pointer-events-none select-none print:hidden absolute bottom-3 right-3 sm:bottom-4 sm:right-4 inline-flex items-center gap-1.5 text-[#FCFDFB]/72 drop-shadow-[0_1px_4px_rgba(21,26,23,0.45)]"
        >
          <svg
            viewBox="0 0 24 24"
            className="w-3.5 h-3.5 shrink-0"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M5 18.5C5 11.8 9.6 6.8 17.5 6.5C17.2 14.4 12.2 18.5 5 18.5Z"
              fill="currentColor"
              fillOpacity="0.88"
            />
            <path
              d="M5.5 18C9 14.8 12.2 11.6 15.8 8.2"
              stroke="rgba(21,26,23,0.42)"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <circle cx="17.8" cy="17.4" r="1.6" fill="#E5C47B" fillOpacity="0.92" />
          </svg>
          <span className="font-serif italic text-[10.5px] sm:text-[11.5px] tracking-[0.14em] leading-none">
            chualanh.net
          </span>
        </span>
      )}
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
      className="my-8 sanctuary-card rounded-2xl p-6 sm:p-8"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#DCE2D7]">
        <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#1D241F]">
          Đổi một thói quen nhỏ hôm nay
        </h3>
        <span className="text-xs font-medium text-[#536058]">{swap.timeNeeded}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-6">
        <div className="space-y-1.5 rounded-xl bg-[#F6F7F4] border border-[#DCE2D7] p-4 sm:p-5">
          <p className="text-xs font-semibold text-[#536058]">Thói quen cũ nên giảm</p>
          <p className="text-[15px] leading-relaxed text-[#536058] line-through decoration-[#9A3434]/45">
            {swap.before}
          </p>
        </div>

        <div className="space-y-1.5 rounded-xl bg-[#E6EFE9] border border-[#BDD6C6] p-4 sm:p-5">
          <p className="text-xs font-semibold text-[#1E4D3B]">Thói quen thuận tự nhiên thay thế</p>
          <p className="text-[15px] leading-relaxed font-medium text-[#1D241F]">{swap.after}</p>
        </div>
      </div>

      <div className="pt-4 border-t border-[#DCE2D7] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-sm leading-relaxed text-[#536058]">
          <strong className="font-semibold text-[#1D241F]">Tác động dịu nhẹ: </strong>
          {swap.impact}
        </p>

        <div className="flex items-center gap-2 shrink-0">
          {!committed ? (
            <button
              type="button"
              data-testid="commit-micro-habit-btn"
              onClick={handleCommit}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E4D3B] text-white text-xs sm:text-sm font-semibold hover:bg-[#163B2D] transition-colors whitespace-nowrap"
            >
              <CheckSquare className="w-4 h-4" aria-hidden="true" />
              <span>Tôi sẽ thử hôm nay</span>
            </button>
          ) : (
            <button
              type="button"
              data-testid="committed-micro-habit-link"
              onClick={() => (onNavigate ? onNavigate('/phac-do') : (window.location.href = '/phac-do'))}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E6EFE9] border border-[#BDD6C6] text-[#1E4D3B] text-xs sm:text-sm font-semibold hover:opacity-90 transition-colors whitespace-nowrap"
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
      className="my-8 bg-[#ECEFE9] border border-[#DCE2D7] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6"
    >
      <div className="space-y-2 max-w-xl">
        <p className="text-xs font-medium text-[#1E4D3B]">
          Gợi ý tham khảo từ Ban Biên Tập chualanh.net
        </p>
        <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#1D241F]">{headline}</h3>
        <p className="text-[15px] leading-relaxed text-[#536058]">{subcopy}</p>
        <p className="text-[11px] leading-relaxed text-[#6B7870] pt-1">
          Tiết lộ minh bạch: Liên kết có thể dẫn tới hệ thống phân phối đối tác của chualanh.net; nội
          dung biên tập luôn độc lập và không thay thế tư vấn y khoa.
        </p>
      </div>

      <a
        href={`/go/${encodeURIComponent(slug)}`}
        rel="nofollow sponsored"
        className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1E4D3B] text-white text-sm font-semibold hover:bg-[#163B2D] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E4D3B]"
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
      className="bg-[#FBF2F2] border border-[#E6CACA] rounded-2xl p-5 sm:p-6 space-y-2"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-[#9A3434] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1.5">
          <p className="text-sm font-bold text-[#9A3434]">
            Cảnh báo độc tính cao — Không gắn liên kết mua hàng
          </p>
          <p className="text-sm leading-relaxed text-[#572121]">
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
      className={`bg-[#F1F4EE] border border-[#DCE2D7] rounded-2xl ${
        compact ? 'px-4 py-3.5' : 'px-5 py-4 sm:px-6 sm:py-5'
      }`}
    >
      <div className="flex items-start gap-3">
        <ShieldCheck className="w-4 h-4 text-[#1E4D3B] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-xs sm:text-[13px] leading-relaxed text-[#536058]">
          <strong className="font-semibold text-[#1D241F]">Lưu ý minh bạch YMYL: </strong>
          {YMYL_GLOBAL_DISCLAIMER}
        </p>
      </div>
    </aside>
  );
}
