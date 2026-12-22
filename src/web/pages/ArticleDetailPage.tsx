import React, { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { Article, FunnelCtaMapping, SeoGeoMetadata } from '../../shared/types';
import { apiClient } from '../services/api';
import {
  EditorialImage,
  FunnelCtaBox,
  MicroHabitSwapCard,
  YmylDisclaimerBanner,
} from '../components/CoreEditorialBlocks';

/**
 * Safe Markdown block renderer using structured React JSX elements (zero dangerouslySetInnerHTML).
 */
function SafeMarkdownContent({ markdown }: { markdown: string }) {
  const blocks = markdown
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  const renderInlineBold = (text: string) => {
    const parts = text.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={idx} className="font-semibold text-[#1C1B18]">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  return (
    <div className="space-y-5 text-base sm:text-[17px] leading-[1.8] text-[#1C1B18]">
      {blocks.map((block, index) => {
        if (block.startsWith('## ')) {
          return (
            <h2
              key={index}
              className="font-serif text-2xl font-semibold text-[#1C1B18] pt-4"
            >
              {block.slice(3)}
            </h2>
          );
        }
        if (block.startsWith('### ')) {
          return (
            <h3
              key={index}
              className="font-serif text-xl font-semibold text-[#1C1B18] pt-3"
            >
              {block.slice(4)}
            </h3>
          );
        }
        const lines = block.split('\n');
        if (lines.every((l) => l.trim().startsWith('- ') || /^\d+\.\s/.test(l.trim()))) {
          const ordered = /^\d+\.\s/.test(lines[0].trim());
          const ListTag = ordered ? 'ol' : 'ul';
          return (
            <ListTag
              key={index}
              className={`space-y-2.5 pl-6 ${ordered ? 'list-decimal' : 'list-disc'}`}
            >
              {lines.map((line, li) => (
                <li key={li} className="text-[#1C1B18]">
                  {renderInlineBold(line.trim().replace(/^(- |\d+\.\s)/, ''))}
                </li>
              ))}
            </ListTag>
          );
        }
        return <p key={index}>{renderInlineBold(block)}</p>;
      })}
    </div>
  );
}

export function ArticleDetailPage({
  slug,
  fallbackArticles,
  ctas,
  onNavigate,
}: {
  slug: string;
  fallbackArticles: Article[];
  ctas: FunnelCtaMapping[];
  onNavigate: (path: string) => void;
}) {
  const [article, setArticle] = useState<Article | null>(
    () => fallbackArticles.find((a) => a.slug === slug) || null
  );
  const [seo, setSeo] = useState<SeoGeoMetadata | null>(null);
  const [loading, setLoading] = useState(!article);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiClient
      .getArticleBySlug(slug)
      .then((res) => {
        if (!active) return;
        setArticle(res.item);
        setSeo(res.seo);
      })
      .catch(() => {
        if (!active) return;
        const found = fallbackArticles.find((a) => a.slug === slug) || null;
        setArticle(found);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, fallbackArticles]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-12 text-sm text-[#57534A]">
        Đang tải bài chuyên đề...
      </div>
    );
  }

  if (!article) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-12 space-y-4">
        <h1 className="font-serif text-3xl font-semibold text-[#1C1B18]">
          Không tìm thấy bài viết
        </h1>
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#1A4731] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Quay về trang chủ</span>
        </button>
      </div>
    );
  }

  const matchedCta = article.cta_slug
    ? ctas.find((c) => c.cta_slug === article.cta_slug) || null
    : null;

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 space-y-8">
      <button
        type="button"
        onClick={() => onNavigate('/')}
        className="inline-flex items-center gap-1.5 min-h-[40px] text-sm font-medium text-[#57534A] hover:text-[#1A4731] transition-colors"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Quay lại Thư viện</span>
      </button>

      <header className="space-y-4 border-b border-[#E2DDD2] pb-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534A]">
          <span className="font-semibold text-[#1A4731]">{article.category_name}</span>
          <span aria-hidden="true">·</span>
          <span>{article.author_name}</span>
          <span aria-hidden="true">·</span>
          <span>{article.reading_time_min} phút đọc</span>
          <span aria-hidden="true">·</span>
          <span>
            Rà soát lần cuối: {(article.reviewed_at || article.updated_at || article.published_at).slice(0, 10)}
          </span>
        </div>

        <h1 className="font-serif text-3xl sm:text-4xl font-semibold leading-tight text-[#1C1B18]">
          {article.title}
        </h1>
        <p className="text-base sm:text-lg leading-relaxed text-[#57534A]">{article.excerpt}</p>

        {(article.reviewed_by_note || (article.source_ku_codes && article.source_ku_codes.length > 0)) && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#57534A] pt-1">
            {article.reviewed_by_note && <span>{article.reviewed_by_note}</span>}
            {article.source_ku_codes && article.source_ku_codes.length > 0 && (
              <span>
                Nguồn nội bộ:{' '}
                <strong className="font-medium text-[#1C1B18]">
                  {article.source_ku_codes.join(', ')}
                </strong>
              </span>
            )}
          </div>
        )}
      </header>

      {/* GEO Answer-First Summary Block */}
      <section
        aria-label="Tóm tắt trả lời nhanh"
        className="bg-[#EFECE4] border border-[#D8D1C2] rounded-xl p-5 sm:p-6 space-y-2"
      >
        <p className="text-xs font-semibold text-[#1A4731]">Tóm tắt trọng tâm (Answer-First)</p>
        <p className="text-[15px] sm:text-base leading-relaxed text-[#1C1B18]">
          {article.geo_direct_answer}
        </p>
      </section>

      {article.cover_image_url && (
        <div className="rounded-2xl overflow-hidden border border-[#E2DDD2]">
          <EditorialImage
            src={article.cover_image_url}
            alt={article.title}
            aspectClass="aspect-[16/9]"
          />
        </div>
      )}

      <SafeMarkdownContent markdown={article.content_markdown} />

      <MicroHabitSwapCard swap={article.micro_habit_swap} />

      {seo && seo.faq.length > 0 && (
        <section aria-label="Câu hỏi thường gặp" className="space-y-4 pt-4 border-t border-[#E2DDD2]">
          <h2 className="font-serif text-2xl font-semibold text-[#1C1B18]">Câu hỏi thường gặp</h2>
          <dl className="space-y-4">
            {seo.faq.map((qa, i) => (
              <div key={i} className="bg-white border border-[#E2DDD2] rounded-xl p-5 space-y-1.5">
                <dt className="font-semibold text-[#1C1B18]">{qa.q}</dt>
                <dd className="text-sm leading-relaxed text-[#57534A]">{qa.a}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <FunnelCtaBox cta={matchedCta} fallbackSlug={article.cta_slug} />
      <YmylDisclaimerBanner />
    </article>
  );
}
