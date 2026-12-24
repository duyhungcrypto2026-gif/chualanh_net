import type { AuditReport, GeneratedArticlePayload, RiskLevel } from './types';

export const REQUIRED_10_BLOCKS = [
  'cl-story',
  'cl-geo-answer',
  'cl-red-flags',
  'cl-counterpoint',
  'cl-inline-figure',
  'cl-table',
  'cl-three-pillars',
  'cl-experiment',
  'cl-faq',
  'cl-ymyl-banner',
] as const;

const FORBIDDEN_MEDICAL_CLAIMS = [
  /chữa\s+khỏi\s+(?:100%|hoàn\s+toàn|dứt\s+điểm)/i,
  /bỏ\s+ngay\s+thuốc\s+tây/i,
  /ngưng\s+thuốc\s+bác\s+sĩ/i,
  /thần\s+dược/i,
  /trị\s+dứt\s+điểm\s+ung\s+thư/i,
  /thay\s+thế\s+(?:hóa\s+trị|xạ\s+trị|bác\s+sĩ)/i,
];

const FORBIDDEN_BRAND_MENTIONS = [
  /youtube\.com/i,
  /kênh\s+youtube/i,
  /mua\s+ngay\s+tại\s+cửa\s+hàng/i,
  /lương\s+trùng\s+hưng/i,
  /trần\s+ngọc\s+tài/i,
  /nguyễn\s+công\s+hầu/i,
  /clb100/i,
  /tiến\s+khang/i,
  /phúc\s+thọ/i,
];

export function stripHtmlToWords(html: string): number {
  const withoutStyleAndScript = (html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ');
  const text = withoutStyleAndScript
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return 0;
  return text.split(' ').filter((w) => w.length > 0).length;
}

export function isValidReferenceUrl(raw: string): boolean {
  try {
    const parsed = new URL((raw || '').trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host.endsWith('.local') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host === 'example.com'
    ) {
      return false;
    }
    return host.includes('.');
  } catch {
    return false;
  }
}

export function sanitizeGeneratedSvg(svg: string): string {
  const trimmed = (svg || '').trim();
  if (!trimmed.startsWith('<svg') || !trimmed.endsWith('</svg>')) return '';
  return trimmed
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/@import[^;]*;?/gi, '');
}

export function sanitizeGeneratedHtml(rawHtml: string, riskLevel: RiskLevel): string {
  let clean = (rawHtml || '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/<(?:object|embed|form|input|textarea|select|meta|link|base)\b[^>]*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(?:href|src)\s*=\s*(?:"javascript:[^"]*"|'javascript:[^']*')/gi, 'href="#"');

  if (riskLevel === 'high_toxicity_risk') {
    clean = clean
      .replace(/<(?:aside|section|div)\b[^>]*class=["'][^"']*cl-cta-box[^"']*["'][^>]*>[\s\S]*?<\/(?:aside|section|div)>/gi, '')
      .replace(/<a\b[^>]*href=["'][^"']*\/go\/[^"']*["'][^>]*>[\s\S]*?<\/a>/gi, '');
  }

  return clean.trim();
}

function escapeAttr(val: string): string {
  return (val || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Ensures the rendered HTML contains canonical R2 inline image, SVG diagram,
 * references block, and hard high_toxicity_risk CTA lock wrapper.
 */
export function assembleFinalArticleHtml(params: {
  payload: GeneratedArticlePayload;
  inlineUrl: string;
  riskLevel: RiskLevel;
}): string {
  let html = sanitizeGeneratedHtml(params.payload.body_html, params.riskLevel);

  // Replace any inline image placeholder with exact R2 public URL
  if (params.inlineUrl) {
    html = html
      .replace(/\{\{INLINE_IMAGE_URL\}\}/g, escapeAttr(params.inlineUrl))
      .replace(/src=["']\.\.\/media\/inline[^"']*["']/gi, `src="${escapeAttr(params.inlineUrl)}"`);

    if (!html.includes(params.inlineUrl)) {
      const fig = `<figure class="cl-inline-figure"><img src="${escapeAttr(
        params.inlineUrl
      )}" alt="${escapeAttr(params.payload.inline_image_alt || params.payload.title)}" loading="lazy" /><figcaption>${escapeAttr(
        params.payload.inline_image_caption || params.payload.title
      )}</figcaption></figure>`;
      html = `${html}\n${fig}`;
    }
  }

  // Embed sanitized inline SVG diagram if not already inside body_html
  const safeSvg = sanitizeGeneratedSvg(params.payload.svg_diagram);
  if (safeSvg && !html.includes('<svg')) {
    const diagramBlock = `<figure class="cl-diagram-box"><div class="cl-diagram">${safeSvg}</div><figcaption>${escapeAttr(
      params.payload.svg_caption || `Sơ đồ tóm tắt: ${params.payload.title}`
    )}</figcaption></figure>`;
    html = `${html}\n${diagramBlock}`;
  }

  // Ensure verified references list is visible in the article body
  const validRefs = (params.payload.references || []).filter((r) => isValidReferenceUrl(r.url));
  if (validRefs.length > 0 && !html.includes('cl-references')) {
    const items = validRefs
      .map(
        (r) =>
          `<li><a href="${escapeAttr(r.url)}" target="_blank" rel="noopener noreferrer">${escapeAttr(
            r.title || r.source
          )}</a> — <span>${escapeAttr(r.source || 'Tài liệu y khoa tham khảo')}</span></li>`
      )
      .join('');
    html = `${html}\n<section class="cl-references"><h2>Nguồn tài liệu tham khảo</h2><ul>${items}</ul></section>`;
  }

  // Enforce high_toxicity_risk hard lock marker & toxicity alert
  if (params.riskLevel === 'high_toxicity_risk') {
    if (!html.includes('cl-toxicity-alert')) {
      const alertBox =
        '<aside class="cl-toxicity-alert" data-cta-locked="true"><h3>Cảnh báo độc tính cao — Không tự ý sử dụng</h3><p>Hoạt chất hoặc dược liệu trong chuyên đề này có nguy cơ gây độc tính nghiêm trọng trên cơ quan đích. Ban Biên Tập chualanh.net khóa tuyệt đối mọi liên kết thương mại và chỉ cung cấp thông tin phòng tránh rủi ro.</p></aside>';
      html = `${alertBox}\n${html}`;
    }
    if (!html.includes('data-cta-locked="true"')) {
      html = `<div data-cta-locked="true">${html}</div>`;
    }
  }

  return html;
}

/**
 * Mandatory YMYL 10-block Audit Gate before any D1 write.
 */
export function auditArticle(params: {
  finalHtml: string;
  payload: GeneratedArticlePayload;
  riskLevel: RiskLevel;
}): AuditReport {
  const { finalHtml, payload, riskLevel } = params;
  const blockers: string[] = [];
  const warnings: string[] = [];

  const wordCount = stripHtmlToWords(finalHtml);
  if (wordCount < 1600) {
    blockers.push(`Độ dài bài viết chưa đạt chuẩn tối thiểu 1.600 từ (hiện tại: ${wordCount} từ).`);
  }

  const presentBlocks: string[] = [];
  for (const cls of REQUIRED_10_BLOCKS) {
    const regex = new RegExp(`class=["'][^"']*\\b${cls}\\b`, 'i');
    if (regex.test(finalHtml)) {
      presentBlocks.push(cls);
    } else {
      blockers.push(`Thiếu khối HTML chuẩn 10 khối: .${cls}`);
    }
  }

  const validRefs = (payload.references || []).filter((r) => isValidReferenceUrl(r.url));
  if (validRefs.length < 2) {
    blockers.push(`Cần tối thiểu 2 nguồn y khoa có URL hợp lệ (hiện có: ${validRefs.length}).`);
  }

  if (!payload.geo_direct_answer || payload.geo_direct_answer.trim().length < 60) {
    blockers.push('Thiếu khối geo_direct_answer (Answer-First) đạt chuẩn.');
  }

  if ((payload.faq || []).length < 5) {
    warnings.push(`Nên có tối thiểu 5 câu hỏi FAQ (hiện có: ${(payload.faq || []).length}).`);
  }

  if (!finalHtml.includes('<svg')) {
    warnings.push('Chưa tìm thấy biểu đồ SVG minh họa trong bài viết.');
  } else if (!finalHtml.includes('[data-theme="night"]')) {
    warnings.push('Biểu đồ SVG chưa khai báo quy tắc [data-theme="night"] cho chế độ Đêm ấm.');
  }

  const claimAuditText = finalHtml
    .replace(/không\s+(?:thể\s+)?thay\s+thế\s+(?:cho\s+)?(?:hóa\s+trị|xạ\s+trị|bác\s+sĩ|điều\s+trị|chẩn\s+đoán)/gi, ' ')
    .replace(/(?:không|đừng|chớ)\s+(?:tự\s+ý\s+)?(?:bỏ|ngưng)\s+(?:ngay\s+)?thuốc/gi, ' ');

  for (const pattern of FORBIDDEN_MEDICAL_CLAIMS) {
    if (pattern.test(claimAuditText)) {
      blockers.push(`Phát hiện tuyên bố y khoa bị cấm theo chuẩn YMYL (${pattern.source}).`);
    }
  }

  for (const brandPattern of FORBIDDEN_BRAND_MENTIONS) {
    if (brandPattern.test(finalHtml)) {
      blockers.push(`Vi phạm thương hiệu độc lập Ban Biên Tập chualanh.net (${brandPattern.source}).`);
    }
  }

  const ctaLocked = riskLevel === 'high_toxicity_risk';
  if (ctaLocked) {
    if (!finalHtml.includes('data-cta-locked="true"')) {
      blockers.push('Bài high_toxicity_risk bắt buộc phải có thuộc tính data-cta-locked="true".');
    }
    if (/class=["'][^"']*\bcl-cta-box\b/i.test(finalHtml) || /href=["'][^"']*\/go\//i.test(finalHtml)) {
      blockers.push('Bài high_toxicity_risk tuyệt đối không được chứa .cl-cta-box hoặc liên kết /go/.');
    }
  }

  return {
    ok: blockers.length === 0,
    wordCount,
    blockers,
    warnings,
    presentBlocks,
    validReferenceCount: validRefs.length,
    ctaLocked,
  };
}
