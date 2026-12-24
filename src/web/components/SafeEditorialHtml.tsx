import React, { useMemo } from 'react';
import type { LightboxContent } from './ImageLightbox';

export interface HtmlTocHeading {
  id: string;
  text: string;
}

export function isHtmlEditorialContent(content: string): boolean {
  const trimmed = (content || '').trim();
  return trimmed.startsWith('<') && /<(?:header|section|aside|figure|article|div|p|h2)\b/i.test(trimmed);
}

function slugifyHtmlHeading(text: string, idx: number): string {
  const clean = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `sec-${idx}-${clean || 'muc'}`;
}

function normalizeRelativeMediaUrl(src: string): string {
  return src.replace(
    /^\.\.\/media\/(cover|inline)-(\d+)\.webp$/i,
    'https://media.chualanh.net/articles/$2/$1-$2.webp'
  );
}

export function extractHtmlTocHeadings(html: string): HtmlTocHeading[] {
  if (!isHtmlEditorialContent(html)) return [];
  const headings: HtmlTocHeading[] = [];
  const regex = /<h2\b[^>]*>([\s\S]*?)<\/h2>/gi;
  let match: RegExpExecArray | null;
  let idx = 0;
  while ((match = regex.exec(html)) !== null) {
    const text = match[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    if (text) {
      headings.push({ id: slugifyHtmlHeading(text, idx), text });
      idx++;
    }
  }
  return headings;
}

const FORBIDDEN_TAGS = new Set([
  'SCRIPT',
  'IFRAME',
  'OBJECT',
  'EMBED',
  'FORM',
  'INPUT',
  'TEXTAREA',
  'SELECT',
  'LINK',
  'META',
  'BASE',
  'NOSCRIPT',
]);

export function sanitizeEditorialHtml(rawHtml: string, ctaLocked: boolean): string {
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return rawHtml
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div id="cl-root">${rawHtml}</div>`, 'text/html');
  const root = doc.getElementById('cl-root');
  if (!root) return '';

  // Remove duplicate top header & hero figure already rendered by ArticleDetailPage shell
  const firstHeader = root.querySelector(':scope > header');
  if (firstHeader) firstHeader.remove();
  const heroFig = root.querySelector(':scope > figure.cl-hero-figure');
  if (heroFig) heroFig.remove();

  // Remove redundant top Answer-First box if ArticleDetailPage already displays geo_direct_answer
  const geoBox = root.querySelector(':scope > section.cl-geo-answer, :scope > section.cl-direct-answer');
  if (geoBox) geoBox.remove();

  // If CTA is strictly locked (Articles 35 & 67 or any content-worker high_toxicity_risk article), strip all commercial CTAs
  const effectiveCtaLocked =
    ctaLocked ||
    /data-cta-locked\s*=\s*["']true["']/i.test(rawHtml) ||
    /\bcl-toxicity-alert\b/i.test(rawHtml);
  if (effectiveCtaLocked) {
    root.querySelectorAll('.cl-cta-box, a[href*="/go/"]').forEach((el) => el.remove());
  }

  // Sanitize all elements
  const allEls = Array.from(root.querySelectorAll('*'));
  for (const el of allEls) {
    const tag = el.tagName.toUpperCase();
    if (FORBIDDEN_TAGS.has(tag)) {
      el.remove();
      continue;
    }
    // Keep <style> ONLY when scoped inside <svg> for canonical diagram styling
    if (tag === 'STYLE') {
      if (!el.closest('svg')) {
        el.remove();
        continue;
      }
      const css = (el.textContent || '')
        .replace(/@import[^;]*;?/gi, '')
        .replace(/url\s*\([^)]*\)/gi, 'none')
        .replace(/\[data-theme\s*=\s*["']night["']\]/gi, ':is([data-theme="night"], [data-theme="sepia-night"])');
      el.textContent = css;
    }

    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      const val = attr.value.trim();
      if (name.startsWith('on')) {
        el.removeAttribute(attr.name);
        continue;
      }
      if (
        (name === 'href' || name === 'src' || name === 'xlink:href') &&
        /^(?:javascript|vbscript|data:\s*text\/html)/i.test(val)
      ) {
        el.removeAttribute(attr.name);
      }
    }

    if (tag === 'IMG') {
      const src = el.getAttribute('src') || '';
      const normalized = normalizeRelativeMediaUrl(src);
      if (normalized !== src) el.setAttribute('src', normalized);
      el.setAttribute('loading', 'lazy');
      el.setAttribute('decoding', 'async');
    }

    if (tag === 'A') {
      const href = el.getAttribute('href') || '';
      if (/^https?:\/\//i.test(href)) {
        el.setAttribute('target', '_blank');
        el.setAttribute('rel', 'noopener noreferrer');
      }
    }

    if (tag === 'SVG') {
      const parent = el.parentElement;
      if (parent && !parent.classList.contains('cl-diagram')) {
        parent.classList.add('cl-diagram');
      }
    }
  }

  // Assign deterministic TOC anchor IDs to every H2
  const h2s = Array.from(root.querySelectorAll('h2'));
  h2s.forEach((h2, idx) => {
    const text = (h2.textContent || '').replace(/\s+/g, ' ').trim();
    if (text && !h2.id) {
      h2.id = slugifyHtmlHeading(text, idx);
    }
  });

  return root.innerHTML;
}

export function SafeEditorialHtmlContent({
  html,
  ctaLocked,
  onOpenLightbox,
  onNavigate,
}: {
  html: string;
  ctaLocked: boolean;
  onOpenLightbox: (item: LightboxContent) => void;
  onNavigate?: (path: string) => void;
}) {
  const sanitized = useMemo(() => sanitizeEditorialHtml(html, ctaLocked), [html, ctaLocked]);

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;

    const anchor = target.closest('a');
    if (anchor) {
      const href = anchor.getAttribute('href') || '';
      if (
        href.startsWith('/') &&
        !href.startsWith('/go/') &&
        onNavigate &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.shiftKey
      ) {
        e.preventDefault();
        onNavigate(href);
        return;
      }
    }

    const img = target.closest('img');
    if (img && img.src) {
      const caption =
        img.closest('figure')?.querySelector('figcaption')?.textContent?.trim() || undefined;
      onOpenLightbox({
        type: 'image',
        src: img.src,
        alt: img.alt || 'Hình minh họa bài viết chualanh.net',
        caption,
      });
    }
  };

  return (
    <div
      data-testid="editorial-html-body"
      onClick={handleClick}
      className="article-prose cl-editorial-html space-y-6 text-[#1D241F]"
      dangerouslySetInnerHTML={{ __html: sanitized }}
    />
  );
}
