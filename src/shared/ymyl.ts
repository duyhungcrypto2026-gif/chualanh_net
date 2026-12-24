import type { AustralianHerb, FunnelCtaMapping, FunnelDestination } from './types';

export const DEFAULT_FORBIDDEN_CLAIMS: readonly string[] = [
  'chữa khỏi 100%',
  'bỏ ngay thuốc tây',
  'bỏ thuốc tây',
  'ngưng thuốc tây',
  'thần dược',
  'trị dứt điểm ung thư',
  'thay thế hóa trị',
  'khỏi hoàn toàn không cần bác sĩ',
  'trị bách bệnh',
  'dùng hạt mơ đắng trị bệnh',
  'ngưng thuốc bác sĩ kê đơn',
  'lương trùng hưng',
  'trần ngọc tài',
  'nguyễn công hầu',
  'công hầu',
  'duy vo',
  'duy võ',
  'võ quốc duy',
  'clb100',
  '@clb100',
  '@quocduy2401',
  'tiến khang',
  'phúc thọ',
];

export const YMYL_GLOBAL_DISCLAIMER =
  'Nội dung trên chualanh.net do Ban Biên Tập chualanh.net tổng hợp nhằm mục đích giáo dục lối sống thuận tự nhiên và tham khảo dinh dưỡng, không thay thế chẩn đoán, đơn thuốc hoặc phác đồ điều trị của bác sĩ chuyên khoa.';

export interface YmylAuditResult {
  passed: boolean;
  flaggedTerms: string[];
  notes: string;
}

/**
 * Normalizes text before YMYL matching:
 * - Unicode NFC normalization
 * - Lowercasing
 * - Collapsing spaces around '%' (e.g. "100 %" -> "100%")
 * - Stripping noisy punctuation while keeping Vietnamese letters, digits, and '%'
 */
export function normalizeForYmylMatch(input: string): string {
  return input
    .normalize('NFC')
    .toLowerCase()
    .replace(/(\d)\s+%/g, '$1%')
    .replace(/[.,!?;:'"“”‘’()[\]{}\-–—_/\\|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function auditYmylContent(
  text: string,
  extraForbiddenClaims: string[] = []
): YmylAuditResult {
  const normalized = normalizeForYmylMatch(text);
  const rawTerms = Array.from(
    new Set([...DEFAULT_FORBIDDEN_CLAIMS, ...extraForbiddenClaims].map((t) => t.trim()))
  ).filter(Boolean);

  const flaggedTerms = rawTerms.filter((term) =>
    normalized.includes(normalizeForYmylMatch(term))
  );

  if (flaggedTerms.length > 0) {
    return {
      passed: false,
      flaggedTerms,
      notes: `Phát hiện ${flaggedTerms.length} cụm từ vi phạm ranh giới an toàn YMYL: ${flaggedTerms.join(', ')}.`,
    };
  }

  return {
    passed: true,
    flaggedTerms: [],
    notes: 'Đạt chuẩn biên tập YMYL của Ban Biên Tập chualanh.net — không có tuyên bố điều trị cực đoan.',
  };
}

/**
 * Strictly blocks any commercial purchase CTA for high_toxicity_risk herbs
 * (e.g., Bitter Apricot Kernels containing Amygdalin).
 */
export function resolveSafeHerbCtaSlug(
  herb: Pick<AustralianHerb, 'risk_level' | 'cta_slug'>
): string | null {
  if (herb.risk_level === 'high_toxicity_risk') {
    return null;
  }
  return herb.cta_slug ?? null;
}

export const HIGH_TOXICITY_ARTICLE_SLUGS: readonly string[] = [
  'canh-bao-an-toan-hat-mo-dang-uc-apricot-kernel-va-amygdalin',
  'canh-bao-doc-tinh-gan-than-aristolochic-acid-va-pyrrolizidine',
];

/**
 * Strictly locks commercial purchase CTAs on high-toxicity articles
 * (e.g., Article 35 Bitter Apricot Kernel / Amygdalin and Article 67 Aristolochic Acid / Pyrrolizidine).
 */
export function isArticleCtaLocked(article: {
  slug?: string | null;
  content_markdown?: string | null;
}): boolean {
  const slug = String(article.slug || '').trim().toLowerCase();
  if (HIGH_TOXICITY_ARTICLE_SLUGS.includes(slug)) {
    return true;
  }
  const body = String(article.content_markdown || '');
  return /data-cta-locked\s*=\s*["']true["']/i.test(body) || /\bcl-toxicity-alert\b/i.test(body);
}

export function isBotUserAgent(userAgent: string): boolean {
  return /bot|crawl|spider|slurp|headless|lighthouse|bingpreview|facebookexternalhit|curl|wget|python-requests/i.test(
    userAgent
  );
}

export function extractSafeRefererPath(referer: string | null): string {
  if (!referer) return '/';
  try {
    const parsed = new URL(referer);
    return parsed.pathname || '/';
  } catch {
    return referer.startsWith('/') ? referer.split('?')[0] : '/';
  }
}

export function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.startsWith('169.254.') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export interface FunnelRedirectResult {
  ok: boolean;
  isPlaceholder: boolean;
  targetUrl: string | null;
  reason?: string;
}

export function buildFunnelRedirectUrl(
  destination: FunnelDestination,
  mapping: FunnelCtaMapping
): FunnelRedirectResult {
  if (!destination.is_active || !mapping.is_enabled) {
    return { ok: false, isPlaceholder: false, targetUrl: null, reason: 'CTA hoặc đích phễu đang tạm tắt.' };
  }

  if (destination.base_url.includes('[') && destination.base_url.includes(']')) {
    return {
      ok: false,
      isPlaceholder: true,
      targetUrl: null,
      reason: `Đích bán hàng "${destination.label}" đang chứa biến giữ chỗ ${destination.base_url}. Vui lòng cập nhật tên miền thật trong /admin/funnel.`,
    };
  }

  if (!isSafeHttpUrl(destination.base_url)) {
    return {
      ok: false,
      isPlaceholder: false,
      targetUrl: null,
      reason: 'URL đích không hợp lệ hoặc không thuộc giao thức HTTP/HTTPS công khai.',
    };
  }

  const baseUrl = new URL(destination.base_url);
  if (mapping.path_suffix) {
    const suffixUrl = new URL(
      mapping.path_suffix.startsWith('/') ? mapping.path_suffix : `/${mapping.path_suffix}`,
      'https://placeholder.invalid'
    );
    const basePath = baseUrl.pathname.replace(/\/+$/, '');
    const suffixPath = suffixUrl.pathname.replace(/^\/+/, '');
    baseUrl.pathname = suffixPath ? `${basePath}/${suffixPath}` : basePath || '/';
    suffixUrl.searchParams.forEach((value, key) => {
      if (!baseUrl.searchParams.has(key)) {
        baseUrl.searchParams.set(key, value);
      }
    });
  }

  baseUrl.searchParams.set('utm_source', destination.default_utm_source || 'chualanh.net');
  baseUrl.searchParams.set('utm_medium', destination.default_utm_medium || 'editorial_funnel');
  baseUrl.searchParams.set('utm_campaign', mapping.utm_campaign || mapping.cta_slug);
  if (mapping.utm_content) {
    baseUrl.searchParams.set('utm_content', mapping.utm_content);
  }

  return {
    ok: true,
    isPlaceholder: false,
    targetUrl: baseUrl.toString(),
  };
}
