import type { ContentWorkerEnv, RiskLevel } from './types';

export interface CategoryMapping {
  categoryId: string;
  canonicalSlug: string;
  specSlug: string;
  label: string;
  editorialTeamSlug: string;
  authorId: string;
  defaultHealthSensitive: boolean;
  defaultCtaSlug: string | null;
}

const CATEGORY_MAP_LIST: CategoryMapping[] = [
  {
    categoryId: 'cat-triet-ly',
    canonicalSlug: 'nen-tang-triet-ly',
    specSlug: 'chua-lanh-tu-nhien',
    label: 'Nền tảng triết lý',
    editorialTeamSlug: 'ban-bien-tap-loi-song-sinh-hoc',
    authorId: 'author-bbt',
    defaultHealthSensitive: false,
    defaultCtaSlug: 'tu-van-lo-trinh-7-ngay',
  },
  {
    categoryId: 'cat-thuc-duong',
    canonicalSlug: 'thuc-duong-hien-dai',
    specSlug: 'thuc-duong-hien-dai',
    label: 'Thực dưỡng hiện đại',
    editorialTeamSlug: 'ban-bien-tap-thuc-duong',
    authorId: 'author-bbt',
    defaultHealthSensitive: false,
    defaultCtaSlug: 'mua-thuc-pham-cau-5',
  },
  {
    categoryId: 'cat-thuc-pham',
    canonicalSlug: 'thuc-pham-quan-binh',
    specSlug: 'thuc-pham-quan-binh',
    label: 'Thực phẩm quân bình',
    editorialTeamSlug: 'ban-bien-tap-thuc-duong',
    authorId: 'author-bbt',
    defaultHealthSensitive: false,
    defaultCtaSlug: 'mua-thuc-pham-cau-5',
  },
  {
    categoryId: 'cat-nhip-sinh-hoc',
    canonicalSlug: 'loi-song-sinh-hoc',
    specSlug: 'loi-song-sinh-hoc',
    label: 'Nhịp sinh học & Thói quen',
    editorialTeamSlug: 'ban-bien-tap-loi-song-sinh-hoc',
    authorId: 'author-bbt',
    defaultHealthSensitive: false,
    defaultCtaSlug: 'tu-van-lo-trinh-7-ngay',
  },
  {
    categoryId: 'cat-benh-ly',
    canonicalSlug: 'benh-ly-tham-khao',
    specSlug: 'benh-ly-tham-khao',
    label: 'Bệnh lý tham khảo (YMYL)',
    editorialTeamSlug: 'ban-bien-tap-duoc-thao-ymyl',
    authorId: 'author-bbt',
    defaultHealthSensitive: true,
    defaultCtaSlug: null,
  },
  {
    categoryId: 'cat-duoc-thao',
    canonicalSlug: 'duoc-thao-uc',
    specSlug: 'duoc-thao-uc',
    label: 'Dược thảo Úc tham khảo',
    editorialTeamSlug: 'ban-bien-tap-duoc-thao-ymyl',
    authorId: 'author-bbt',
    defaultHealthSensitive: true,
    defaultCtaSlug: 'mua-immune-reviver',
  },
];

const ALIAS_LOOKUP: Record<string, CategoryMapping> = {
  'cat-triet-ly': CATEGORY_MAP_LIST[0],
  'chua-lanh-tu-nhien': CATEGORY_MAP_LIST[0],
  'nen-tang-triet-ly': CATEGORY_MAP_LIST[0],
  'cat-thuc-duong': CATEGORY_MAP_LIST[1],
  'thuc-duong-hien-dai': CATEGORY_MAP_LIST[1],
  'cat-thuc-pham': CATEGORY_MAP_LIST[2],
  'thuc-pham-quan-binh': CATEGORY_MAP_LIST[2],
  'cat-nhip-sinh-hoc': CATEGORY_MAP_LIST[3],
  'loi-song-sinh-hoc': CATEGORY_MAP_LIST[3],
  'nhip-sinh-hoc': CATEGORY_MAP_LIST[3],
  'cat-benh-ly': CATEGORY_MAP_LIST[4],
  'benh-ly-tham-khao': CATEGORY_MAP_LIST[4],
  'cat-duoc-thao': CATEGORY_MAP_LIST[5],
  'duoc-thao-uc': CATEGORY_MAP_LIST[5],
  'duoc-thao-uc-tham-khao': CATEGORY_MAP_LIST[5],
};

export function resolveCategoryMapping(slugOrId: string): CategoryMapping | null {
  const key = (slugOrId || '').trim().toLowerCase();
  return ALIAS_LOOKUP[key] ?? null;
}

export function listAllCategories(): CategoryMapping[] {
  return CATEGORY_MAP_LIST;
}

export function normalizeRiskLevel(raw: unknown): RiskLevel {
  if (raw === 'low' || raw === 'moderate_ymyl' || raw === 'high_toxicity_risk') {
    return raw;
  }
  return 'moderate_ymyl';
}

export function removeVietnameseAccents(input: string): string {
  return (input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/\s+/g, ' ')
    .trim();
}

export function slugifyVietnamese(input: string): string {
  return removeVietnameseAccents(input)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96);
}

/**
 * Returns current calendar date in ICT (Asia/Ho_Chi_Minh, UTC+7) formatted YYYY-MM-DD.
 */
export function getIctDateString(now: Date = new Date()): string {
  const ictMs = now.getTime() + 7 * 60 * 60 * 1000;
  return new Date(ictMs).toISOString().slice(0, 10);
}

export function clampDailyLimit(raw?: string): number {
  const parsed = Number.parseInt(raw || '3', 10);
  if (!Number.isFinite(parsed) || parsed < 1) return 1;
  return Math.min(parsed, 3);
}

/**
 * Constant-time Bearer token verification (fail-closed when secret unset or < 16 chars).
 */
export function verifyBearerSecret(request: Request, configuredSecret?: string): {
  ok: boolean;
  status: number;
  message: string;
} {
  const expected = (configuredSecret || '').trim();
  if (expected.length < 16) {
    return {
      ok: false,
      status: 503,
      message: 'ADMIN_API_SECRET chưa được cấu hình (tối thiểu 16 ký tự).',
    };
  }
  const authHeader = request.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) {
    return { ok: false, status: 401, message: 'Thiếu header Authorization: Bearer <token>.' };
  }
  const provided = authHeader.slice(7).trim();
  const enc = new TextEncoder();
  const a = enc.encode(provided);
  const b = enc.encode(expected);
  const maxLen = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < maxLen; i++) {
    diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  }
  if (diff !== 0) {
    return { ok: false, status: 401, message: 'Token xác thực không hợp lệ.' };
  }
  return { ok: true, status: 200, message: 'ok' };
}

/**
 * Purges BOTH chualanh-net live KV keys (v2 + legacy) AND spec cache:* keys.
 */
export function buildPurgeCacheKeys(categorySlug: string, articleSlug: string): string[] {
  return Array.from(
    new Set([
      // Live chualanh-net Worker KV keys (src/worker.ts)
      'articles:published:v2',
      'articles:published',
      'seo:registry:v2',
      'seo:registry',
      'seo:sitemap',
      'seo:llms',
      'seo:llms-full',
      'seo:robots',
      // Spec-aligned cache keys
      'cache:home',
      'cache:sitemap',
      `cache:category:${categorySlug}`,
      `cache:article:${articleSlug}`,
    ])
  );
}

export async function purgeCaches(
  env: ContentWorkerEnv,
  categorySlug: string,
  articleSlug: string
): Promise<string[]> {
  const keys = buildPurgeCacheKeys(categorySlug, articleSlug);
  await Promise.all(keys.map((key) => env.CACHE_KV.delete(key).catch(() => undefined)));
  return keys;
}

export function buildCorsHeaders(request: Request, env: ContentWorkerEnv): Record<string, string> {
  const siteOrigin = (env.SITE_URL || 'https://chualanh.net').replace(/\/+$/, '');
  const reqOrigin = request.headers.get('Origin') || '';
  const allowedOrigin =
    reqOrigin === siteOrigin || reqOrigin === 'http://localhost:3000' || reqOrigin === 'http://127.0.0.1:3000'
      ? reqOrigin
      : siteOrigin;

  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    Vary: 'Origin',
  };
}
