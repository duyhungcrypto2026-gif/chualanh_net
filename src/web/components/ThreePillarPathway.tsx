import React from 'react';
import { ArrowRight, Check, CheckSquare, Clock, Leaf, Utensils } from 'lucide-react';
import type { AustralianHerb, FoodItem } from '../../shared/types';
import { resolveSafeHerbCtaSlug } from '../../shared/ymyl';
import { useHabitChecklist } from '../hooks/useHabitChecklist';

export function ThreePillarPathway({
  title,
  subtitle,
  foods,
  herbs,
  circadianHabit,
  circadianDetail,
  onNavigate,
}: {
  title: string;
  subtitle: string;
  foods: FoodItem[];
  herbs: AustralianHerb[];
  circadianHabit: string;
  circadianDetail: string;
  onNavigate: (path: string) => void;
}) {
  const { commitMicroHabit, hasCommittedHabit } = useHabitChecklist();

  // Pillar 1: Prefer Q5 foods (max 3)
  const q5Foods = foods.filter((f) => f.classification === 'prefer_q5').slice(0, 3);

  // Pillar 3: STRICTLY exclude high_toxicity_risk herbs
  const safeHerbs = herbs
    .filter((h) => h.risk_level !== 'high_toxicity_risk' && Boolean(resolveSafeHerbCtaSlug(h)))
    .slice(0, 2);

  const committed = hasCommittedHabit(circadianHabit);

  return (
    <section
      aria-label="Lộ trình phối hợp 3 cột thuận tự nhiên"
      data-testid="three-pillar-pathway"
      className="sanctuary-card rounded-3xl p-6 sm:p-8 space-y-6"
    >
      <div className="space-y-1.5 border-b border-[#DCE2D7] pb-4">
        <p className="text-xs font-semibold text-[#1E4D3B]">
          Lộ trình phối hợp 3 cột · Ban Biên Tập chualanh.net
        </p>
        <h2 className="font-serif text-2xl font-semibold text-[#1D241F]">{title}</h2>
        <p className="text-sm leading-relaxed text-[#536058]">{subtitle}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Pillar 1: Q5 Nutrition */}
        <div className="bg-[#F6F7F4] border border-[#DCE2D7] rounded-2xl p-5 flex flex-col justify-between gap-4 transition-transform duration-300 ease-out hover:scale-[1.015]">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-[#1E4D3B]">
              <Utensils className="w-4 h-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span className="text-xs font-semibold">01 · Ăn uống Câu 5</span>
            </div>
            <p className="text-xs leading-relaxed text-[#536058]">
              Ưu tiên ngũ cốc nguyên hạt, gia vị lên men tự nhiên; tạm cắt nhóm Câu 3 (đường tinh
              luyện, đồ lạnh).
            </p>
            <ul className="space-y-2 pt-1">
              {q5Foods.map((food) => (
                <li key={food.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/thuc-pham/${food.slug}`)}
                    className="text-left text-sm font-semibold text-[#1D241F] hover:text-[#1E4D3B] inline-flex items-center gap-1 transition-colors"
                  >
                    <span>{food.name}</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0 text-[#1E4D3B]" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/thuc-pham')}
            className="text-left text-xs font-semibold text-[#1E4D3B] hover:underline"
          >
            Xem toàn bộ bảng Câu 3 / Câu 5
          </button>
        </div>

        {/* Pillar 2: Circadian Rhythm & Breathing */}
        <div className="bg-[#F6F7F4] border border-[#DCE2D7] rounded-2xl p-5 flex flex-col justify-between gap-4 transition-transform duration-300 ease-out hover:scale-[1.015]">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-[#1E4D3B]">
              <Clock className="w-4 h-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span className="text-xs font-semibold">02 · Nhịp sinh học &amp; Thở</span>
            </div>
            <p className="text-sm font-semibold text-[#1D241F] leading-snug">{circadianHabit}</p>
            <p className="text-xs leading-relaxed text-[#536058]">{circadianDetail}</p>
          </div>
          {!committed ? (
            <button
              type="button"
              onClick={() =>
                commitMicroHabit({
                  title: circadianHabit,
                  detail: circadianDetail,
                  timeNeeded: 'Mỗi ngày (7 ngày)',
                })
              }
              className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1E4D3B] text-white text-xs font-semibold hover:bg-[#163B2D] transition-colors"
            >
              <CheckSquare className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Tôi sẽ thử hôm nay</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('/phac-do')}
              className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E6EFE9] border border-[#BDD6C6] text-[#1E4D3B] text-xs font-semibold"
            >
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Mở trong Checklist 7 ngày</span>
            </button>
          )}
        </div>

        {/* Pillar 3: Safe Australian Herbal Support */}
        <div className="bg-[#F6F7F4] border border-[#DCE2D7] rounded-2xl p-5 flex flex-col justify-between gap-4 transition-transform duration-300 ease-out hover:scale-[1.015]">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-[#1E4D3B]">
              <Leaf className="w-4 h-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span className="text-xs font-semibold">03 · Trợ phương Úc an toàn</span>
            </div>
            <p className="text-xs leading-relaxed text-[#536058]">
              Chỉ hiển thị thảo mộc tham khảo mức an toàn chuẩn YMYL (tự động loại trừ nhóm độc tính
              cao). Không thay thế thuốc điều trị.
            </p>
            <ul className="space-y-2 pt-1">
              {safeHerbs.map((herb) => (
                <li key={herb.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/duoc-thao-uc/${herb.slug}`)}
                    className="text-left text-sm font-semibold text-[#1D241F] hover:text-[#1E4D3B] inline-flex items-center gap-1 transition-colors"
                  >
                    <span>{herb.name.split('—')[0].trim()}</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0 text-[#1E4D3B]" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/duoc-thao-uc')}
            className="text-left text-xs font-semibold text-[#1E4D3B] hover:underline"
          >
            Tra cứu Hồ sơ Dược thảo Úc
          </button>
        </div>
      </div>
    </section>
  );
}
