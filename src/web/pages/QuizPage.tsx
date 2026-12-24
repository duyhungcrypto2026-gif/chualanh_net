import React, { useMemo, useState } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { evaluateYinYangQuiz, YIN_YANG_QUIZ_QUESTIONS } from '../../shared/quiz';
import type { AustralianHerb, FoodItem, FunnelCtaMapping } from '../../shared/types';
import { FunnelCtaBox, YmylDisclaimerBanner } from '../components/CoreEditorialBlocks';
import { ThreePillarPathway } from '../components/ThreePillarPathway';

export function QuizPage({
  foods,
  herbs = [],
  ctas,
  onNavigate,
}: {
  foods: FoodItem[];
  herbs?: AustralianHerb[];
  ctas: FunnelCtaMapping[];
  onNavigate: (path: string) => void;
}) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const answeredCount = Object.keys(answers).length;
  const totalQuestions = YIN_YANG_QUIZ_QUESTIONS.length;
  const allAnswered = answeredCount === totalQuestions;
  const completionPct = Math.round((answeredCount / totalQuestions) * 100);

  const evaluation = useMemo(() => {
    if (!submitted || !allAnswered) return null;
    const scores = YIN_YANG_QUIZ_QUESTIONS.map((q) => answers[q.id] ?? 0);
    return evaluateYinYangQuiz(scores);
  }, [submitted, allAnswered, answers]);

  const recommendedFoods = useMemo(() => {
    if (!evaluation) return [];
    return foods.filter((f) => evaluation.recommendedFoodSlugs.includes(f.slug));
  }, [evaluation, foods]);

  const matchedCta = evaluation
    ? ctas.find((c) => c.cta_slug === evaluation.ctaSlug) || null
    : null;

  const handleSelect = (questionId: string, score: number) => {
    setAnswers((prev) => ({ ...prev, [questionId]: score }));
  };

  const handleReset = () => {
    setAnswers({});
    setSubmitted(false);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 space-y-8">
      <header className="space-y-3.5">
        <p className="text-xs font-semibold text-[#1E4D3B]">
          Công cụ tự lắng nghe 30 giây · Ban Biên Tập chualanh.net
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1D241F] leading-tight">
          Bữa ăn hiện tại của bạn đang nghiêng Âm hay Dương?
        </h1>
        <p className="text-base leading-[1.75] text-[#536058]">
          Chọn 5 thói quen gần đúng nhất với bữa cơm hôm nay để nhận ngay gợi ý thực phẩm Câu số 5
          và bước điều chỉnh nhịp sinh học phù hợp.
        </p>
      </header>

      {!evaluation ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (allAnswered) setSubmitted(true);
          }}
          className="space-y-6"
        >
          {/* Gentle reflection progress bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[#536058] tabular-nums">
              <span>Tiến độ tự soi chiếu</span>
              <span className="font-mono font-semibold text-[#1E4D3B]">
                {answeredCount}/{totalQuestions} câu
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#ECEFE9] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#1E4D3B] transition-[width] duration-300 ease-out"
                style={{ width: `${completionPct}%` }}
              />
            </div>
          </div>

          {YIN_YANG_QUIZ_QUESTIONS.map((q, idx) => (
            <fieldset
              key={q.id}
              className="sanctuary-card rounded-3xl p-5 sm:p-7 space-y-4"
            >
              <legend className="font-serif text-lg sm:text-xl font-semibold text-[#1D241F]">
                {idx + 1}. {q.question}
              </legend>

              <div className="space-y-2.5">
                {q.options.map((opt) => {
                  const selected = answers[q.id] === opt.score;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelect(q.id, opt.score)}
                      aria-pressed={selected}
                      className={`w-full text-left min-h-[48px] px-4 py-3.5 rounded-2xl border text-[15px] leading-snug transition-colors ${
                        selected
                          ? 'bg-[#1E4D3B] text-white border-[#1E4D3B] font-medium'
                          : 'bg-[#F6F7F4] text-[#1D241F] border-[#DCE2D7] hover:border-[#1E4D3B]/45'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
            <p className="text-sm text-[#536058] tabular-nums">
              Đã chọn <strong className="text-[#1D241F]">{answeredCount}</strong>/{totalQuestions}{' '}
              câu hỏi
            </p>
            <button
              type="submit"
              disabled={!allAnswered}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-xl bg-[#1E4D3B] text-white text-sm font-semibold hover:bg-[#163B2D] disabled:opacity-45 transition-colors"
            >
              <span>Xem kết quả quân bình</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </form>
      ) : (
        <section
          aria-label="Kết quả trắc nghiệm Âm Dương"
          data-testid="quiz-result-panel"
          className="space-y-6"
        >
          <div className="sanctuary-card rounded-3xl p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#DCE2D7] pb-4">
              <p className="text-xs font-semibold text-[#1E4D3B]">
                Kết quả định hướng bữa ăn · Điểm quân bình:{' '}
                <span className="font-mono tabular-nums">{evaluation.totalScore}</span>
              </p>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#536058] hover:text-[#1D241F]"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Làm lại trắc nghiệm</span>
              </button>
            </div>

            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1D241F]">
              {evaluation.title}
            </h2>
            <p className="text-base leading-relaxed text-[#536058]">{evaluation.summary}</p>

            <div className="bg-[#E6EFE9] border border-[#BDD6C6] rounded-2xl p-5 space-y-1.5">
              <p className="text-xs font-semibold text-[#1E4D3B]">
                Hành động đổi thói quen ngay hôm nay
              </p>
              <p className="text-[15px] font-medium text-[#1D241F]">{evaluation.dailyMicroSwap}</p>
            </div>

            {recommendedFoods.length > 0 && (
              <div className="space-y-3 pt-2">
                <h3 className="font-serif text-xl font-semibold text-[#1D241F]">
                  Thực phẩm Câu số 5 nên ưu tiên tuần này
                </h3>
                <ul className="divide-y divide-[#DCE2D7] border-t border-[#DCE2D7]">
                  {recommendedFoods.map((food) => (
                    <li key={food.id} className="py-3.5 space-y-1">
                      <a
                        href={`/thuc-pham/${food.slug}`}
                        onClick={(e) => {
                          if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                            e.preventDefault();
                            onNavigate(`/thuc-pham/${food.slug}`);
                          }
                        }}
                        className="font-semibold text-[#1D241F] hover:text-[#1E4D3B] hover:underline transition-colors"
                      >
                        {food.name}
                      </a>
                      <p className="text-sm text-[#536058]">{food.cooking_tip}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate('/phac-do')}
                className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl border border-[#1E4D3B] text-[#1E4D3B] text-sm font-semibold hover:bg-[#E6EFE9]/60 transition-colors"
              >
                <span>Mở Checklist Phác đồ 7 ngày</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
          </div>

          <ThreePillarPathway
            title="Lộ trình 3 cột cá nhân hóa từ kết quả trắc nghiệm"
            subtitle="Áp dụng nhẹ nhàng trong 7 ngày tới theo nhịp sinh học thực tế của gia đình bạn."
            foods={recommendedFoods.length > 0 ? recommendedFoods : foods}
            herbs={herbs}
            circadianHabit={evaluation.dailyMicroSwap}
            circadianDetail="Kết hợp ăn tối trước 18:30, hít thở cơ hoành 4 thì 5 phút mỗi trưa và lên giường trước 22:30."
            onNavigate={onNavigate}
          />

          <FunnelCtaBox cta={matchedCta} fallbackSlug={evaluation.ctaSlug} />
        </section>
      )}

      <YmylDisclaimerBanner compact />
    </div>
  );
}
