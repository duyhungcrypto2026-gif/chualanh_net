import type {
  AiContentPillar,
  AiEditorialJob,
  AiPromptTemplate,
  Article,
  AustralianHerb,
  CmsAuditLog,
  DiagramItem,
  FoodItem,
  FunnelClickEvent,
  FunnelCtaMapping,
  FunnelDestination,
  GlossaryTerm,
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
    articlesDraft: number;
    articlesReview: number;
    articlesPublished: number;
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
  clicksByDevice?: Record<string, number>;
  auditLogs: CmsAuditLog[];
}

export interface ContentFactoryQueueItem {
  id: string;
  topic_title: string;
  category_slug: string;
  category_id: string;
  target_keywords?: string;
  risk_level: 'low' | 'moderate_ymyl' | 'high_toxicity_risk';
  priority: number;
  status: 'queued' | 'processing' | 'done' | 'failed' | 'skipped';
  source?: string;
  article_slug?: string | null;
  error_message?: string | null;
  created_at?: string;
}

export interface ContentFactoryPendingArticle {
  id: string;
  slug: string;
  title: string;
  category_id: string;
  status: string;
  reading_time_min?: number;
  cta_slug?: string | null;
  health_sensitive?: number | boolean;
  reviewed_by_note?: string;
  updated_at?: string;
}

export interface ContentFactoryRunLog {
  id: string;
  run_date_ict: string;
  trigger_source: string;
  queue_id?: string | null;
  article_slug?: string | null;
  status: string;
  publish_status?: string | null;
  word_count?: number;
  blocker_count?: number;
  warning_count?: number;
  image_provider?: string | null;
  duration_ms?: number;
  error_message?: string | null;
  created_at?: string;
}

export interface ContentFactoryStatusResponse {
  ok: boolean;
  tablesReady: boolean;
  geminiConfigured: boolean;
  workersAiBound: boolean;
  publishedArticlesCount: number;
  runDateIct: string;
  quota: {
    usedToday: number;
    dailyLimit: number;
    remainingToday: number;
  };
  config: {
    publishMode: 'pending_review' | 'auto_publish';
    geminiModel: string;
    imageProvider: 'workers_ai' | 'gemini_imagen';
    cronsIct: string[];
  };
  queueSummary: Record<string, number>;
  queueItems: ContentFactoryQueueItem[];
  pendingReviewArticles: ContentFactoryPendingArticle[];
  recentRuns: ContentFactoryRunLog[];
}


export class ApiUnauthorizedError extends Error {
  constructor(message = 'Phiên quản trị không hợp lệ hoặc đã hết hạn.') {
    super(message);
    this.name = 'ApiUnauthorizedError';
  }
}

export class ApiConflictError extends Error {
  flaggedTerms: string[];
  requiresOverrideReason: boolean;
  constructor(message: string, flaggedTerms: string[] = [], requiresOverrideReason = false) {
    super(message);
    this.name = 'ApiConflictError';
    this.flaggedTerms = flaggedTerms;
    this.requiresOverrideReason = requiresOverrideReason;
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

  if (res.status === 409) {
    throw new ApiConflictError(
      String(parsed.error || 'Xung đột trạng thái xử lý (409).'),
      Array.isArray(parsed.flaggedTerms) ? parsed.flaggedTerms.map(String) : [],
      Boolean(parsed.requires_override_reason)
    );
  }

  if (!res.ok) {
    throw new Error(String(parsed.error || `Lỗi máy chủ (${res.status})`));
  }

  return parsed as T;
}

const prefetchCache = new Map<string, { expiresAt: number; promise: Promise<unknown> }>();

export function prefetchApi(url: string, ttlMs = 30000): void {
  const existing = prefetchCache.get(url);
  if (existing && existing.expiresAt > Date.now()) return;
  const promise = fetch(url)
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null);
  prefetchCache.set(url, { expiresAt: Date.now() + ttlMs, promise });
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
  getGlossary: () => requestJson<{ source: string; items: GlossaryTerm[] }>('/api/glossary'),
  getDiagrams: () => requestJson<{ source: string; items: DiagramItem[] }>('/api/diagrams'),
  search: (q: string) =>
    requestJson<{ query: string; normalized: string; items: SearchResult[] }>(
      `/api/search?q=${encodeURIComponent(q)}`
    ),

  // Admin Dashboard & Articles CRUD
  getAdminDashboard: (token: string) =>
    requestJson<AdminDashboardResponse>('/api/admin/dashboard', {}, token),
  getAdminArticles: (token: string) =>
    requestJson<{ items: Article[] }>('/api/admin/articles', {}, token),
  createArticle: (token: string, payload: Partial<Article>) =>
    requestJson<{ item: Article }>(
      '/api/admin/articles',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),
  updateArticle: (token: string, id: string, payload: Partial<Article>) =>
    requestJson<{ item: Article }>(
      `/api/admin/articles/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    ),
  deleteArticle: (token: string, id: string) =>
    requestJson<{ deleted: boolean }>(
      `/api/admin/articles/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      token
    ),

  // Admin Foods CRUD
  getAdminFoods: (token: string) =>
    requestJson<{ items: FoodItem[] }>('/api/admin/foods', {}, token),
  createFood: (token: string, payload: Partial<FoodItem>) =>
    requestJson<{ item: FoodItem }>(
      '/api/admin/foods',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),
  updateFood: (token: string, id: string, payload: Partial<FoodItem>) =>
    requestJson<{ item: FoodItem }>(
      `/api/admin/foods/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    ),
  deleteFood: (token: string, id: string) =>
    requestJson<{ deleted: boolean }>(
      `/api/admin/foods/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      token
    ),

  // Admin Herbs CRUD
  getAdminHerbs: (token: string) =>
    requestJson<{ items: AustralianHerb[] }>('/api/admin/herbs', {}, token),
  createHerb: (token: string, payload: Partial<AustralianHerb>) =>
    requestJson<{ item: AustralianHerb }>(
      '/api/admin/herbs',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),
  updateHerb: (token: string, id: string, payload: Partial<AustralianHerb>) =>
    requestJson<{ item: AustralianHerb }>(
      `/api/admin/herbs/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    ),
  deleteHerb: (token: string, id: string) =>
    requestJson<{ deleted: boolean }>(
      `/api/admin/herbs/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      token
    ),

  // Admin Protocols & Knowledge Units CRUD
  getAdminProtocols: (token: string) =>
    requestJson<{ items: HealingProtocol[] }>('/api/admin/protocols', {}, token),
  createProtocol: (token: string, payload: Partial<HealingProtocol>) =>
    requestJson<{ item: HealingProtocol }>(
      '/api/admin/protocols',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),
  updateProtocol: (token: string, id: string, payload: Partial<HealingProtocol>) =>
    requestJson<{ item: HealingProtocol }>(
      `/api/admin/protocols/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    ),
  deleteProtocol: (token: string, id: string) =>
    requestJson<{ deleted: boolean }>(
      `/api/admin/protocols/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      token
    ),

  getKnowledgeUnits: (token: string) =>
    requestJson<{ items: KnowledgeUnit[] }>('/api/admin/knowledge-units', {}, token),
  createKnowledgeUnit: (token: string, payload: Partial<KnowledgeUnit>) =>
    requestJson<{ item: KnowledgeUnit }>(
      '/api/admin/knowledge-units',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),
  deleteKnowledgeUnit: (token: string, id: string) =>
    requestJson<{ deleted: boolean }>(
      `/api/admin/knowledge-units/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      token
    ),

  // Admin Glossary & Diagrams CRUD
  getAdminGlossary: (token: string) =>
    requestJson<{ items: GlossaryTerm[] }>('/api/admin/glossary', {}, token),
  createGlossaryTerm: (token: string, payload: Partial<GlossaryTerm>) =>
    requestJson<{ item: GlossaryTerm }>(
      '/api/admin/glossary',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),
  updateGlossaryTerm: (token: string, id: string, payload: Partial<GlossaryTerm>) =>
    requestJson<{ item: GlossaryTerm }>(
      `/api/admin/glossary/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    ),
  deleteGlossaryTerm: (token: string, id: string) =>
    requestJson<{ deleted: boolean }>(
      `/api/admin/glossary/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      token
    ),
  getAdminDiagrams: (token: string) =>
    requestJson<{ items: DiagramItem[] }>('/api/admin/diagrams', {}, token),
  createDiagram: (token: string, payload: Partial<DiagramItem>) =>
    requestJson<{ item: DiagramItem }>(
      '/api/admin/diagrams',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),
  updateDiagram: (token: string, id: string, payload: Partial<DiagramItem>) =>
    requestJson<{ item: DiagramItem }>(
      `/api/admin/diagrams/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    ),
  deleteDiagram: (token: string, id: string) =>
    requestJson<{ deleted: boolean }>(
      `/api/admin/diagrams/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      token
    ),

  // Admin Funnel Manager
  getAdminFunnel: (token: string) =>
    requestJson<{
      destinations: FunnelDestination[];
      ctas: FunnelCtaMapping[];
      recentClicks: FunnelClickEvent[];
    }>('/api/admin/funnel', {}, token),
  updateFunnelDestination: (token: string, id: string, payload: Partial<FunnelDestination>) =>
    requestJson<{ item: FunnelDestination }>(
      `/api/admin/funnel/destinations/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    ),
  updateFunnelCta: (token: string, id: string, payload: Partial<FunnelCtaMapping>) =>
    requestJson<{ item: FunnelCtaMapping }>(
      `/api/admin/funnel/ctas/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    ),

  // Admin SEO/GEO & KV Cache
  getAdminSeoGeo: (token: string) =>
    requestJson<{ items: SeoGeoMetadata[]; kvEntries: number }>('/api/admin/seo-geo', {}, token),
  updateSeoGeo: (token: string, id: string, payload: Partial<SeoGeoMetadata>) =>
    requestJson<{ item: SeoGeoMetadata }>(
      `/api/admin/seo-geo/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    ),
  purgeKvCache: (token: string) =>
    requestJson<{ purged: number }>('/api/admin/cache/purge', { method: 'POST' }, token),
  rebuildSearchIndex: (token: string) =>
    requestJson<{ indexed: number }>('/api/admin/search/rebuild', { method: 'POST' }, token),

  // Admin Media R2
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
      caption?: string;
    }
  ) =>
    requestJson<{ item: R2MediaAsset; deduplicated?: boolean }>(
      '/api/upload',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),
  deleteMedia: (token: string, id: string) =>
    requestJson<{ deleted: boolean; id: string }>(
      `/api/admin/media/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      token
    ),

  // Admin AI Content Studio
  getAiStudio: (token: string) =>
    requestJson<{
      pillars: AiContentPillar[];
      templates: AiPromptTemplate[];
      jobs: AiEditorialJob[];
      draftArticles?: Record<string, Article>;
    }>('/api/admin/ai-studio', {}, token),
  updateAiTemplate: (token: string, id: string, payload: Partial<AiPromptTemplate>) =>
    requestJson<{ item: AiPromptTemplate }>(
      `/api/admin/ai/templates/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    ),
  createAiJob: (token: string, payload: { pillar_id: string; topic_title: string }) =>
    requestJson<{ item: AiEditorialJob }>(
      '/api/admin/ai/jobs',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),
  runAiJob: (token: string, id: string) =>
    requestJson<{ job: AiEditorialJob; article: Article }>(
      `/api/admin/ai/jobs/${encodeURIComponent(id)}/run`,
      { method: 'POST' },
      token
    ),
  approveAiJob: (token: string, id: string, overrideReason?: string) =>
    requestJson<{ job: AiEditorialJob; article: Article }>(
      `/api/admin/ai/jobs/${encodeURIComponent(id)}/approve`,
      {
        method: 'POST',
        body: overrideReason ? JSON.stringify({ override_reason: overrideReason }) : undefined,
      },
      token
    ),

  // Admin Automated Content Factory (Worker + Cron + D1 Queue)
  getContentFactoryStatus: (token: string) =>
    requestJson<ContentFactoryStatusResponse>('/api/admin/content-factory/status', {}, token),
  enqueueContentFactoryTopics: (
    token: string,
    items: Array<{
      topic_title: string;
      category_slug: string;
      target_keywords?: string;
      risk_level?: 'low' | 'moderate_ymyl' | 'high_toxicity_risk';
      priority?: number;
    }>
  ) =>
    requestJson<{
      ok: boolean;
      insertedCount: number;
      inserted: Array<{ id: string; topic_title: string; category_id: string }>;
      errors?: string[];
    }>(
      '/api/admin/content-factory/queue',
      { method: 'POST', body: JSON.stringify({ items }) },
      token
    ),
  triggerContentFactory: (token: string) =>
    requestJson<{
      ok: boolean;
      status: string;
      runId?: string;
      articleSlug?: string;
      publishStatus?: string;
      wordCount?: number;
      reason?: string;
    }>('/api/admin/content-factory/trigger', { method: 'POST' }, token),
  approveContentFactoryArticle: (token: string, slug: string) =>
    requestJson<{
      ok: boolean;
      message?: string;
      article?: { slug: string; title: string; publishedAt: string; url: string };
    }>(`/api/admin/content-factory/approve/${encodeURIComponent(slug)}`, { method: 'POST' }, token),
};
