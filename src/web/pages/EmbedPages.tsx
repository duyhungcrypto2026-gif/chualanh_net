import React, { useEffect, useRef } from 'react';
import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import type { Article, FoodItem } from '../../shared/types';

function useEmbedHeight(containerRef: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof window === 'undefined') return;

    const report = () => {
      const height = Math.ceil(el.getBoundingClientRect().height + 16);
      try {
        if (window.parent && window.parent !== window) {
          window.parent.postMessage({ type: 'chualanh:resize', height }, '*');
        }
      } catch {
        // Ignore cross-origin postMessage restrictions
      }
    };

    report();
    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => report()) : null;
    observer?.observe(el);
    window.addEventListener('resize', report);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', report);
    };
  }, [containerRef]);
}

export function EmbedFoodWidget({ slug, foods }: { slug: string; foods: FoodItem[] }) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEmbedHeight(ref);

  const food = foods.find((f) => f.slug === slug);
  if (!food) {
    return (
      <div
        ref={ref}
        data-testid="embed-widget-root"
        className="p-4 bg-[#F6F7F4] text-sm text-[#536058] border border-[#DCE2D7] rounded-xl"
      >
        Không tìm thấy hồ sơ thực phẩm tương ứng trên chualanh.net.
      </div>
    );
  }

  const classLabel =
    food.classification === 'prefer_q5'
      ? 'Nhóm Câu 5 — Nên ưu tiên'
      : food.classification === 'avoid_q3'
      ? 'Nhóm Câu 3 — Nên tạm tránh'
      : 'Nhóm dùng có điều kiện';

  return (
    <div
      ref={ref}
      data-testid="embed-widget-root"
      className="p-5 bg-[#F6F7F4] text-[#1D241F] border border-[#DCE2D7] rounded-2xl space-y-4 max-w-2xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#DCE2D7]">
        <span className="font-serif text-base font-bold text-[#1E4D3B]">chualanh.net</span>
        <span
          className={`text-xs font-semibold ${
            food.classification === 'avoid_q3' ? 'text-[#9A3434]' : 'text-[#1E4D3B]'
          }`}
        >
          {classLabel}
        </span>
      </div>

      <div className="space-y-2">
        <p className="text-xs text-[#536058]">{food.food_group}</p>
        <h1 className="font-serif text-xl sm:text-2xl font-semibold text-[#1D241F]">{food.name}</h1>
        <p className="text-sm leading-relaxed text-[#536058]">{food.summary}</p>
      </div>

      <div className="bg-[#FCFDFB] border border-[#DCE2D7] rounded-xl p-4 space-y-1.5">
        <p className="text-xs font-semibold text-[#1E4D3B]">Gợi ý chế biến thuận tự nhiên</p>
        <p className="text-sm leading-relaxed text-[#1D241F]">{food.cooking_tip}</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#DCE2D7]">
        <p className="inline-flex items-center gap-1.5 text-[11px] text-[#536058]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#1E4D3B] shrink-0" strokeWidth={1.5} aria-hidden="true" />
          <span>Tri thức giáo dục tham khảo — Không thay thế chẩn đoán y khoa.</span>
        </p>
        <a
          href={`/thuc-pham/${encodeURIComponent(food.slug)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E4D3B] hover:underline whitespace-nowrap"
        >
          <span>Xem hồ sơ đầy đủ</span>
          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}

export function EmbedArticleWidget({
  slug,
  articles,
}: {
  slug: string;
  articles: Article[];
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEmbedHeight(ref);

  const article = articles.find((a) => a.slug === slug);
  if (!article) {
    return (
      <div
        ref={ref}
        data-testid="embed-widget-root"
        className="p-4 bg-[#F6F7F4] text-sm text-[#536058] border border-[#DCE2D7] rounded-xl"
      >
        Không tìm thấy bài chuyên đề tương ứng trên chualanh.net.
      </div>
    );
  }

  return (
    <div
      ref={ref}
      data-testid="embed-widget-root"
      className="p-5 bg-[#F6F7F4] text-[#1D241F] border border-[#DCE2D7] rounded-2xl space-y-4 max-w-2xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#DCE2D7]">
        <span className="font-serif text-base font-bold text-[#1E4D3B]">chualanh.net</span>
        <span className="text-xs font-medium text-[#536058]">
          {article.category_name} · {article.reading_time_min} phút đọc
        </span>
      </div>

      <div className="space-y-2">
        <h1 className="font-serif text-xl sm:text-2xl font-semibold text-[#1D241F]">
          {article.title}
        </h1>
        <p className="text-sm leading-relaxed text-[#1D241F] bg-[#ECEFE9] border border-[#DCE2D7] rounded-xl p-3.5">
          {article.geo_direct_answer}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#DCE2D7]">
        <p className="inline-flex items-center gap-1.5 text-[11px] text-[#536058]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#1E4D3B] shrink-0" strokeWidth={1.5} aria-hidden="true" />
          <span>Ban Biên Tập chualanh.net — Giáo dục lối sống chuẩn YMYL.</span>
        </p>
        <a
          href={`/bai-viet/${encodeURIComponent(article.slug)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E4D3B] hover:underline whitespace-nowrap"
        >
          <span>Đọc toàn bài trên chualanh.net</span>
          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
