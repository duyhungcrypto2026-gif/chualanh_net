import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Check,
  Maximize2,
  Moon,
  Play,
  Share2,
  Sun,
  X,
} from 'lucide-react';
import type {
  Article,
  DiagramItem,
  FunnelCtaMapping,
  GlossaryTerm,
  SeoGeoMetadata,
} from '../../shared/types';
import { parseDiagramShortcodes, sanitizeSvgMarkup } from '../../shared/diagramShortcode';
import { apiClient } from '../services/api';
import { useReaderPrefs, useReadingProgress } from '../hooks/useReaderPrefs';
import {
  EditorialImage,
  FunnelCtaBox,
  MicroHabitSwapCard,
  YmylDisclaimerBanner,
} from '../components/CoreEditorialBlocks';
import { ImageLightbox, type LightboxContent } from '../components/ImageLightbox';
import { ArticleNextStepsStrip, EditorialReviewProfile } from '../components/TrustSignals';
import {
  extractHtmlTocHeadings,
  isHtmlEditorialContent,
  SafeEditorialHtmlContent,
} from '../components/SafeEditorialHtml';
import { isArticleCtaLocked } from '../../shared/ymyl';

interface TocHeading {
  id: string;
  text: string;
}

function slugifyHeading(text: string, idx: number): string {
  const clean = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `sec-${idx}-${clean || 'muc'}`;
}

function parseMarkdownTable(block: string): { headers: string[]; rows: string[][] } | null {
  const lines = block
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 3) return null;
  if (!lines[0].startsWith('|') || !lines[1].includes('---')) return null;

  const parseRow = (line: string) =>
    line
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map((cell) => cell.trim());

  const headers = parseRow(lines[0]);
  if (headers.length < 2) return null;
  const rows = lines.slice(2).map(parseRow);
  return { headers, rows };
}

function LiteYouTube({ videoId, title }: { videoId: string; title: string }) {
  const [activated, setActivated] = useState(false);
  const safeId = videoId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!safeId) return null;

  return (
    <figure className="my-6 rounded-2xl overflow-hidden border border-[#DCE2D7] bg-[#ECEFE9]">
      <div className="aspect-video relative">
        {activated ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${safeId}?autoplay=1&rel=0`}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="w-full h-full border-0"
          />
        ) : (
          <button
            type="button"
            onClick={() => setActivated(true)}
            className="w-full h-full flex flex-col items-center justify-center gap-3 bg-[#1D241F] text-white px-6 text-center hover:bg-[#163B2D] transition-colors"
          >
            <span className="w-14 h-14 rounded-full bg-[#1E4D3B] flex items-center justify-center shadow-lg">
              <Play className="w-6 h-6 fill-white text-white ml-0.5" aria-hidden="true" />
            </span>
            <span className="font-serif text-lg font-semibold">{title}</span>
            <span className="text-xs text-white/75">
              Bấm để phát video qua chế độ bảo vệ quyền riêng tư (youtube-nocookie.com)
            </span>
          </button>
        )}
      </div>
    </figure>
  );
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderInlineMarkdown(
  text: string,
  onNavigate?: (path: string) => void
): React.ReactNode {
  const tokenRegex = /(\[[^\]]+\]\((?:\/[^)\s]*|https:\/\/[^)\s]+)\)|\*\*[^*]+\*\*|\*[^*\n]+\*)/g;
  const parts = text.split(tokenRegex);
  return parts.map((part, idx) => {
    const linkMatch = /^\[([^\]]+)\]\(((?:\/[^)\s]*|https:\/\/[^)\s]+))\)$/.exec(part);
    if (linkMatch) {
      const label = linkMatch[1];
      const href = linkMatch[2];
      const isInternal = href.startsWith('/');
      if (isInternal) {
        return (
          <a
            key={idx}
            href={href}
            onClick={(e) => {
              if (onNavigate && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
                e.preventDefault();
                onNavigate(href);
              }
            }}
            className="font-medium text-[#1E4D3B] underline decoration-[#1E4D3B]/40 underline-offset-2 hover:decoration-[#1E4D3B]"
          >
            {label}
          </a>
        );
      }
      return (
        <a
          key={idx}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-[#1E4D3B] underline decoration-[#1E4D3B]/40 underline-offset-2 hover:decoration-[#1E4D3B]"
        >
          {label}
        </a>
      );
    }
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-[#1D241F]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function SafeMarkdownContent({
  markdown,
  diagrams,
  onOpenLightbox,
  onNavigate,
}: {
  markdown: string;
  diagrams: DiagramItem[];
  onOpenLightbox: (item: LightboxContent) => void;
  onNavigate?: (path: string) => void;
}) {
  const diagramMap = useMemo(() => {
    const map = new Map<string, DiagramItem>();
    for (const d of diagrams) map.set(d.slug, d);
    return map;
  }, [diagrams]);

  const blocks = useMemo(() => {
    // Preserve fenced editorial callout blocks (:::story / :::counterpoint / :::experiment ... :::)
    // even if they span multiple paragraphs separated by blank lines.
    const raw = markdown.replace(/\r\n/g, '\n').trim();
    const result: string[] = [];
    const fenceRegex = /:::(story|counterpoint|experiment)([^\n]*)\n([\s\S]*?)\n:::/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = fenceRegex.exec(raw)) !== null) {
      const before = raw.slice(lastIndex, match.index).trim();
      if (before) {
        result.push(
          ...before
            .split(/\n{2,}/)
            .map((b) => b.trim())
            .filter(Boolean)
        );
      }
      result.push(match[0].trim());
      lastIndex = match.index + match[0].length;
    }

    const tail = raw.slice(lastIndex).trim();
    if (tail) {
      result.push(
        ...tail
          .split(/\n{2,}/)
          .map((b) => b.trim())
          .filter(Boolean)
      );
    }
    return result;
  }, [markdown]);

  let h2Counter = 0;

  return (
    <div className="article-prose space-y-5 text-[#1D241F]">
      {blocks.map((block, index) => {
        // Semantic magazine blocks: :::story | :::counterpoint | :::experiment
        const fenceMatch = /^:::(story|counterpoint|experiment)([^\n]*)\n([\s\S]*?)\n:::$/.exec(
          block
        );
        if (fenceMatch) {
          const kind = fenceMatch[1] as 'story' | 'counterpoint' | 'experiment';
          const defaultLabels: Record<'story' | 'counterpoint' | 'experiment', string> = {
            story: 'Tình huống đời thực',
            counterpoint: 'Góc nhìn phản biện công tâm',
            experiment: 'Thử nghiệm nhỏ 3–7 ngày',
          };
          const label = fenceMatch[2].trim() || defaultLabels[kind];
          const bodyParts = fenceMatch[3]
            .trim()
            .split(/\n{2,}/)
            .map((p) => p.trim())
            .filter(Boolean);

          return (
            <aside
              key={index}
              data-block={kind}
              data-testid={`editorial-block-${kind}`}
              className={`cl-${kind}`}
            >
              <p className="cl-block-label">{label}</p>
              <div className="space-y-3 text-[#1D241F]">
                {bodyParts.map((part, pi) => {
                  const subLines = part.split('\n').map((l) => l.trim()).filter(Boolean);
                  const isBulletList =
                    subLines.length > 0 && subLines.every((l) => l.startsWith('- '));
                  if (isBulletList) {
                    return (
                      <ul key={pi} className="list-disc pl-5 space-y-2">
                        {subLines.map((item, ii) => (
                          <li key={ii}>
                            {renderInlineMarkdown(item.replace(/^- /, ''), onNavigate)}
                          </li>
                        ))}
                      </ul>
                    );
                  }
                  // Handle mixed intro line followed by bullet lines inside a single block
                  if (subLines.some((l) => l.startsWith('- '))) {
                    const introLines = subLines.filter((l) => !l.startsWith('- '));
                    const bulletLines = subLines.filter((l) => l.startsWith('- '));
                    return (
                      <div key={pi} className="space-y-2">
                        {introLines.map((line, li) => (
                          <p key={`i-${li}`}>{renderInlineMarkdown(line, onNavigate)}</p>
                        ))}
                        <ul className="list-disc pl-5 space-y-2">
                          {bulletLines.map((item, ii) => (
                            <li key={`b-${ii}`}>
                              {renderInlineMarkdown(item.replace(/^- /, ''), onNavigate)}
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  }
                  return <p key={pi}>{renderInlineMarkdown(part, onNavigate)}</p>;
                })}
              </div>
            </aside>
          );
        }
        if (block.startsWith('## ')) {
          const text = block.slice(3).trim();
          const id = slugifyHeading(text, h2Counter);
          h2Counter += 1;
          return (
            <h2
              key={index}
              id={id}
              className="font-serif text-2xl sm:text-[26px] font-semibold text-[#1D241F] pt-5 scroll-mt-24"
            >
              {text}
            </h2>
          );
        }
        if (block.startsWith('### ')) {
          return (
            <h3
              key={index}
              className="font-serif text-xl font-semibold text-[#1D241F] pt-3"
            >
              {block.slice(4)}
            </h3>
          );
        }

        // [diagram slug="..." caption="..."]
        const diagramMatches = parseDiagramShortcodes(block);
        if (diagramMatches.length === 1 && diagramMatches[0].raw.trim() === block.trim()) {
          const found = diagramMap.get(diagramMatches[0].slug);
          if (!found) return null;
          const caption = diagramMatches[0].caption || found.caption;
          return (
            <figure
              key={index}
              data-testid={`article-diagram-${found.slug}`}
              className="my-8 sanctuary-card rounded-2xl p-4 sm:p-6 space-y-3"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold text-[#1E4D3B]">{found.title}</p>
                <button
                  type="button"
                  onClick={() =>
                    onOpenLightbox({
                      type: 'svg',
                      svgHtml: sanitizeSvgMarkup(found.svg_content),
                      title: found.title,
                      caption,
                    })
                  }
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-xl border border-[#DCE2D7] bg-[#F6F7F4] text-xs font-medium text-[#1D241F] hover:border-[#1E4D3B] transition-colors"
                >
                  <Maximize2 className="w-3.5 h-3.5 text-[#1E4D3B]" aria-hidden="true" />
                  <span>Phóng to</span>
                </button>
              </div>
              <div
                className="cl-diagram w-full overflow-hidden rounded-xl [&_svg]:w-full [&_svg]:h-auto"
                dangerouslySetInnerHTML={{ __html: sanitizeSvgMarkup(found.svg_content) }}
              />
              {caption && (
                <figcaption className="text-xs font-serif italic leading-relaxed text-[#536058] text-center">
                  {caption}
                </figcaption>
              )}
            </figure>
          );
        }

        // [youtube id="..." title="..."]
        const ytMatch = /^\[youtube\s+id="([a-zA-Z0-9_-]+)"(?:\s+title="([^"]+)")?\s*\]$/.exec(
          block
        );
        if (ytMatch) {
          return (
            <LiteYouTube
              key={index}
              videoId={ytMatch[1]}
              title={ytMatch[2] || 'Video hướng dẫn lối sống thuận tự nhiên'}
            />
          );
        }

        // Markdown Table -> Responsive Table-to-Card
        const table = parseMarkdownTable(block);
        if (table) {
          return (
            <div
              key={index}
              className="my-7 rounded-2xl border border-[#DCE2D7] bg-[#FCFDFB] overflow-hidden"
            >
              <table className="responsive-card-table text-sm">
                <thead className="bg-[#ECEFE9] border-b border-[#DCE2D7]">
                  <tr>
                    {table.headers.map((header, hi) => (
                      <th
                        key={hi}
                        scope="col"
                        className="text-left px-4 py-3 text-xs font-semibold text-[#1D241F]"
                      >
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE2D7]">
                  {table.rows.map((row, ri) => (
                    <tr key={ri}>
                      {table.headers.map((header, ci) => (
                        <td
                          key={ci}
                          data-label={header}
                          className="px-4 py-3 text-sm text-[#1D241F] align-top"
                        >
                          {renderInlineMarkdown(row[ci] || '—', onNavigate)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        const lines = block.split('\n');
        // Blockquotes (including Red Flags / YMYL alert callouts starting with "> ")
        if (lines.every((l) => l.trim().startsWith('>'))) {
          const stripped = lines.map((l) => l.trim().replace(/^>\s?/, '')).filter(Boolean);
          const isRedFlag = /cờ đỏ|red flag|cấp cứu/i.test(stripped.join(' '));
          const bulletItems = stripped.filter((l) => l.startsWith('- '));
          const headerLines = stripped.filter((l) => !l.startsWith('- '));
          return (
            <blockquote
              key={index}
              data-testid={isRedFlag ? 'red-flags-callout' : undefined}
              className={
                isRedFlag
                  ? 'cl-redflag space-y-2.5'
                  : 'my-7 rounded-2xl border border-[#DCE2D7] bg-[#F1F4EE] p-5 sm:p-6 space-y-2.5'
              }
            >
              {headerLines.map((line, hi) => (
                <p
                  key={`h-${hi}`}
                  className={
                    isRedFlag
                      ? 'text-sm sm:text-[15px] text-[#9A3434]'
                      : 'text-sm sm:text-[15px] font-serif italic text-[#1D241F]'
                  }
                >
                  {renderInlineMarkdown(line, onNavigate)}
                </p>
              ))}
              {bulletItems.length > 0 && (
                <ul className="list-disc pl-5 space-y-1.5 text-sm sm:text-[15px] text-[#1D241F]">
                  {bulletItems.map((item, bi) => (
                    <li key={`b-${bi}`}>
                      {renderInlineMarkdown(item.replace(/^- /, ''), onNavigate)}
                    </li>
                  ))}
                </ul>
              )}
            </blockquote>
          );
        }

        if (lines.every((l) => l.trim().startsWith('- ') || /^\d+\.\s/.test(l.trim()))) {
          const ordered = /^\d+\.\s/.test(lines[0].trim());
          const ListTag = ordered ? 'ol' : 'ul';
          return (
            <ListTag
              key={index}
              className={`space-y-2.5 pl-6 ${ordered ? 'list-decimal' : 'list-disc'}`}
            >
              {lines.map((line, li) => (
                <li key={li} className="text-[#1D241F]">
                  {renderInlineMarkdown(line.trim().replace(/^(- |\d+\.\s)/, ''), onNavigate)}
                </li>
              ))}
            </ListTag>
          );
        }

        return <p key={index}>{renderInlineMarkdown(block, onNavigate)}</p>;
      })}
    </div>
  );
}

export function ArticleDetailPage({
  slug,
  fallbackArticles,
  ctas,
  glossaryTerms = [],
  diagrams = [],
  onNavigate,
}: {
  slug: string;
  fallbackArticles: Article[];
  ctas: FunnelCtaMapping[];
  glossaryTerms?: GlossaryTerm[];
  diagrams?: DiagramItem[];
  onNavigate: (path: string) => void;
}) {
  const [article, setArticle] = useState<Article | null>(
    () => fallbackArticles.find((a) => a.slug === slug) || null
  );
  const [seo, setSeo] = useState<SeoGeoMetadata | null>(null);
  const [loading, setLoading] = useState(!article);
  const [lightbox, setLightbox] = useState<LightboxContent | null>(null);
  const [activeTerm, setActiveTerm] = useState<GlossaryTerm | null>(null);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  const proseContainerRef = useRef<HTMLDivElement | null>(null);
  const readingProgress = useReadingProgress();
  const { fontScale, stepFontScale, warmNight, toggleWarmNight, isSaved, toggleSavedSlug } =
    useReaderPrefs();

  useEffect(() => {
    let active = true;
    setLoading(true);
    setActiveTerm(null);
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

  // Auto-TOC extracted from ## Markdown headings or <h2> HTML headings
  const tocHeadings = useMemo<TocHeading[]>(() => {
    if (!article) return [];
    if (isHtmlEditorialContent(article.content_markdown)) {
      return extractHtmlTocHeadings(article.content_markdown);
    }
    const blocks = article.content_markdown
      .split(/\n{2,}/)
      .map((b) => b.trim())
      .filter((b) => b.startsWith('## '));
    return blocks.map((b, idx) => {
      const text = b.slice(3).trim();
      return { id: slugifyHeading(text, idx), text };
    });
  }, [article]);

  // Inline Glossary TreeWalker (wraps first occurrence of each glossary term safely in <abbr class="gl">)
  useEffect(() => {
    const root = proseContainerRef.current;
    if (!root || !article || glossaryTerms.length === 0) return;

    // Reset any previously injected abbr.gl nodes cleanly
    const existing = root.querySelectorAll('abbr.gl');
    existing.forEach((el) => {
      const textNode = document.createTextNode(el.textContent || '');
      el.replaceWith(textNode);
    });
    root.normalize();

    const sortedTerms = [...glossaryTerms].sort((a, b) => b.term.length - a.term.length);
    const wrappedSlugs = new Set<string>();
    const SKIP_TAGS = new Set([
      'H1',
      'H2',
      'H3',
      'H4',
      'H5',
      'H6',
      'A',
      'ABBR',
      'BUTTON',
      'FIGURE',
      'TABLE',
      'CODE',
      'PRE',
      'SCRIPT',
      'STYLE',
      'SVG',
    ]);

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        let parent = node.parentElement;
        while (parent && parent !== root) {
          if (SKIP_TAGS.has(parent.tagName)) return NodeFilter.FILTER_REJECT;
          parent = parent.parentElement;
        }
        return NodeFilter.FILTER_ACCEPT;
      },
    });

    const textNodes: Text[] = [];
    let current = walker.nextNode();
    while (current) {
      textNodes.push(current as Text);
      current = walker.nextNode();
    }

    for (const term of sortedTerms) {
      if (wrappedSlugs.has(term.slug)) continue;
      const pattern = new RegExp(`(^|[\\s,(«"])(${escapeRegExp(term.term)})(?=$|[\\s.,;:!?)»"])`, 'i');

      for (const textNode of textNodes) {
        if (!textNode.isConnected || !textNode.nodeValue) continue;
        const match = pattern.exec(textNode.nodeValue);
        if (!match) continue;

        const lead = match[1];
        const matchedWord = match[2];
        const matchStart = match.index + lead.length;
        const before = textNode.nodeValue.slice(0, matchStart);
        const after = textNode.nodeValue.slice(matchStart + matchedWord.length);

        const frag = document.createDocumentFragment();
        if (before) frag.appendChild(document.createTextNode(before));

        const abbr = document.createElement('abbr');
        abbr.className = 'gl';
        abbr.tabIndex = 0;
        abbr.dataset.glSlug = term.slug;
        abbr.setAttribute('role', 'button');
        abbr.setAttribute('aria-label', `Giải thích thuật ngữ: ${term.term}`);
        abbr.textContent = matchedWord;
        frag.appendChild(abbr);

        if (after) {
          const afterNode = document.createTextNode(after);
          frag.appendChild(afterNode);
          textNodes.push(afterNode);
        }

        textNode.replaceWith(frag);
        wrappedSlugs.add(term.slug);
        break;
      }
    }

    const handleTrigger = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return;
      const abbrEl = target.closest('abbr.gl') as HTMLElement | null;
      if (!abbrEl?.dataset.glSlug) return;
      const found = glossaryTerms.find((g) => g.slug === abbrEl.dataset.glSlug);
      if (found) setActiveTerm(found);
    };

    const onClick = (e: MouseEvent) => handleTrigger(e.target);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const target = e.target as HTMLElement | null;
        if (target?.closest('abbr.gl')) {
          e.preventDefault();
          handleTrigger(target);
        }
      }
    };

    root.addEventListener('click', onClick);
    root.addEventListener('keydown', onKeyDown);
    return () => {
      root.removeEventListener('click', onClick);
      root.removeEventListener('keydown', onKeyDown);
    };
  }, [article, glossaryTerms]);

  const handleShare = async () => {
    if (!article) return;
    const shareUrl = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({
          title: article.title,
          text: article.excerpt,
          url: shareUrl,
        });
        setShareFeedback('Đã mở chia sẻ');
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        setShareFeedback('Đã chép liên kết');
      }
    } catch {
      // User cancelled share
    } finally {
      window.setTimeout(() => setShareFeedback(null), 2500);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-12 text-sm text-[#536058]">
        Đang tải bài chuyên đề...
      </div>
    );
  }

  if (!article) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-12 space-y-4">
        <h1 className="font-serif text-3xl font-semibold text-[#1D241F]">
          Không tìm thấy bài viết
        </h1>
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#1E4D3B] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Quay về trang chủ</span>
        </button>
      </div>
    );
  }

  const ctaLocked = isArticleCtaLocked(article);
  const matchedCta =
    !ctaLocked && article.cta_slug
      ? ctas.find((c) => c.cta_slug === article.cta_slug) || null
      : null;
  const saved = isSaved(article.slug);
  const isHtmlArticle = isHtmlEditorialContent(article.content_markdown);

  return (
    <>
      {/* Reading Progress Bar (2px calm hairline synced with --accent-pine) */}
      <div
        aria-hidden="true"
        className="fixed top-14 md:top-16 left-0 right-0 z-30 h-[2px] bg-transparent pointer-events-none"
      >
        <div
          className="h-full bg-[var(--accent-pine)] transition-[width] duration-150"
          style={{ width: `${readingProgress}%` }}
        />
      </div>

      <article className="max-w-3xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-1.5 min-h-[40px] text-sm font-medium text-[#536058] hover:text-[#1E4D3B] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Quay lại Thư viện</span>
          </button>

          {/* Reader Toolbar: A- / A+, Warm Night, Save, Share */}
          <div className="flex flex-wrap items-center gap-1.5" aria-label="Tùy chỉnh đọc bài">
            <button
              type="button"
              onClick={() => stepFontScale('smaller')}
              disabled={fontScale === 'sm'}
              aria-label="Giảm cỡ chữ"
              className="min-h-[38px] min-w-[38px] px-2.5 rounded-xl border border-[#DCE2D7] bg-[#FCFDFB] text-xs font-semibold text-[#1D241F] disabled:opacity-40 hover:border-[#1E4D3B] transition-colors"
            >
              A-
            </button>
            <button
              type="button"
              onClick={() => stepFontScale('larger')}
              disabled={fontScale === 'lg'}
              aria-label="Tăng cỡ chữ"
              className="min-h-[38px] min-w-[38px] px-2.5 rounded-xl border border-[#DCE2D7] bg-[#FCFDFB] text-xs font-semibold text-[#1D241F] disabled:opacity-40 hover:border-[#1E4D3B] transition-colors"
            >
              A+
            </button>
            <button
              type="button"
              onClick={toggleWarmNight}
              aria-label="Đổi chế độ Đọc Đêm Ấm"
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-[#DCE2D7] bg-[#FCFDFB] text-[#536058] hover:border-[#1E4D3B] transition-colors"
            >
              {warmNight ? (
                <Sun className="w-4 h-4 text-[#DFB169]" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={() => toggleSavedSlug(article.slug)}
              aria-pressed={saved}
              className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-xl border text-xs font-medium transition-colors ${
                saved
                  ? 'border-[#1E4D3B] bg-[#E6EFE9] text-[#1E4D3B]'
                  : 'border-[#DCE2D7] bg-[#FCFDFB] text-[#536058] hover:border-[#1E4D3B]'
              }`}
            >
              {saved ? (
                <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{saved ? 'Đã lưu' : 'Lưu đọc'}</span>
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-xl border border-[#DCE2D7] bg-[#FCFDFB] text-xs font-medium text-[#536058] hover:border-[#1E4D3B] transition-colors"
            >
              {shareFeedback ? (
                <Check className="w-3.5 h-3.5 text-[#1E4D3B]" aria-hidden="true" />
              ) : (
                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{shareFeedback || 'Chia sẻ'}</span>
            </button>
          </div>
        </div>

        <header className="space-y-4 border-b border-[#DCE2D7] pb-6">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#536058]">
            <span className="font-semibold text-[#1E4D3B]">{article.category_name}</span>
            <span aria-hidden="true">·</span>
            <span>{article.author_name}</span>
            <span aria-hidden="true">·</span>
            <span>{article.reading_time_min} phút đọc</span>
            <span aria-hidden="true">·</span>
            <span>
              Rà soát lần cuối:{' '}
              {(article.reviewed_at || article.updated_at || article.published_at).slice(0, 10)}
            </span>
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl font-semibold leading-tight text-[#1D241F]">
            {article.title}
          </h1>
          <p className="text-base sm:text-lg leading-relaxed text-[#536058]">{article.excerpt}</p>

          <EditorialReviewProfile
            title={article.title}
            slug={article.slug}
            authorName={article.author_name}
            reviewedDate={(article.reviewed_at || article.updated_at || article.published_at).slice(0, 10)}
            sourceKuCodes={article.source_ku_codes}
            onNavigate={onNavigate}
          />
          {article.reviewed_by_note && (
            <p className="text-xs text-[#536058]">{article.reviewed_by_note}</p>
          )}
        </header>

        {/* Dual Top YMYL Disclaimer Banner for health_sensitive Pillar 4 & 5 articles */}
        {article.health_sensitive && (
          <div data-testid="top-ymyl-banner">
            <YmylDisclaimerBanner />
          </div>
        )}

        {/* GEO Answer-First Summary Block */}
        <section
          aria-label="Tóm tắt trả lời nhanh"
          className="bg-[#ECEFE9] border border-[#DCE2D7] rounded-2xl p-5 sm:p-7 space-y-2"
        >
          <p className="text-xs font-semibold text-[#1E4D3B]">Tóm tắt trọng tâm (Answer-First)</p>
          <p className="text-[15px] sm:text-base leading-relaxed text-[#1D241F]">
            {article.geo_direct_answer}
          </p>
        </section>

        {/* Auto-TOC generated from H2 headings */}
        {tocHeadings.length >= 2 && (
          <nav
            aria-label="Mục lục bài viết"
            data-testid="article-toc"
            className="sanctuary-card rounded-2xl p-5 sm:p-6 space-y-3"
          >
            <p className="text-xs font-semibold text-[#536058]">Nội dung chính trong bài</p>
            <ol className="space-y-2 text-sm">
              {tocHeadings.map((h, idx) => {
                const alreadyNumbered = /^\d+[.)]\s/.test(h.text);
                return (
                  <li key={h.id}>
                    <a
                      href={`#${h.id}`}
                      className="text-[#1E4D3B] hover:underline inline-flex items-baseline gap-2"
                    >
                      {!alreadyNumbered && (
                        <span className="font-mono text-xs text-[#536058] tabular-nums">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                      )}
                      <span>{h.text}</span>
                    </a>
                  </li>
                );
              })}
            </ol>
          </nav>
        )}

        {article.cover_image_url && (
          <button
            type="button"
            onClick={() =>
              setLightbox({
                type: 'image',
                src: article.cover_image_url!,
                alt: article.title,
                caption: article.excerpt,
              })
            }
            aria-label="Phóng to ảnh bìa bài viết"
            className="block w-full text-left rounded-3xl overflow-hidden border border-[#DCE2D7] group relative"
          >
            <EditorialImage
              src={article.cover_image_url}
              alt={article.title}
              aspectClass="aspect-[16/9]"
              hoverZoom
            />
            <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1D241F]/72 text-white text-xs font-medium opacity-90 group-hover:opacity-100 transition-opacity">
              <Maximize2 className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
              <span>Phóng to ảnh</span>
            </span>
          </button>
        )}

        {glossaryTerms.length > 0 && (
          <p className="text-xs text-[#536058]">
            Mẹo đọc nhanh: Chạm vào các thuật ngữ có gạch chấm mảnh (ví dụ <em>Câu số 5</em>,{' '}
            <em>Miso</em>, <em>Giấc ngủ Giờ Vàng</em>) để xem giải thích ngắn ngay tại chỗ.
          </p>
        )}

        <div ref={proseContainerRef}>
          {isHtmlArticle ? (
            <SafeEditorialHtmlContent
              html={article.content_markdown}
              ctaLocked={ctaLocked}
              onOpenLightbox={setLightbox}
              onNavigate={onNavigate}
            />
          ) : (
            <SafeMarkdownContent
              markdown={article.content_markdown}
              diagrams={diagrams}
              onOpenLightbox={setLightbox}
              onNavigate={onNavigate}
            />
          )}
        </div>

        <MicroHabitSwapCard swap={article.micro_habit_swap} onNavigate={onNavigate} />

        {seo && seo.faq.length > 0 && !isHtmlArticle && (
          <section
            aria-label="Câu hỏi thường gặp"
            className="space-y-4 pt-6 border-t border-[#DCE2D7]"
          >
            <h2 className="font-serif text-2xl font-semibold text-[#1D241F]">
              Câu hỏi thường gặp
            </h2>
            <dl className="space-y-4">
              {seo.faq.map((qa, i) => (
                <div key={i} className="sanctuary-card rounded-2xl p-5 sm:p-6 space-y-2">
                  <dt className="font-semibold text-[#1D241F]">{qa.q}</dt>
                  <dd className="text-sm leading-relaxed text-[#536058]">{qa.a}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        <ArticleNextStepsStrip onNavigate={onNavigate} />
        {!ctaLocked && <FunnelCtaBox cta={matchedCta} fallbackSlug={article.cta_slug} />}
        <YmylDisclaimerBanner />
      </article>

      {/* Inline Glossary Popover Sheet (Bottom/Corner non-intrusive card) */}
      {activeTerm && (
        <aside
          role="dialog"
          aria-label={`Từ điển thuật ngữ: ${activeTerm.term}`}
          data-testid="glossary-popover"
          className="fixed bottom-16 md:bottom-6 right-4 left-4 sm:left-auto sm:w-[400px] z-40 bg-[#FCFDFB] border border-[#1E4D3B]/30 rounded-2xl p-5 shadow-2xl space-y-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#1E4D3B]">
                Từ điển thuật ngữ chualanh.net
              </p>
              <h3 className="font-serif text-lg font-semibold text-[#1D241F] mt-0.5">
                {activeTerm.term}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setActiveTerm(null)}
              aria-label="Đóng giải thích thuật ngữ"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-[#536058] hover:bg-[#ECEFE9]"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <p className="text-sm leading-relaxed text-[#536058]">{activeTerm.short_definition}</p>
          {activeTerm.related_route && (
            <button
              type="button"
              onClick={() => {
                const route = activeTerm.related_route!;
                setActiveTerm(null);
                onNavigate(route);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E4D3B] hover:underline"
            >
              <span>Xem chuyên mục liên quan</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </aside>
      )}

      <ImageLightbox content={lightbox} onClose={() => setLightbox(null)} />
    </>
  );
}
