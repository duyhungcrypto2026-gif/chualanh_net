import type { DiagramItem } from './types';

export interface ParsedDiagramShortcode {
  raw: string;
  slug: string;
  caption?: string;
  format: 'svg' | 'png';
}

const DIAGRAM_SHORTCODE_REGEX = /\[diagram\s+([^\]]+)\]/gi;
const ATTR_REGEX = /([a-zA-Z0-9_-]+)=["']([^"']*)["']/g;

function escapeAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function parseDiagramShortcodes(content: string): ParsedDiagramShortcode[] {
  const matches: ParsedDiagramShortcode[] = [];
  let match: RegExpExecArray | null;
  const regex = new RegExp(DIAGRAM_SHORTCODE_REGEX.source, 'gi');
  while ((match = regex.exec(content)) !== null) {
    const attrStr = match[1] || '';
    const attrs: Record<string, string> = {};
    let attrMatch: RegExpExecArray | null;
    const attrParser = new RegExp(ATTR_REGEX.source, 'g');
    while ((attrMatch = attrParser.exec(attrStr)) !== null) {
      attrs[attrMatch[1].toLowerCase()] = attrMatch[2].trim();
    }
    if (attrs.slug) {
      matches.push({
        raw: match[0],
        slug: attrs.slug,
        caption: attrs.caption || undefined,
        format: attrs.format === 'png' ? 'png' : 'svg',
      });
    }
  }
  return matches;
}

const DANGEROUS_SVG_TAG_BLOCK =
  /<\/?(?:script|foreignobject|iframe|object|embed|meta|link|base|applet|audio|video|form|input|button)\b[^>]*>/gi;
const DANGEROUS_SVG_PAIRED_TAG =
  /<(script|foreignobject|iframe|object|embed|style)\b[\s\S]*?<\/\1>/gi;
const DANGEROUS_SVG_CHECK =
  /<\s*(?:script|foreignobject|iframe|object|embed|meta|link|base|applet)\b|\bon[a-z]+\s*=|(?:javascript|vbscript)\s*:|data\s*:\s*text\/html/i;

/**
 * Validates that user/admin-provided SVG starts with <svg, ends with </svg>,
 * and contains no active scripting, foreignObject HTML injection, or unsafe URI schemes.
 */
export function isSafeSvgMarkup(raw: string): boolean {
  const trimmed = (raw || '').trim();
  if (!trimmed.startsWith('<svg') || !trimmed.endsWith('</svg>')) return false;
  if (DANGEROUS_SVG_CHECK.test(trimmed)) return false;
  // Disallow external/data URIs in href/xlink:href (allow only local #fragment refs)
  const hrefMatches = trimmed.matchAll(/(?:xlink:)?href\s*=\s*["']([^"']*)["']/gi);
  for (const m of hrefMatches) {
    const val = (m[1] || '').trim();
    if (val && !val.startsWith('#')) return false;
  }
  return true;
}

/**
 * Defense-in-depth sanitizer for rendering inline SVG diagrams safely.
 */
export function sanitizeSvgMarkup(raw: string | null | undefined): string {
  const trimmed = (raw || '').trim();
  if (!trimmed.startsWith('<svg')) return '';
  return trimmed
    .replace(DANGEROUS_SVG_PAIRED_TAG, '')
    .replace(DANGEROUS_SVG_TAG_BLOCK, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\s(?:xlink:)?href\s*=\s*(?:"(?!#)[^"]*"|'(?!#)[^']*')/gi, '')
    .replace(/(?:javascript|vbscript)\s*:/gi, '');
}

/**
 * Expands `[diagram slug="..." caption="..." format="svg|png"]` into clean semantic HTML `<figure>`
 * usable both in SSR HTMLRewriter and client-side rendering.
 */
export function expandDiagramShortcodesToHtml(content: string, diagrams: DiagramItem[]): string {
  const bySlug = new Map(diagrams.map((d) => [d.slug, d]));
  return content.replace(DIAGRAM_SHORTCODE_REGEX, (fullMatch, attrStr: string) => {
    const attrs: Record<string, string> = {};
    let attrMatch: RegExpExecArray | null;
    const attrParser = new RegExp(ATTR_REGEX.source, 'g');
    while ((attrMatch = attrParser.exec(attrStr)) !== null) {
      attrs[attrMatch[1].toLowerCase()] = attrMatch[2].trim();
    }
    const slug = attrs.slug;
    if (!slug) return fullMatch;
    const diagram = bySlug.get(slug);
    if (!diagram) {
      return `<figure class="chualanh-diagram-missing" data-diagram-slug="${escapeAttr(slug)}"><figcaption>Sơ đồ minh họa (${escapeAttr(slug)}) đang được cập nhật.</figcaption></figure>`;
    }
    const caption = attrs.caption || diagram.caption || diagram.title;
    const safeTitle = escapeAttr(diagram.title);
    const safeCaption = escapeAttr(caption);
    const safeSvg = diagram.svg_content ? sanitizeSvgMarkup(diagram.svg_content) : '';
    const bodyHtml =
      attrs.format === 'png' && diagram.image_url
        ? `<img src="${escapeAttr(diagram.image_url)}" alt="${safeTitle}" loading="lazy" />`
        : safeSvg
          ? `<div class="chualanh-diagram-svg cl-diagram">${safeSvg}</div>`
          : diagram.image_url
            ? `<img src="${escapeAttr(diagram.image_url)}" alt="${safeTitle}" loading="lazy" />`
            : '';

    return `<figure class="chualanh-diagram" data-diagram-slug="${escapeAttr(slug)}" data-diagram-title="${safeTitle}">${bodyHtml}<figcaption>${safeCaption}</figcaption></figure>`;
  });
}
