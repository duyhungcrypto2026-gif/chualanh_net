import React, { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { FoodClassification, FoodItem, FunnelCtaMapping } from '../../shared/types';
import { EDITORIAL_IMAGES } from '../../data/seedData';
import {
  EditorialImage,
  FunnelCtaBox,
  YmylDisclaimerBanner,
} from '../components/CoreEditorialBlocks';
import { EvidenceBadge } from '../components/TrustSignals';

type FilterTab = 'all' | FoodClassification;

const CLASSIFICATION_LABELS: Record<FoodClassification, string> = {
  prefer_q5: 'Câu số 5 · Nên ưu tiên',
  avoid_q3: 'Câu số 3 · Nên tạm tránh',
  conditional: 'Dùng có điều kiện',
};

const YIN_YANG_LABELS: Record<FoodItem['yin_yang_score'], string> = {
  strongly_yin: 'Âm mạnh',
  yin: 'Hơi Âm',
  balanced: 'Quân bình',
  yang: 'Hơi Dương',
  strongly_yang: 'Dương mạnh',
};

export function FoodsPage({
  foods,
  ctas,
  onNavigate,
}: {
  foods: FoodItem[];
  ctas: FunnelCtaMapping[];
  onNavigate?: (path: string) => void;
}) {
  const [filter, setFilter] = useState<FilterTab>('all');

  const handleDetailNav = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (onNavigate && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      onNavigate(path);
    }
  };

  const filtered = useMemo(() => {
    if (filter === 'all') return foods;
    return foods.filter((f) => f.classification === filter);
  }, [foods, filter]);

  const foodCta = ctas.find((c) => c.cta_slug === 'mua-thuc-pham-cau-5') || null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 space-y-12">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        <div className="lg:col-span-7 space-y-4">
          <p className="text-xs font-semibold text-[#1E4D3B]">
            Thực dưỡng hiện đại · Ban Biên Tập chualanh.net
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1D241F] leading-tight">
            Tra cứu Thực phẩm Câu số 3 &amp; Câu số 5
          </h1>
          <p className="text-base leading-[1.75] text-[#536058] max-w-2xl">
            Lọc nhanh thực phẩm theo nhóm ưu tiên hằng ngày (Câu 5), nhóm nên tạm giảm trong giai
            đoạn lập lại quân bình (Câu 3) và nhóm dùng linh hoạt theo thể trạng.
          </p>
        </div>
        <div className="lg:col-span-5 rounded-3xl overflow-hidden border border-[#DCE2D7] bg-[#FCFDFB]">
          <EditorialImage
            src={EDITORIAL_IMAGES.foods}
            alt="Gạo lứt đỏ nguyên cám, muối mè đen, tương Miso và củ sen tươi"
            aspectClass="aspect-[4/3]"
          />
        </div>
      </section>

      {/* Interactive Segmented Filter Controls */}
      <div
        role="tablist"
        aria-label="Lọc nhóm thực phẩm thực dưỡng"
        className="flex flex-wrap items-center gap-2 p-1.5 bg-[#ECEFE9] border border-[#DCE2D7] rounded-2xl w-full sm:w-fit"
      >
        {(
          [
            { id: 'all', label: `Tất cả (${foods.length})` },
            {
              id: 'prefer_q5',
              label: `Câu 5 · Ưu tiên (${foods.filter((f) => f.classification === 'prefer_q5').length})`,
            },
            {
              id: 'avoid_q3',
              label: `Câu 3 · Tạm tránh (${foods.filter((f) => f.classification === 'avoid_q3').length})`,
            },
            {
              id: 'conditional',
              label: `Có điều kiện (${foods.filter((f) => f.classification === 'conditional').length})`,
            },
          ] as Array<{ id: FilterTab; label: string }>
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(tab.id)}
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

      {/* Food Cards Grid */}
      <section aria-label="Danh sách thực phẩm" className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filtered.map((item) => {
          const isAvoid = item.classification === 'avoid_q3';
          return (
            <article
              key={item.id}
              className="sanctuary-card sanctuary-card-interactive rounded-2xl p-6 sm:p-7 flex flex-col justify-between space-y-5"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={
                      isAvoid ? 'font-semibold text-[#9A3434]' : 'font-semibold text-[#1E4D3B]'
                    }
                  >
                    {CLASSIFICATION_LABELS[item.classification]}
                  </span>
                  <span aria-hidden="true" className="text-[#536058]">
                    ·
                  </span>
                  <span className="text-[#536058]">
                    Tính chất: {YIN_YANG_LABELS[item.yin_yang_score]}
                  </span>
                  <span aria-hidden="true" className="text-[#536058]">
                    ·
                  </span>
                  <span className="text-[#536058]">{item.food_group}</span>
                </div>

                <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#1D241F]">
                  <a
                    href={`/thuc-pham/${item.slug}`}
                    onClick={(e) => handleDetailNav(e, `/thuc-pham/${item.slug}`)}
                    className="hover:text-[#1E4D3B] transition-colors"
                  >
                    {item.name}
                  </a>
                </h2>
                <div>
                  <EvidenceBadge kind="food" classification={item.classification} />
                </div>
                <p className="text-[15px] leading-relaxed text-[#536058]">{item.summary}</p>
              </div>

              <div className="pt-4 border-t border-[#DCE2D7] space-y-2.5 text-sm">
                <p className="text-[#1D241F] leading-relaxed">
                  <strong className="font-semibold">Cách chế biến &amp; áp dụng: </strong>
                  {item.cooking_tip}
                </p>
                {item.caution_note && (
                  <p className="text-[#536058] leading-relaxed">
                    <strong className="font-semibold text-[#1D241F]">Lưu ý thể trạng: </strong>
                    {item.caution_note}
                  </p>
                )}
                <div className="pt-2">
                  <a
                    href={`/thuc-pham/${item.slug}`}
                    onClick={(e) => handleDetailNav(e, `/thuc-pham/${item.slug}`)}
                    data-testid={`food-detail-link-${item.slug}`}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1E4D3B] hover:underline"
                  >
                    <span>Xem hồ sơ chi tiết</span>
                    <ArrowRight className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                  </a>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      <FunnelCtaBox cta={foodCta} fallbackSlug="mua-thuc-pham-cau-5" />
      <YmylDisclaimerBanner />
    </div>
  );
}
