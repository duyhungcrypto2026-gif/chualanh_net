import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckSquare,
  Compass,
  Leaf,
  Search,
  Utensils,
  X,
} from 'lucide-react';
import type { Article, FunnelCtaMapping, SearchResult } from '../../shared/types';
import { EDITORIAL_IMAGES } from '../../data/seedData';
import { apiClient } from '../services/api';
import {
  EditorialImage,
  FunnelCtaBox,
  MicroHabitSwapCard,
  YmylDisclaimerBanner,
} from '../components/CoreEditorialBlocks';
import { BreathingSanctuaryCard } from '../components/BreathingSanctuaryCard';

const HOME_SEARCH_PROMPTS = [
  'gao lut',
  'miso',
  'ngu gio vang',
  'hat mo dang',
  'trao nguoc',
];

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
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [visibleCount, setVisibleCount] = useState<number>(6);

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

  const categories = Array.from(
    new Map(
      articles.map((a) => [a.category_name || 'Thực dưỡng hiện đại', a.category_name || 'Thực dưỡng hiện đại'])
    ).values()
  );

  const filteredArticles =
    activeCategory === 'all'
      ? articles
      : articles.filter((a) => (a.category_name || 'Thực dưỡng hiện đại') === activeCategory);

  const leadArticle = filteredArticles[0] || articles[0] || null;
  const allSecondaryArticles = filteredArticles.slice(1);
  const secondaryArticles = allSecondaryArticles.slice(0, visibleCount);
  const remainingCount = Math.max(0, allSecondaryArticles.length - secondaryArticles.length);
  const mainCta = ctas.find((c) => c.cta_slug === 'mua-thuc-pham-cau-5') || null;

  return (
    <div className="space-y-16 sm:space-y-20">
      {/* 1. Serene Nature-Sanctuary Editorial Hero */}
      <div className="sanctuary-mist-hero border-b border-[#DCE2D7]/80">
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-7 pb-10 sm:pt-14 sm:pb-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-5 sm:space-y-6">
            <p className="text-xs sm:text-[13px] font-medium text-[#536058]">
              Ban Biên Tập chualanh.net · Tri thức lối sống thuận tự nhiên
            </p>
            <h1 className="font-serif text-[34px] sm:text-5xl font-semibold leading-[1.12] text-[#1D241F]">
              Quân bình bữa cơm và nhịp sinh học từ một thói quen nhỏ mỗi ngày
            </h1>
            <p className="text-[15px] sm:text-[17px] leading-[1.75] text-[#536058] max-w-xl">
              Thư viện tri thức độc lập chuẩn minh bạch YMYL giúp bạn tra cứu thực phẩm Câu 3 &amp;
              Câu 5, hồ sơ an toàn dược thảo Úc và thực hành phác đồ 7 bước thuận tự nhiên nhẹ nhàng
              mỗi ngày.
            </p>

            <div className="flex flex-wrap items-center gap-3 sm:gap-4 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('/trac-nghiem')}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-xl bg-[#1E4D3B] text-white text-sm font-semibold hover:bg-[#163B2D] transition-colors whitespace-nowrap"
              >
                <Compass className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                <span>Trắc nghiệm Âm – Dương 30 giây</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/thuc-pham')}
                className="inline-flex items-center justify-center gap-1.5 min-h-[48px] px-3 sm:px-4 py-3 text-sm font-semibold text-[#1E4D3B] hover:underline whitespace-nowrap"
              >
                <span>Tra cứu thực phẩm Câu 5</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>

            <div className="pt-3 border-t border-[#DCE2D7] flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#536058]">
              <span>Không cần tài khoản</span>
              <span aria-hidden="true" className="hidden sm:inline">
                ·
              </span>
              <span>Lưu checklist ngay trên thiết bị</span>
              <span aria-hidden="true" className="hidden sm:inline">
                ·
              </span>
              <span>Minh bạch ranh giới YMYL</span>
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col">
            <figure className="w-full h-full flex flex-col justify-between rounded-3xl overflow-hidden border border-[#DCE2D7] bg-[#FCFDFB]">
              <div className="flex-1">
                <EditorialImage
                  src={EDITORIAL_IMAGES.hero}
                  alt="Mâm cơm thực dưỡng hiện đại với gạo lứt đỏ muối mè, canh củ sen và trà ấm"
                  aspectClass="aspect-[16/10] lg:aspect-auto lg:h-full"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  eager
                />
              </div>
              <figcaption className="px-5 py-3 bg-[#FCFDFB] border-t border-[#DCE2D7] text-xs font-serif italic text-[#536058]">
                Bữa cơm ấm bụng, nhai chậm và lắng nghe cơ thể — nền tảng tự phục hồi bền vững.
              </figcaption>
            </figure>
          </div>
        </section>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-16 sm:space-y-20">
        {/* 2. Fast Accent-Insensitive Vietnamese FTS Search Bar */}
        <section
          aria-label="Tìm kiếm tri thức toàn trang"
          className="sanctuary-card rounded-3xl p-6 sm:p-8 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
            <label
              htmlFor="global-fts-search"
              className="font-serif text-xl sm:text-2xl font-semibold text-[#1D241F]"
            >
              Tra cứu nhanh không dấu toàn thư viện
            </label>
            <span className="text-xs text-[#536058]">
              Thực phẩm · Dược thảo Úc · Phác đồ · Chuyên đề
            </span>
          </div>

          <div className="relative flex items-center">
            <Search
              className="w-5 h-5 text-[#536058] absolute left-4 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="global-fts-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nhập tên thực phẩm, thảo mộc, phác đồ hoặc triệu chứng..."
              className="w-full min-h-[50px] pl-12 pr-11 py-3 rounded-2xl border border-[#C8D2C2] bg-[#F6F7F4] text-base text-[#1D241F] placeholder:text-[#536058]/75 focus:outline-none focus:border-[#1E4D3B] transition-colors"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute right-2 min-h-[40px] min-w-[40px] flex items-center justify-center text-[#536058] hover:text-[#1D241F]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {!query && (
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <span className="text-xs text-[#536058] mr-1">Gợi ý nhanh:</span>
              {HOME_SEARCH_PROMPTS.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => setQuery(term)}
                  className="min-h-[34px] px-3 py-1 rounded-xl border border-[#DCE2D7] bg-[#F6F7F4] text-xs font-medium text-[#536058] hover:border-[#1E4D3B]/45 hover:text-[#1E4D3B] transition-colors"
                >
                  {term}
                </button>
              ))}
            </div>
          )}

          {searching && <p className="text-sm text-[#536058]">Đang tra cứu chỉ mục tiếng Việt...</p>}

          {!searching && hasSearched && results.length === 0 && (
            <p className="text-sm text-[#536058]">
              Không tìm thấy mục nào khớp với &ldquo;{query}&rdquo;. Hãy thử từ khóa ngắn hơn như{' '}
              <em>gao lut</em> hoặc <em>immune</em>.
            </p>
          )}

          {results.length > 0 && (
            <ul
              aria-label="Kết quả tìm kiếm"
              className="divide-y divide-[#DCE2D7] border-t border-[#DCE2D7] pt-2"
            >
              {results.map((item) => (
                <li key={`${item.entity_type}-${item.entity_id}`}>
                  <button
                    type="button"
                    onClick={() => onNavigate(item.route)}
                    className="w-full text-left py-3.5 px-3 hover:bg-[#F6F7F4] rounded-xl transition-colors flex items-start justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <p className="text-xs text-[#536058]">{item.meta}</p>
                      <p className="font-serif text-base font-semibold text-[#1D241F]">{item.title}</p>
                      <p className="text-sm text-[#536058] line-clamp-2">{item.excerpt}</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#1E4D3B] shrink-0 mt-1" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* 3. Three Domain Pillars */}
        <section aria-label="Ba trụ cột thực hành" className="space-y-6">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#1E4D3B]">Thực hành thuận tự nhiên</p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1D241F]">
              Ba trụ cột chăm sóc thân – tâm hằng ngày
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <button
              type="button"
              onClick={() => onNavigate('/thuc-pham')}
              className="sanctuary-card sanctuary-card-interactive text-left rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#E6EFE9] flex items-center justify-center text-[#1E4D3B]">
                  <Utensils className="w-5 h-5" strokeWidth={1.5} aria-hidden="true" />
                </div>
                <div className="space-y-2">
                  <p className="font-mono text-xs text-[#536058]">01 · Ăn lành</p>
                  <h3 className="font-serif text-xl font-semibold text-[#1D241F]">
                    Thực phẩm Câu 3 &amp; Câu 5
                  </h3>
                  <p className="text-[15px] leading-relaxed text-[#536058]">
                    Phân biệt rõ nhóm nên tạm tránh và nhóm ngũ cốc, rau củ ấm nên ưu tiên kèm cách
                    nấu giữ trọn dưỡng chất.
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1E4D3B]">
                Mở bảng tra cứu <ArrowRight className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/duoc-thao-uc')}
              className="sanctuary-card sanctuary-card-interactive text-left rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#E6EFE9] flex items-center justify-center text-[#1E4D3B]">
                  <Leaf className="w-5 h-5" strokeWidth={1.5} aria-hidden="true" />
                </div>
                <div className="space-y-2">
                  <p className="font-mono text-xs text-[#536058]">02 · An toàn thảo mộc</p>
                  <h3 className="font-serif text-xl font-semibold text-[#1D241F]">
                    Hồ sơ Dược thảo Úc
                  </h3>
                  <p className="text-[15px] leading-relaxed text-[#536058]">
                    Tra cứu theo hệ cơ quan, mức giá tham khảo và cảnh báo nghiêm ngặt đối với nguyên
                    liệu độc tính cao như Hạt mơ đắng.
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1E4D3B]">
                Xem hồ sơ thảo mộc <ArrowRight className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/phac-do')}
              className="sanctuary-card sanctuary-card-interactive text-left rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#E6EFE9] flex items-center justify-center text-[#1E4D3B]">
                  <CheckSquare className="w-5 h-5" strokeWidth={1.5} aria-hidden="true" />
                </div>
                <div className="space-y-2">
                  <p className="font-mono text-xs text-[#536058]">03 · Nhịp sinh học</p>
                  <h3 className="font-serif text-xl font-semibold text-[#1D241F]">
                    Phác đồ &amp; Checklist 7 ngày
                  </h3>
                  <p className="text-[15px] leading-relaxed text-[#536058]">
                    Đánh dấu tiến độ 7 thói quen quân bình và nghi thức ngủ khung giờ vàng 22h–02h
                    lưu ngay trên trình duyệt.
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1E4D3B]">
                Bắt đầu checklist <ArrowRight className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
              </span>
            </button>
          </div>
        </section>

        {/* 4. Interactive 1-Minute Guided Breathing Sanctuary */}
        <BreathingSanctuaryCard onNavigate={onNavigate} />

        {/* 5. Editorial Front-Page Lead & Secondary Articles */}
        {leadArticle && (
          <section aria-label="Tạp chí tri thức mới nhất" className="space-y-8">
            <div className="space-y-4 border-b border-[#DCE2D7] pb-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1D241F]">
                  Chuyên đề từ Ban Biên Tập
                </h2>
                <span className="text-xs text-[#536058]">
                  {filteredArticles.length} / {articles.length} bài viết chuẩn minh bạch YMYL
                </span>
              </div>

              {categories.length > 1 && (
                <div
                  role="tablist"
                  aria-label="Lọc chuyên đề theo trụ cột"
                  className="flex flex-wrap items-center gap-2"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeCategory === 'all'}
                    onClick={() => {
                      setActiveCategory('all');
                      setVisibleCount(6);
                    }}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                      activeCategory === 'all'
                        ? 'bg-[#1E4D3B] text-white border-[#1E4D3B]'
                        : 'bg-[#FCFDFB] text-[#536058] border-[#DCE2D7] hover:border-[#1E4D3B]'
                    }`}
                  >
                    Tất cả ({articles.length})
                  </button>
                  {categories.map((cat) => {
                    const count = articles.filter(
                      (a) => (a.category_name || 'Thực dưỡng hiện đại') === cat
                    ).length;
                    const active = activeCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => {
                          setActiveCategory(cat);
                          setVisibleCount(6);
                        }}
                        className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                          active
                            ? 'bg-[#1E4D3B] text-white border-[#1E4D3B]'
                            : 'bg-[#FCFDFB] text-[#536058] border-[#DCE2D7] hover:border-[#1E4D3B]'
                        }`}
                      >
                        {cat} ({count})
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Lead Story */}
            <article className="group sanctuary-card sanctuary-card-interactive grid grid-cols-1 lg:grid-cols-12 gap-0 items-stretch rounded-3xl overflow-hidden">
              <div className="lg:col-span-6">
                <EditorialImage
                  src={leadArticle.cover_image_url}
                  alt={leadArticle.title}
                  aspectClass="aspect-[16/10] lg:aspect-auto lg:h-full"
                  hoverZoom
                />
              </div>
              <div className="lg:col-span-6 p-6 sm:p-9 flex flex-col justify-between space-y-6">
                <div className="space-y-3.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#536058]">
                    <span className="font-semibold text-[#1E4D3B]">
                      {leadArticle.category_name}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{leadArticle.author_name}</span>
                    <span aria-hidden="true">·</span>
                    <span>{leadArticle.reading_time_min} phút đọc</span>
                  </div>
                  <h3 className="font-serif text-2xl sm:text-3xl font-semibold leading-snug text-[#1D241F]">
                    <button
                      type="button"
                      onClick={() => onNavigate(`/bai-viet/${leadArticle.slug}`)}
                      className="text-left hover:text-[#1E4D3B] transition-colors"
                    >
                      {leadArticle.title}
                    </button>
                  </h3>
                  <p className="text-[15px] sm:text-base leading-relaxed text-[#536058]">
                    {leadArticle.excerpt}
                  </p>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => onNavigate(`/bai-viet/${leadArticle.slug}`)}
                    className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1E4D3B] text-white text-sm font-semibold hover:bg-[#163B2D] transition-colors"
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
                    className="group sanctuary-card sanctuary-card-interactive rounded-2xl overflow-hidden flex flex-col"
                  >
                    <EditorialImage
                      src={art.cover_image_url}
                      alt={art.title}
                      aspectClass="aspect-[16/9]"
                      hoverZoom
                    />
                    <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between space-y-5">
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#536058]">
                          <span className="font-semibold text-[#1E4D3B]">{art.category_name}</span>
                          <span aria-hidden="true">·</span>
                          <span>{art.reading_time_min} phút đọc</span>
                        </div>
                        <h3 className="font-serif text-xl font-semibold leading-snug text-[#1D241F]">
                          <button
                            type="button"
                            onClick={() => onNavigate(`/bai-viet/${art.slug}`)}
                            className="text-left hover:text-[#1E4D3B] transition-colors"
                          >
                            {art.title}
                          </button>
                        </h3>
                        <p className="text-[15px] leading-relaxed text-[#536058]">{art.excerpt}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate(`/bai-viet/${art.slug}`)}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1E4D3B] hover:underline self-start"
                      >
                        <span>Đọc tiếp</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {remainingCount > 0 && (
              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  data-testid="load-more-articles"
                  onClick={() => setVisibleCount((n) => n + 12)}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-xl border border-[#DCE2D7] bg-[#FCFDFB] text-sm font-semibold text-[#1E4D3B] hover:border-[#1E4D3B] hover:bg-[#ECEFE9] transition-colors"
                >
                  <span>Xem thêm chuyên đề ({remainingCount} bài còn lại)</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>
            )}

            {/* Featured Micro Habit Swap */}
            {leadArticle.micro_habit_swap?.after && (
              <MicroHabitSwapCard swap={leadArticle.micro_habit_swap} onNavigate={onNavigate} />
            )}
          </section>
        )}

        <FunnelCtaBox cta={mainCta} fallbackSlug="mua-thuc-pham-cau-5" />
        <YmylDisclaimerBanner />
      </div>
    </div>
  );
}
