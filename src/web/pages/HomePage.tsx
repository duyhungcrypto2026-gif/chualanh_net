import React, { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, CheckSquare, Compass, Leaf, Search, Utensils, X } from 'lucide-react';
import type { Article, FunnelCtaMapping, SearchResult } from '../../shared/types';
import { EDITORIAL_IMAGES } from '../../data/seedData';
import { apiClient } from '../services/api';
import {
  EditorialImage,
  FunnelCtaBox,
  MicroHabitSwapCard,
  YmylDisclaimerBanner,
} from '../components/CoreEditorialBlocks';

export function HomePage({
  articles,
  ctas,
  onNavigate,
}: {
  articles: Article[];
  ctas: FunnelCtaMapping[];
  onNavigate: (path: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setHasSearched(false);
      return;
    }

    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const res = await apiClient.search(trimmed);
        setResults(res.items);
        setHasSearched(true);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 180);

    return () => window.clearTimeout(timer);
  }, [query]);

  const leadArticle = articles[0] || null;
  const secondaryArticles = articles.slice(1);
  const mainCta = ctas.find((c) => c.cta_slug === 'mua-thuc-pham-cau-5') || null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 space-y-14">
      {/* 1. Editorial 2-Column Marquee Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
          <p className="text-xs font-medium tracking-wide text-[#57534A]">
            Ban Biên Tập chualanh.net · Tri thức lối sống thuận tự nhiên
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-semibold leading-[1.12] text-[#1C1B18]">
            Quân bình bữa cơm và nhịp sinh học từ một thói quen nhỏ mỗi ngày
          </h1>
          <p className="text-base sm:text-[17px] leading-relaxed text-[#57534A] max-w-xl">
            Thư viện tri thức độc lập chuẩn minh bạch YMYL giúp bạn tra cứu thực phẩm Câu 3 &amp;
            Câu 5, hồ sơ an toàn dược thảo Úc và thực hành phác đồ 7 bước thuận tự nhiên trên điện
            thoại.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('/trac-nghiem')}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-lg bg-[#1A4731] text-white text-sm font-semibold hover:bg-[#133524] transition-colors whitespace-nowrap"
            >
              <Compass className="w-4 h-4" aria-hidden="true" />
              <span>Trắc nghiệm Âm – Dương 30 giây</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/thuc-pham')}
              className="inline-flex items-center justify-center gap-1.5 min-h-[48px] px-4 py-3 text-sm font-semibold text-[#1A4731] hover:underline whitespace-nowrap"
            >
              <span>Tra cứu thực phẩm Câu 5</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 flex">
          <div className="w-full rounded-2xl overflow-hidden border border-[#E2DDD2] bg-[#EFECE4]">
            <EditorialImage
              src={EDITORIAL_IMAGES.hero}
              alt="Mâm cơm thực dưỡng hiện đại với gạo lứt đỏ muối mè, canh củ sen và trà ấm"
              aspectClass="aspect-[16/10] lg:aspect-auto lg:h-full"
              eager
            />
          </div>
        </div>
      </section>

      {/* 2. Fast Accent-Insensitive Vietnamese FTS Search Bar */}
      <section
        aria-label="Tìm kiếm tri thức toàn trang"
        className="bg-white border border-[#E2DDD2] rounded-2xl p-5 sm:p-7 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <label htmlFor="global-fts-search" className="font-serif text-xl font-semibold text-[#1C1B18]">
            Tra cứu nhanh không dấu toàn thư viện
          </label>
          <span className="text-xs text-[#57534A]">
            Ví dụ: gao lut, miso, hat mo dang, ngu gio vang, trao nguoc
          </span>
        </div>

        <div className="relative flex items-center">
          <Search
            className="w-5 h-5 text-[#57534A] absolute left-3.5 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="global-fts-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Nhập tên thực phẩm, thảo mộc, phác đồ hoặc triệu chứng..."
            className="w-full min-h-[48px] pl-11 pr-11 py-3 rounded-xl border border-[#D8D1C2] bg-[#F8F6F1] text-base text-[#1C1B18] placeholder:text-[#57534A]/70 focus:outline-none focus:border-[#1A4731]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Xóa từ khóa tìm kiếm"
              className="absolute right-2 min-h-[40px] min-w-[40px] flex items-center justify-center text-[#57534A] hover:text-[#1C1B18]"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {searching && <p className="text-sm text-[#57534A]">Đang tra cứu chỉ mục tiếng Việt...</p>}

        {!searching && hasSearched && results.length === 0 && (
          <p className="text-sm text-[#57534A]">
            Không tìm thấy mục nào khớp với &ldquo;{query}&rdquo;. Hãy thử từ khóa ngắn hơn như{' '}
            <em>gao lut</em> hoặc <em>immune</em>.
          </p>
        )}

        {results.length > 0 && (
          <ul
            aria-label="Kết quả tìm kiếm"
            className="divide-y divide-[#E2DDD2] border-t border-[#E2DDD2] pt-2"
          >
            {results.map((item) => (
              <li key={`${item.entity_type}-${item.entity_id}`}>
                <button
                  type="button"
                  onClick={() => onNavigate(item.route)}
                  className="w-full text-left py-3.5 px-2 hover:bg-[#F8F6F1] rounded-lg transition-colors flex items-start justify-between gap-4"
                >
                  <div className="space-y-1">
                    <p className="text-xs text-[#57534A]">{item.meta}</p>
                    <p className="font-serif text-base font-semibold text-[#1C1B18]">{item.title}</p>
                    <p className="text-sm text-[#57534A] line-clamp-2">{item.excerpt}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#1A4731] shrink-0 mt-1" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 3. Three Domain Pillars */}
      <section aria-label="Ba trụ cột thực hành" className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <button
          type="button"
          onClick={() => onNavigate('/thuc-pham')}
          className="text-left bg-white border border-[#E2DDD2] rounded-xl p-6 hover:border-[#1A4731]/50 transition-colors flex flex-col justify-between gap-4"
        >
          <div className="space-y-2.5">
            <Utensils className="w-5 h-5 text-[#1A4731]" aria-hidden="true" />
            <h2 className="font-serif text-xl font-semibold text-[#1C1B18]">
              01. Thực phẩm Câu 3 &amp; Câu 5
            </h2>
            <p className="text-[15px] leading-relaxed text-[#57534A]">
              Phân biệt rõ nhóm nên tạm tránh và nhóm ngũ cốc, rau củ ấm nên ưu tiên kèm cách nấu
              giữ trọn dưỡng chất.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1A4731]">
            Mở bảng tra cứu <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('/duoc-thao-uc')}
          className="text-left bg-white border border-[#E2DDD2] rounded-xl p-6 hover:border-[#1A4731]/50 transition-colors flex flex-col justify-between gap-4"
        >
          <div className="space-y-2.5">
            <Leaf className="w-5 h-5 text-[#1A4731]" aria-hidden="true" />
            <h2 className="font-serif text-xl font-semibold text-[#1C1B18]">
              02. Hồ sơ Dược thảo Úc
            </h2>
            <p className="text-[15px] leading-relaxed text-[#57534A]">
              Tra cứu theo hệ cơ quan, mức giá tham khảo và cảnh báo nghiêm ngặt đối với nguyên liệu
              độc tính cao như Hạt mơ đắng.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1A4731]">
            Xem hồ sơ thảo mộc <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('/phac-do')}
          className="text-left bg-white border border-[#E2DDD2] rounded-xl p-6 hover:border-[#1A4731]/50 transition-colors flex flex-col justify-between gap-4"
        >
          <div className="space-y-2.5">
            <CheckSquare className="w-5 h-5 text-[#1A4731]" aria-hidden="true" />
            <h2 className="font-serif text-xl font-semibold text-[#1C1B18]">
              03. Phác đồ &amp; Checklist 7 ngày
            </h2>
            <p className="text-[15px] leading-relaxed text-[#57534A]">
              Đánh dấu tiến độ 7 thói quen quân bình và nghi thức ngủ khung giờ vàng 22h–02h lưu
              ngay trên trình duyệt.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1A4731]">
            Bắt đầu checklist <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </span>
        </button>
      </section>

      {/* 4. Editorial Front-Page Lead & Secondary Articles */}
      {leadArticle && (
        <section aria-label="Tạp chí tri thức mới nhất" className="space-y-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E2DDD2] pb-4">
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1B18]">
              Chuyên đề từ Ban Biên Tập
            </h2>
            <span className="text-xs text-[#57534A]">
              {articles.length} bài viết chuẩn minh bạch YMYL
            </span>
          </div>

          {/* Lead Story */}
          <article className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white border border-[#E2DDD2] rounded-2xl overflow-hidden">
            <div className="lg:col-span-6">
              <EditorialImage
                src={leadArticle.cover_image_url}
                alt={leadArticle.title}
                aspectClass="aspect-[16/10] lg:aspect-auto lg:h-full"
              />
            </div>
            <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534A]">
                  <span>{leadArticle.category_name}</span>
                  <span aria-hidden="true">·</span>
                  <span>{leadArticle.author_name}</span>
                  <span aria-hidden="true">·</span>
                  <span>{leadArticle.reading_time_min} phút đọc</span>
                </div>
                <h3 className="font-serif text-2xl sm:text-3xl font-semibold leading-snug text-[#1C1B18]">
                  <button
                    type="button"
                    onClick={() => onNavigate(`/bai-viet/${leadArticle.slug}`)}
                    className="text-left hover:text-[#1A4731] transition-colors"
                  >
                    {leadArticle.title}
                  </button>
                </h3>
                <p className="text-[15px] sm:text-base leading-relaxed text-[#57534A]">
                  {leadArticle.excerpt}
                </p>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate(`/bai-viet/${leadArticle.slug}`)}
                  className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-[#1A4731] text-white text-sm font-semibold hover:bg-[#133524] transition-colors"
                >
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                  <span>Đọc bài chuyên đề</span>
                </button>
              </div>
            </div>
          </article>

          {/* Secondary Editorial Grid */}
          {secondaryArticles.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {secondaryArticles.map((art) => (
                <article
                  key={art.id}
                  className="bg-white border border-[#E2DDD2] rounded-xl overflow-hidden flex flex-col"
                >
                  <EditorialImage src={art.cover_image_url} alt={art.title} aspectClass="aspect-[16/9]" />
                  <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534A]">
                        <span>{art.category_name}</span>
                        <span aria-hidden="true">·</span>
                        <span>{art.reading_time_min} phút đọc</span>
                      </div>
                      <h3 className="font-serif text-xl font-semibold leading-snug text-[#1C1B18]">
                        <button
                          type="button"
                          onClick={() => onNavigate(`/bai-viet/${art.slug}`)}
                          className="text-left hover:text-[#1A4731] transition-colors"
                        >
                          {art.title}
                        </button>
                      </h3>
                      <p className="text-[15px] leading-relaxed text-[#57534A]">{art.excerpt}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/bai-viet/${art.slug}`)}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1A4731] hover:underline self-start"
                    >
                      <span>Đọc tiếp</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* Featured Micro Habit Swap */}
          <MicroHabitSwapCard swap={leadArticle.micro_habit_swap} />
        </section>
      )}

      <FunnelCtaBox cta={mainCta} fallbackSlug="mua-thuc-pham-cau-5" />
      <YmylDisclaimerBanner />
    </div>
  );
}
