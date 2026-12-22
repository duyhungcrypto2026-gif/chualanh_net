import type { AustralianHerb, FunnelCtaMapping, FunnelDestination } from './types';

export const DEFAULT_FORBIDDEN_CLAIMS: readonly string[] = [
  'chữa khỏi 100%',
  'bỏ ngay thuốc tây',
  'thần dược',
  'trị dứt điểm ung thư',
  'thay thế hóa trị',
  'khỏi hoàn toàn không cần bác sĩ',
  'trị bách bệnh',
  'dùng hạt mơ đắng trị bệnh',
  'ngưng thuốc bác sĩ kê đơn',
];

export const YMYL_GLOBAL_DISCLAIMER =
  'Nội dung trên chualanh.net do Ban Biên Tập chualanh.net tổng hợp nhằm mục đích giáo dục lối sống thuận tự nhiên và tham khảo dinh dưỡng, không thay thế chẩn đoán, đơn thuốc hoặc phác đồ điều trị của bác sĩ chuyên khoa.';

export interface YmylAuditResult {
  passed: boolean;
  flaggedTerms: string[];
  notes: string;
}

export function auditYmylContent(
  text: string,
  extraForbiddenClaims: string[] = []
): YmylAuditResult {
  const normalized = text.toLowerCase();
  const terms = Array.from(
    new Set([...DEFAULT_FORBIDDEN_CLAIMS, ...extraForbiddenClaims].map((t) => t.toLowerCase().trim()))
  ).filter(Boolean);

  const flaggedTerms = terms.filter((term) => normalized.includes(term));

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
export function resolveSafeHerbCtaSlug(herb: Pick<AustralianHerb, 'risk_level' | 'cta_slug'>): string | null {
  if (herb.risk_level === 'high_toxicity_risk') {
    return null;
  }
  return herb.cta_slug ?? null;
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

  const trimmedBase = destination.base_url.replace(/\/+$/, '');
  const normalizedPath = mapping.path_suffix
    ? mapping.path_suffix.startsWith('/')
      ? mapping.path_suffix
      : `/${mapping.path_suffix}`
    : '';
  const combined = `${trimmedBase}${normalizedPath}`;

  if (!isSafeHttpUrl(combined)) {
    return {
      ok: false,
      isPlaceholder: false,
      targetUrl: null,
      reason: 'URL đích không hợp lệ hoặc không thuộc giao thức HTTP/HTTPS công khai.',
    };
  }

  const url = new URL(combined);
  url.searchParams.set('utm_source', destination.default_utm_source || 'chualanh.net');
  url.searchParams.set('utm_medium', destination.default_utm_medium || 'editorial_funnel');
  url.searchParams.set('utm_campaign', mapping.utm_campaign || mapping.cta_slug);
  if (mapping.utm_content) {
    url.searchParams.set('utm_content', mapping.utm_content);
  }

  return {
    ok: true,
    isPlaceholder: false,
    targetUrl: url.toString(),
  };
}
