import type {
  AiContentPillar,
  AiEditorialJob,
  AiPromptTemplate,
  Article,
  AustralianHerb,
  CmsAuditLog,
  FoodItem,
  FunnelClickEvent,
  FunnelCtaMapping,
  FunnelDestination,
  HealingProtocol,
  HealthCondition,
  KnowledgeUnit,
  R2MediaAsset,
  SearchResult,
  SeoGeoMetadata,
} from '../../shared/types';

export interface AuthStatusResponse {
  mode: 'env_configured' | 'claimed' | 'needs_setup';
  envConfigured: boolean;
  hasClaimedAdmin: boolean;
}

export interface AdminDashboardResponse {
  counts: {
    articlesPublished: number;
    articlesReview: number;
    foods: number;
    herbs: number;
    highRiskHerbsBlocked: number;
    protocols: number;
    knowledgeUnits: number;
    totalFunnelClicks: number;
    mediaAssets: number;
    kvEntries: number;
  };
  topCtas: Array<{ cta_slug: string; clicks: number }>;
  dailyClicks: Array<{ date: string; clicks: number }>;
  auditLogs: CmsAuditLog[];
}

export class ApiUnauthorizedError extends Error {
  constructor(message = 'Phiên quản trị không hợp lệ hoặc đã hết hạn.') {
    super(message);
    this.name = 'ApiUnauthorizedError';
  }
}

async function requestJson<T>(
  url: string,
  options: RequestInit = {},
  adminToken?: string | null
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (adminToken) {
    headers.set('Authorization', `Bearer ${adminToken}`);
  }

  const res = await fetch(url, { ...options, headers });
  const text = await res.text();
  let parsed: Record<string, unknown> = {};
  try {
    parsed = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    parsed = { error: text || 'Phản hồi máy chủ không hợp lệ.' };
  }

  if (res.status === 401) {
    throw new ApiUnauthorizedError(String(parsed.error || 'Yêu cầu xác thực quản trị.'));
  }

  if (!res.ok) {
    throw new Error(String(parsed.error || `Lỗi máy chủ (${res.status})`));
  }

  return parsed as T;
}

export const apiClient = {
  // Auth
  getAuthStatus: () => requestJson<AuthStatusResponse>('/api/auth/status'),
  setupFirstAdmin: (token: string) =>
    requestJson<{ authenticated: boolean; role: string }>('/api/auth/setup', {
      method: 'POST',
      body: JSON.stringify({ token }),
    }),
  verifyAdminToken: (token: string) =>
    requestJson<{ authenticated: boolean; role: string }>(
      '/api/auth/verify',
      { method: 'POST' },
      token
    ),

  // Public Data
  getFoods: (classification = 'all') =>
    requestJson<{ source: string; items: FoodItem[] }>(
      `/api/foods?classification=${encodeURIComponent(classification)}`
    ),
  getHerbs: () => requestJson<{ source: string; items: AustralianHerb[] }>('/api/herbs'),
  getProtocols: () => requestJson<{ source: string; items: HealingProtocol[] }>('/api/protocols'),
  getConditions: () => requestJson<{ source: string; items: HealthCondition[] }>('/api/conditions'),
  getArticles: () => requestJson<{ source: string; items: Article[] }>('/api/articles'),
  getArticleBySlug: (slug: string) =>
    requestJson<{ item: Article; seo: SeoGeoMetadata | null }>(
      `/api/articles/${encodeURIComponent(slug)}`
    ),
  getFunnelCtas: () => requestJson<{ items: FunnelCtaMapping[] }>('/api/funnel/ctas'),
  search: (q: string) =>
    requestJson<{ query: string; normalized: string; items: SearchResult[] }>(
      `/api/search?q=${encodeURIComponent(q)}`
    ),

  // Admin CMS
  getAdminDashboard: (token: string) =>
    requestJson<AdminDashboardResponse>('/api/admin/dashboard', {}, token),
  getAdminArticles: (token: string) =>
    requestJson<{ items: Article[] }>('/api/admin/articles', {}, token),
  createArticle: (token: string, payload: Partial<Article>) =>
    requestJson<{ item: Article }>(
      '/api/articles',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),
  updateArticle: (token: string, id: string, payload: Partial<Article>) =>
    requestJson<{ item: Article }>(
      `/api/articles/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    ),
  deleteArticle: (token: string, id: string) =>
    requestJson<{ deleted: boolean }>(
      `/api/articles/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      token
    ),

  getKnowledgeUnits: (token: string) =>
    requestJson<{ items: KnowledgeUnit[] }>('/api/admin/knowledge-units', {}, token),
  createKnowledgeUnit: (token: string, payload: Partial<KnowledgeUnit>) =>
    requestJson<{ item: KnowledgeUnit }>(
      '/api/knowledge-units',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),

  getAdminFunnel: (token: string) =>
    requestJson<{
      destinations: FunnelDestination[];
      ctas: FunnelCtaMapping[];
      recentClicks: FunnelClickEvent[];
    }>('/api/admin/funnel', {}, token),
  updateFunnelDestination: (token: string, id: string, payload: Partial<FunnelDestination>) =>
    requestJson<{ item: FunnelDestination }>(
      `/api/funnel/destinations/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    ),
  updateFunnelCta: (token: string, id: string, payload: Partial<FunnelCtaMapping>) =>
    requestJson<{ item: FunnelCtaMapping }>(
      `/api/funnel/ctas/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    ),

  getAdminSeoGeo: (token: string) =>
    requestJson<{ items: SeoGeoMetadata[]; kvEntries: number }>('/api/admin/seo-geo', {}, token),
  updateSeoGeo: (token: string, id: string, payload: Partial<SeoGeoMetadata>) =>
    requestJson<{ item: SeoGeoMetadata }>(
      `/api/seo-geo/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    ),
  purgeKvCache: (token: string) =>
    requestJson<{ purged: number }>('/api/admin/cache/purge', { method: 'POST' }, token),

  getAdminMedia: (token: string) =>
    requestJson<{ items: R2MediaAsset[] }>('/api/admin/media', {}, token),
  uploadMedia: (
    token: string,
    payload: {
      fileName: string;
      mimeType: string;
      base64Data: string;
      entityType: string;
      altText: string;
    }
  ) =>
    requestJson<{ item: R2MediaAsset }>(
      '/api/upload',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),

  getAiStudio: (token: string) =>
    requestJson<{
      pillars: AiContentPillar[];
      templates: AiPromptTemplate[];
      jobs: AiEditorialJob[];
    }>('/api/admin/ai-studio', {}, token),
  createAiJob: (token: string, payload: { pillar_id: string; topic_title: string }) =>
    requestJson<{ item: AiEditorialJob }>(
      '/api/ai/jobs',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),
  runAiJob: (token: string, id: string) =>
    requestJson<{ job: AiEditorialJob; article: Article }>(
      `/api/ai/jobs/${encodeURIComponent(id)}/run`,
      { method: 'POST' },
      token
    ),
  approveAiJob: (token: string, id: string) =>
    requestJson<{ job: AiEditorialJob; article: Article }>(
      `/api/ai/jobs/${encodeURIComponent(id)}/approve`,
      { method: 'POST' },
      token
    ),
};
