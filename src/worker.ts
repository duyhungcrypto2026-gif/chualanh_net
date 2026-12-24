import type { Env } from './shared/env';
import { verifyAdminToken } from './shared/auth';
import {
  buildCorsHeaders,
  jsonResponse,
  removeVietnameseAccents,
  slugifyVietnamese,
  textResponse,
} from './shared/http';
import { getOrSetCache, invalidateCacheKeys } from './shared/kvCache';
import {
  auditYmylContent,
  buildFunnelRedirectUrl,
  extractSafeRefererPath,
  isArticleCtaLocked,
  isBotUserAgent,
  isSafeHttpUrl,
  resolveSafeHerbCtaSlug,
} from './shared/ymyl';
import {
  buildSeoHeadAppendHtml,
  DEFAULT_STABLE_LASTMOD,
  generateAdsTxt,
  generateEmbedScriptJs,
  generateLlmsFullDigest,
  generateLlmsTxt,
  generateRobotsTxt,
  generateSitemapXml,
  LEGACY_ROUTE_REDIRECTS,
  resolveSeoForRoute,
  type SeoCatalogSnapshot,
} from './modules/seo-geo/domain/generators';
import { computeWeakEtag, matchesIfNoneMatch } from './shared/edgeCache';
import { stripSafeDisclaimers } from './shared/articleAudit';
import { isSafeSvgMarkup, sanitizeSvgMarkup } from './shared/diagramShortcode';
import { createInitialSeedState } from './data/seedData';
import {
  callGeminiRestForDraft,
  runGroundedAiEditorialPipeline,
} from './modules/ai-content-factory/domain/pipeline';
import {
  adaptMainEnvToContentWorker,
  handleAdminContentFactoryRoute,
} from './modules/content-factory/workerRoutes';
import { runContentFactoryCycle } from '../workers/content-worker/src/pipeline';
import {
  buildR2ObjectKey,
  buildR2PublicUrl,
  computeSha256Hex,
  isValidR2ObjectKey,
  R2_IMMUTABLE_CACHE_CONTROL,
  validateR2Upload,
} from './modules/media-r2/domain/mediaRules';
import type {
  AiContentPillar,
  AiEditorialJob,
  AiPromptTemplate,
  Article,
  AustralianHerb,
  DiagramItem,
  FoodItem,
  FunnelCtaMapping,
  FunnelDestination,
  GlossaryTerm,
  HealingProtocol,
  HealthCondition,
  KnowledgeUnit,
  SeoGeoMetadata,
} from './shared/types';

/**
 * Cloudflare Workers Composition Root for chualanh.net
 * Pure Web Standards (D1 + KV + R2 + ASSETS + HTMLRewriter + Cron).
 * Zero Node.js built-in imports (fs/path/os).
 */

const ALL_CACHE_KEYS = [
  'seo:robots',
  'seo:sitemap',
  'seo:llms',
  'seo:llms-full',
  'seo:registry',
  'seo:registry:v2',
  'articles:published',
  'articles:published:v2',
  'foods:list:all',
  'foods:list:prefer_q5',
  'foods:list:avoid_q3',
  'foods:list:conditional',
  'herbs:list',
  'protocols:list',
  'glossary:list',
  'diagrams:list',
];

function jsonWithEtag(
  request: Request,
  payload: unknown,
  cors: Record<string, string>,
  maxAgeSec = 120
): Response {
  const serialized = JSON.stringify(payload);
  const etagInput =
    payload && typeof payload === 'object' && !Array.isArray(payload) && 'source' in (payload as Record<string, unknown>)
      ? JSON.stringify({ ...(payload as Record<string, unknown>), source: undefined })
      : serialized;
  const etag = computeWeakEtag(etagInput);
  const cacheControl = `public, max-age=${maxAgeSec}, stale-while-revalidate=600`;
  if (matchesIfNoneMatch(request.headers.get('If-None-Match'), etag)) {
    return new Response(null, {
      status: 304,
      headers: {
        ...cors,
        ETag: etag,
        'Cache-Control': cacheControl,
      },
    });
  }
  return new Response(serialized, {
    status: 200,
    headers: {
      ...cors,
      'Content-Type': 'application/json; charset=utf-8',
      ETag: etag,
      'Cache-Control': cacheControl,
    },
  });
}

const AUTH_RATE_LIMIT_MAX_FAILS = 10;
const AUTH_RATE_LIMIT_WINDOW_SEC = 900; // 15 minutes
const DEFAULT_AI_DAILY_QUOTA = 5;

function withSecurityHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function getClientIp(request: Request): string {
  const cfIp = request.headers.get('CF-Connecting-IP');
  if (cfIp) return cfIp.trim();
  const forwarded = request.headers.get('X-Forwarded-For');
  if (forwarded) return forwarded.split(',')[0].trim();
  return 'unknown';
}

function isMutationMethod(method: string): boolean {
  return method === 'POST' || method === 'PUT' || method === 'DELETE' || method === 'PATCH';
}

function isAllowedFunnelBaseUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (/^https:\/\/\[[A-Z0-9_]+\]$/.test(trimmed)) return true;
  return isSafeHttpUrl(trimmed);
}

function safeJsonParse<T>(raw: unknown, fallback: T): T {
  try {
    return JSON.parse(String(raw ?? '')) as T;
  } catch {
    return fallback;
  }
}

function writeAuditLog(
  env: Env,
  ctx: ExecutionContext,
  action: string,
  entityType: string,
  entityId: string,
  summary: string
): void {
  ctx.waitUntil(
    env.DB.prepare(
      'INSERT INTO cms_audit_logs (id, action, entity_type, entity_id, summary, actor) VALUES (?, ?, ?, ?, ?, ?)'
    )
      .bind(crypto.randomUUID(), action, entityType, entityId, summary, 'admin_token')
      .run()
  );
}

function syncSearchFts(
  env: Env,
  ctx: ExecutionContext,
  entry: {
    entityId: string;
    entityType: string;
    slug: string;
    title: string;
    excerpt: string;
    bodyText: string;
  }
): void {
  const unsignedTitle = removeVietnameseAccents(entry.title);
  const unsignedBody = removeVietnameseAccents(`${entry.title} ${entry.excerpt} ${entry.bodyText}`);
  ctx.waitUntil(
    (async () => {
      await env.DB.prepare('DELETE FROM search_index_fts WHERE entity_id = ?')
        .bind(entry.entityId)
        .run();
      await env.DB.prepare(
        'INSERT INTO search_index_fts (entity_id, entity_type, slug, title, title_unsigned, excerpt, body_unsigned) VALUES (?, ?, ?, ?, ?, ?, ?)'
      )
        .bind(
          entry.entityId,
          entry.entityType,
          entry.slug,
          entry.title,
          unsignedTitle,
          entry.excerpt,
          unsignedBody
        )
        .run();
    })()
  );
}

function deleteSearchFts(env: Env, ctx: ExecutionContext, entityId: string): void {
  ctx.waitUntil(
    env.DB.prepare('DELETE FROM search_index_fts WHERE entity_id = ?').bind(entityId).run()
  );
}

async function rebuildAllSearchFts(env: Env): Promise<number> {
  const [articles, foods, herbs, protocols, conditions] = await Promise.all([
    env.DB.prepare("SELECT id, slug, title, excerpt, content_markdown FROM articles WHERE status = 'published'").all<
      Record<string, unknown>
    >(),
    env.DB.prepare('SELECT id, slug, name, summary, cooking_tip FROM food_items').all<
      Record<string, unknown>
    >(),
    env.DB.prepare('SELECT id, slug, name, english_name, summary, safety_warning FROM australian_herbs').all<
      Record<string, unknown>
    >(),
    env.DB.prepare('SELECT id, slug, title, summary, geo_direct_answer FROM healing_protocols').all<
      Record<string, unknown>
    >(),
    env.DB.prepare('SELECT id, slug, name, summary, lifestyle_focus FROM health_conditions').all<
      Record<string, unknown>
    >(),
  ]);

  await env.DB.prepare('DELETE FROM search_index_fts').run();

  const entries: Array<{
    entityId: string;
    entityType: string;
    slug: string;
    title: string;
    excerpt: string;
    body: string;
  }> = [];

  for (const a of articles.results) {
    entries.push({
      entityId: String(a.id),
      entityType: 'article',
      slug: String(a.slug),
      title: String(a.title),
      excerpt: String(a.excerpt || ''),
      body: String(a.content_markdown || ''),
    });
  }
  for (const f of foods.results) {
    entries.push({
      entityId: String(f.id),
      entityType: 'food',
      slug: String(f.slug),
      title: String(f.name),
      excerpt: String(f.summary || ''),
      body: String(f.cooking_tip || ''),
    });
  }
  for (const h of herbs.results) {
    entries.push({
      entityId: String(h.id),
      entityType: 'herb',
      slug: String(h.slug),
      title: String(h.name),
      excerpt: String(h.summary || ''),
      body: `${String(h.english_name || '')} ${String(h.safety_warning || '')}`,
    });
  }
  for (const p of protocols.results) {
    entries.push({
      entityId: String(p.id),
      entityType: 'protocol',
      slug: String(p.slug),
      title: String(p.title),
      excerpt: String(p.summary || ''),
      body: String(p.geo_direct_answer || ''),
    });
  }
  for (const c of conditions.results) {
    entries.push({
      entityId: String(c.id),
      entityType: 'condition',
      slug: String(c.slug),
      title: String(c.name),
      excerpt: String(c.summary || ''),
      body: String(c.lifestyle_focus || ''),
    });
  }

  for (const item of entries) {
    const unsignedTitle = removeVietnameseAccents(item.title);
    const unsignedBody = removeVietnameseAccents(`${item.title} ${item.excerpt} ${item.body}`);
    await env.DB.prepare(
      'INSERT INTO search_index_fts (entity_id, entity_type, slug, title, title_unsigned, excerpt, body_unsigned) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
      .bind(
        item.entityId,
        item.entityType,
        item.slug,
        item.title,
        unsignedTitle,
        item.excerpt,
        unsignedBody
      )
      .run();
  }

  return entries.length;
}

async function loadSeoEntriesFromD1(env: Env): Promise<SeoGeoMetadata[]> {
  const rows = await env.DB.prepare(
    'SELECT id, entity_type, entity_slug, route_path, meta_title, meta_description, geo_direct_answer, schema_type, faq_json, llms_txt_priority, is_indexable, updated_at FROM seo_geo_metadata ORDER BY llms_txt_priority DESC'
  ).all<Record<string, unknown>>();

  return rows.results.map((r) => ({
    id: String(r.id),
    entity_type: String(r.entity_type),
    entity_slug: String(r.entity_slug),
    route_path: String(r.route_path),
    meta_title: String(r.meta_title),
    meta_description: String(r.meta_description),
    geo_direct_answer: String(r.geo_direct_answer),
    schema_type: String(r.schema_type),
    faq: safeJsonParse(r.faq_json, []),
    llms_txt_priority: Number(r.llms_txt_priority || 50),
    is_indexable: Number(r.is_indexable) === 1,
    updated_at: String(r.updated_at || DEFAULT_STABLE_LASTMOD),
  }));
}

async function loadSeoCatalogSnapshotFromD1(env: Env): Promise<SeoCatalogSnapshot> {
  const { data } = await getOrSetCache<SeoCatalogSnapshot>(env.KV, 'seo:registry:v2', 43200, async () => {
    const [seoMeta, artRows, foodRows, herbRows, protoRows, stepRows, condRows] = await Promise.all([
      loadSeoEntriesFromD1(env),
      env.DB.prepare(
        `SELECT a.id, a.slug, a.title, a.title_unsigned, a.category_id, a.status, a.excerpt,
                a.geo_direct_answer, a.reading_time_min, a.cover_image_url, a.cta_slug,
                a.ymyl_verified, a.health_sensitive, a.published_at, a.updated_at,
                a.reviewed_by_note, a.reviewed_at, a.source_ku_codes_json,
                c.name as category_name, au.display_name as author_name
         FROM articles a
         LEFT JOIN article_categories c ON c.id = a.category_id
         LEFT JOIN authors au ON au.id = a.author_id
         WHERE a.status = 'published'
         ORDER BY a.published_at DESC`
      ).all<Record<string, unknown>>(),
      env.DB.prepare('SELECT * FROM food_items ORDER BY classification, name').all<Record<string, unknown>>(),
      env.DB.prepare('SELECT * FROM australian_herbs ORDER BY risk_level, name').all<Record<string, unknown>>(),
      env.DB.prepare('SELECT * FROM healing_protocols').all<Record<string, unknown>>(),
      env.DB.prepare('SELECT * FROM protocol_steps ORDER BY protocol_id, step_number ASC').all<
        Record<string, unknown>
      >(),
      env.DB.prepare('SELECT * FROM health_conditions').all<Record<string, unknown>>(),
    ]);

    const articles: Article[] = artRows.results.map((r) => ({
      id: String(r.id),
      slug: String(r.slug),
      title: String(r.title),
      title_unsigned: String(r.title_unsigned || ''),
      category_id: String(r.category_id || ''),
      category_name: String(r.category_name || 'Thực dưỡng hiện đại'),
      author_name: String(r.author_name || 'Ban Biên Tập chualanh.net'),
      status: String(r.status || 'published') as Article['status'],
      excerpt: String(r.excerpt || ''),
      geo_direct_answer: String(r.geo_direct_answer || ''),
      content_markdown: '',
      micro_habit_swap: {
        before: '',
        after: '',
        impact: '',
        timeNeeded: '',
      },
      reading_time_min: Number(r.reading_time_min || 4),
      cover_image_url: r.cover_image_url ? String(r.cover_image_url) : null,
      cta_slug: isArticleCtaLocked({ slug: String(r.slug) }) ? null : r.cta_slug ? String(r.cta_slug) : null,
      ymyl_verified: Number(r.ymyl_verified) === 1,
      health_sensitive: Number(r.health_sensitive) === 1,
      published_at: String(r.published_at || DEFAULT_STABLE_LASTMOD),
      updated_at: String(r.updated_at || r.published_at || DEFAULT_STABLE_LASTMOD),
      reviewed_by_note: r.reviewed_by_note ? String(r.reviewed_by_note) : null,
      reviewed_at: r.reviewed_at ? String(r.reviewed_at) : null,
      source_ku_codes: safeJsonParse<string[]>(r.source_ku_codes_json, []),
    }));

    const foods: FoodItem[] = foodRows.results.map((r) => ({
      id: String(r.id),
      slug: String(r.slug),
      name: String(r.name),
      name_unsigned: String(r.name_unsigned || ''),
      classification: String(r.classification) as FoodItem['classification'],
      yin_yang_score: String(r.yin_yang_score) as FoodItem['yin_yang_score'],
      food_group: String(r.food_group || ''),
      summary: String(r.summary || ''),
      cooking_tip: String(r.cooking_tip || ''),
      caution_note: r.caution_note ? String(r.caution_note) : null,
      image_url: r.image_url ? String(r.image_url) : null,
      cta_slug: r.cta_slug ? String(r.cta_slug) : null,
      updated_at: String(r.updated_at || DEFAULT_STABLE_LASTMOD),
    }));

    const herbs: AustralianHerb[] = herbRows.results.map((r) => {
      const risk = String(r.risk_level) as AustralianHerb['risk_level'];
      return {
        id: String(r.id),
        slug: String(r.slug),
        name: String(r.name),
        name_unsigned: String(r.name_unsigned || ''),
        english_name: String(r.english_name || ''),
        organ_system: String(r.organ_system || ''),
        risk_level: risk,
        reference_price_vnd: risk === 'high_toxicity_risk' ? 0 : Number(r.reference_price_vnd || 0),
        specification: r.specification ? String(r.specification) : undefined,
        summary: String(r.summary || ''),
        usage_guide: String(r.usage_guide || ''),
        safety_warning: String(r.safety_warning || ''),
        image_url: r.image_url ? String(r.image_url) : null,
        cta_slug: resolveSafeHerbCtaSlug({ risk_level: risk, cta_slug: r.cta_slug ? String(r.cta_slug) : null }),
        updated_at: String(r.updated_at || DEFAULT_STABLE_LASTMOD),
      };
    });

    const protocols: HealingProtocol[] = protoRows.results.map((p) => ({
      id: String(p.id),
      slug: String(p.slug),
      title: String(p.title),
      title_unsigned: String(p.title_unsigned || ''),
      category: String(p.category || ''),
      duration_days: Number(p.duration_days || 7),
      summary: String(p.summary || ''),
      geo_direct_answer: String(p.geo_direct_answer || ''),
      image_url: p.image_url ? String(p.image_url) : null,
      updated_at: String(p.updated_at || DEFAULT_STABLE_LASTMOD),
      steps: stepRows.results
        .filter((s) => String(s.protocol_id) === String(p.id))
        .map((s) => ({
          id: String(s.id),
          protocol_id: String(s.protocol_id),
          step_number: Number(s.step_number),
          title: String(s.title),
          action_detail: String(s.action_detail || ''),
          time_window: s.time_window ? String(s.time_window) : null,
          habit_key: String(s.habit_key || ''),
        })),
    }));

    const conditions: HealthCondition[] = condRows.results.map((c) => ({
      id: String(c.id),
      slug: String(c.slug),
      name: String(c.name),
      name_unsigned: String(c.name_unsigned || ''),
      organ_system: String(c.organ_system || ''),
      summary: String(c.summary || ''),
      geo_direct_answer: String(c.geo_direct_answer || ''),
      lifestyle_focus: String(c.lifestyle_focus || ''),
      medical_disclaimer: String(c.medical_disclaimer || ''),
      cta_slug: c.cta_slug ? String(c.cta_slug) : null,
      protocol_slugs: safeJsonParse<string[]>(c.protocol_slugs_json, []),
      updated_at: String(c.updated_at || DEFAULT_STABLE_LASTMOD),
    }));

    return { articles, foods, herbs, protocols, conditions, seoMeta };
  });

  return data;
}

async function consumeAiDailyQuota(env: Env): Promise<{ allowed: boolean; used: number; limit: number }> {
  const limit = Math.max(1, Number(env.AI_DAILY_QUOTA_LIMIT || DEFAULT_AI_DAILY_QUOTA));
  const todayKey = `ai:quota:${new Date().toISOString().slice(0, 10)}`;
  const raw = await env.KV.get(todayKey);
  const current = raw ? Number(raw) : 0;
  if (current >= limit) {
    return { allowed: false, used: current, limit };
  }
  await env.KV.put(todayKey, String(current + 1), { expirationTtl: 86400 * 2 });
  return { allowed: true, used: current + 1, limit };
}

async function executeAiJobInD1(
  env: Env,
  ctx: ExecutionContext,
  jobId: string
): Promise<{ job: AiEditorialJob; article: Article }> {
  const apiKey = env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('Chưa cấu hình secret GEMINI_API_KEY trên Cloudflare Worker.');
  }

  const quota = await consumeAiDailyQuota(env);
  if (!quota.allowed) {
    throw new Error(`Đã đạt giới hạn tạo bài AI trong ngày (${quota.used}/${quota.limit} lượt).`);
  }

  const jobRow = await env.DB.prepare('SELECT * FROM ai_editorial_jobs WHERE id = ? LIMIT 1')
    .bind(jobId)
    .first<Record<string, unknown>>();
  if (!jobRow) {
    throw new Error('Không tìm thấy công việc AI trong D1.');
  }

  const pillarRow = await env.DB.prepare('SELECT * FROM ai_content_pillars WHERE id = ? LIMIT 1')
    .bind(String(jobRow.pillar_id))
    .first<Record<string, unknown>>();
  if (!pillarRow) {
    throw new Error('Không tìm thấy trụ cột nội dung AI tương ứng.');
  }

  await env.DB.prepare(
    "UPDATE ai_editorial_jobs SET status = 'running', updated_at = datetime('now') WHERE id = ?"
  )
    .bind(jobId)
    .run();

  const [kuRows, foodRows, herbRows, protoRows, stepRows, tplRows, ctaRows, slugRows] = await Promise.all([
    env.DB.prepare('SELECT * FROM knowledge_units LIMIT 30').all<Record<string, unknown>>(),
    env.DB.prepare('SELECT * FROM food_items LIMIT 20').all<Record<string, unknown>>(),
    env.DB.prepare('SELECT * FROM australian_herbs LIMIT 15').all<Record<string, unknown>>(),
    env.DB.prepare('SELECT * FROM healing_protocols LIMIT 5').all<Record<string, unknown>>(),
    env.DB.prepare('SELECT * FROM protocol_steps ORDER BY step_number ASC').all<Record<string, unknown>>(),
    env.DB.prepare('SELECT * FROM ai_prompt_templates').all<Record<string, unknown>>(),
    env.DB.prepare('SELECT * FROM funnel_cta_mappings WHERE is_enabled = 1').all<Record<string, unknown>>(),
    env.DB.prepare('SELECT slug FROM articles').all<{ slug: string }>(),
  ]);

  const job: AiEditorialJob = {
    id: String(jobRow.id),
    pillar_id: String(jobRow.pillar_id),
    topic_title: String(jobRow.topic_title),
    target_slug: String(jobRow.target_slug || slugifyVietnamese(String(jobRow.topic_title))),
    status: 'running',
    ymyl_check_passed: false,
    ymyl_report: { flaggedTerms: [], notes: '' },
    generated_article_id: null,
    error_message: null,
    created_at: String(jobRow.created_at || new Date().toISOString()),
    updated_at: new Date().toISOString(),
    step_logs: [],
  };

  const pillar: AiContentPillar = {
    id: String(pillarRow.id),
    slug: String(pillarRow.slug),
    name: String(pillarRow.name),
    objective: String(pillarRow.objective || ''),
    target_cta_slug: String(pillarRow.target_cta_slug || 'mua-thuc-pham-cau-5'),
    forbidden_claims: safeJsonParse<string[]>(pillarRow.forbidden_claims_json, []),
    is_active: Number(pillarRow.is_active) === 1,
  };

  const knowledgeUnits: KnowledgeUnit[] = kuRows.results.map((r) => ({
    id: String(r.id),
    code: String(r.code),
    topic: String(r.topic),
    pillar_slug: String(r.pillar_slug),
    statement: String(r.statement),
    practical_habit: String(r.practical_habit || ''),
    safety_boundary: String(r.safety_boundary || ''),
  }));

  const foods: FoodItem[] = foodRows.results.map((r) => ({
    id: String(r.id),
    slug: String(r.slug),
    name: String(r.name),
    name_unsigned: String(r.name_unsigned || ''),
    classification: String(r.classification) as FoodItem['classification'],
    yin_yang_score: String(r.yin_yang_score) as FoodItem['yin_yang_score'],
    food_group: String(r.food_group || ''),
    summary: String(r.summary || ''),
    cooking_tip: String(r.cooking_tip || ''),
    caution_note: r.caution_note ? String(r.caution_note) : null,
    cta_slug: r.cta_slug ? String(r.cta_slug) : null,
  }));

  const herbs: AustralianHerb[] = herbRows.results.map((r) => ({
    id: String(r.id),
    slug: String(r.slug),
    name: String(r.name),
    name_unsigned: String(r.name_unsigned || ''),
    english_name: String(r.english_name || ''),
    organ_system: String(r.organ_system || ''),
    risk_level: String(r.risk_level) as AustralianHerb['risk_level'],
    reference_price_vnd: Number(r.reference_price_vnd || 0),
    summary: String(r.summary || ''),
    usage_guide: String(r.usage_guide || ''),
    safety_warning: String(r.safety_warning || ''),
    cta_slug: r.cta_slug ? String(r.cta_slug) : null,
  }));

  const protocols: HealingProtocol[] = protoRows.results.map((p) => ({
    id: String(p.id),
    slug: String(p.slug),
    title: String(p.title),
    title_unsigned: String(p.title_unsigned || ''),
    category: String(p.category || ''),
    duration_days: Number(p.duration_days || 7),
    summary: String(p.summary || ''),
    geo_direct_answer: String(p.geo_direct_answer || ''),
    steps: stepRows.results
      .filter((s) => String(s.protocol_id) === String(p.id))
      .map((s) => ({
        id: String(s.id),
        protocol_id: String(s.protocol_id),
        step_number: Number(s.step_number),
        title: String(s.title),
        action_detail: String(s.action_detail || ''),
        time_window: s.time_window ? String(s.time_window) : null,
        habit_key: String(s.habit_key || ''),
      })),
  }));

  const templates: AiPromptTemplate[] = tplRows.results.map((t) => ({
    id: String(t.id),
    step_name: String(t.step_name),
    system_prompt: String(t.system_prompt || ''),
    user_prompt_template: String(t.user_prompt_template || ''),
  }));

  const funnelCtas: FunnelCtaMapping[] = ctaRows.results.map((c) => ({
    id: String(c.id),
    cta_slug: String(c.cta_slug),
    destination_id: String(c.destination_id),
    path_suffix: String(c.path_suffix || ''),
    utm_campaign: String(c.utm_campaign || ''),
    utm_content: String(c.utm_content || ''),
    headline: String(c.headline || ''),
    subcopy: String(c.subcopy || ''),
    button_label: String(c.button_label || ''),
    entity_type: String(c.entity_type || ''),
    is_enabled: Number(c.is_enabled) === 1,
  }));

  const result = await runGroundedAiEditorialPipeline({
    job,
    pillar,
    knowledgeUnits,
    foods,
    herbs,
    protocols,
    templates,
    funnelCtas,
    existingSlugs: slugRows.results.map((s) => s.slug),
    generateDraft: (p) => callGeminiRestForDraft(apiKey, p),
  });

  // Always save AI-generated drafts strictly in 'review' status (never auto-published)
  try {
    await env.DB.prepare(
      `INSERT INTO articles (id, slug, title, title_unsigned, category_id, author_id, status, excerpt, geo_direct_answer, content_markdown, micro_habit_swap_json, reading_time_min, cover_image_url, cta_slug, ymyl_verified, published_at, reviewed_by_note, source_ku_codes_json)
       VALUES (?, ?, ?, ?, ?, 'author-bbt', 'review', ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), ?, ?)`
    )
      .bind(
        result.article.id,
        result.article.slug,
        result.article.title,
        result.article.title_unsigned,
        result.article.category_id,
        result.article.excerpt,
        result.article.geo_direct_answer,
        result.article.content_markdown,
        JSON.stringify(result.article.micro_habit_swap),
        result.article.reading_time_min,
        result.article.cover_image_url || '',
        result.article.cta_slug,
        result.article.ymyl_verified ? 1 : 0,
        result.article.reviewed_by_note || 'Bản nháp AI đang chờ Ban Biên Tập chualanh.net duyệt',
        JSON.stringify(result.usedKnowledgeUnitCodes)
      )
      .run();
  } catch {
    // Graceful compatibility if migration 0002 hasn't been applied on an older D1 instance
    await env.DB.prepare(
      `INSERT INTO articles (id, slug, title, title_unsigned, category_id, author_id, status, excerpt, geo_direct_answer, content_markdown, micro_habit_swap_json, reading_time_min, cover_image_url, cta_slug, ymyl_verified, published_at)
       VALUES (?, ?, ?, ?, ?, 'author-bbt', 'review', ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
    )
      .bind(
        result.article.id,
        result.article.slug,
        result.article.title,
        result.article.title_unsigned,
        result.article.category_id,
        result.article.excerpt,
        result.article.geo_direct_answer,
        result.article.content_markdown,
        JSON.stringify(result.article.micro_habit_swap),
        result.article.reading_time_min,
        result.article.cover_image_url || '',
        result.article.cta_slug,
        result.article.ymyl_verified ? 1 : 0
      )
      .run();
  }

  await env.DB.prepare(
    `INSERT INTO seo_geo_metadata (id, entity_type, entity_slug, route_path, meta_title, meta_description, geo_direct_answer, schema_type, faq_json, llms_txt_priority, is_indexable, updated_at)
     VALUES (?, 'article', ?, ?, ?, ?, ?, 'Article', ?, 82, 0, datetime('now'))`
  )
    .bind(
      `seo-${result.article.id}`,
      result.article.slug,
      `/bai-viet/${result.article.slug}`,
      result.metaTitle,
      result.metaDescription,
      result.article.geo_direct_answer,
      JSON.stringify(result.faq)
    )
    .run();

  for (const log of result.job.step_logs) {
    await env.DB.prepare(
      'INSERT INTO ai_job_step_logs (id, job_id, step_order, step_name, status, output_summary) VALUES (?, ?, ?, ?, ?, ?)'
    )
      .bind(
        log.id,
        job.id,
        log.step_order,
        log.step_name,
        log.status,
        `[${log.estimated_tokens ?? 0} tok] ${log.output_summary}`
      )
      .run();
  }

  await env.DB.prepare(
    `UPDATE ai_editorial_jobs SET target_slug = ?, status = 'pending_human_review', ymyl_check_passed = ?, ymyl_report_json = ?, generated_article_id = ?, error_message = NULL, updated_at = datetime('now') WHERE id = ?`
  )
    .bind(
      result.article.slug,
      result.job.ymyl_check_passed ? 1 : 0,
      JSON.stringify(result.job.ymyl_report),
      result.article.id,
      job.id
    )
    .run();

  writeAuditLog(
    env,
    ctx,
    'AI_JOB_RUN',
    'ai_job',
    job.id,
    `Hoàn tất pipeline 6 bước cho "${job.topic_title}" (YMYL=${result.job.ymyl_check_passed ? 'PASS' : 'WARN'})`
  );

  return { job: result.job, article: result.article };
}

async function handleRequest(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const url = new URL(request.url);
  const { pathname } = url;
  const cors = buildCorsHeaders(request);

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: cors });
  }

  // 0. Legacy Route 301 Permanent Redirects
  const cleanPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  if (LEGACY_ROUTE_REDIRECTS[cleanPath]) {
    return Response.redirect(`${url.origin}${LEGACY_ROUTE_REDIRECTS[cleanPath]}`, 301);
  }

  // 1. SEO & GEO Edge Routes (D1-backed & KV Cached 12h)
  if (pathname === '/robots.txt') {
    const { data } = await getOrSetCache(env.KV, 'seo:robots', 43200, async () =>
      generateRobotsTxt(url.origin)
    );
    return textResponse(data, 'text/plain; charset=utf-8');
  }

  if (pathname === '/ads.txt') {
    return new Response(generateAdsTxt(), {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'public, max-age=86400',
      },
    });
  }

  if (pathname === '/sitemap.xml') {
    const { data } = await getOrSetCache(env.KV, 'seo:sitemap', 43200, async () => {
      const snapshot = await loadSeoCatalogSnapshotFromD1(env);
      return generateSitemapXml(url.origin, snapshot.seoMeta, snapshot);
    });
    return textResponse(data, 'application/xml; charset=utf-8');
  }

  if (pathname === '/llms.txt' || pathname === '/llms-full.txt') {
    const full = pathname === '/llms-full.txt';
    const cacheKey = full ? 'seo:llms-full' : 'seo:llms';
    const { data } = await getOrSetCache(env.KV, cacheKey, 43200, async () => {
      const snapshot = await loadSeoCatalogSnapshotFromD1(env);
      return full
        ? generateLlmsFullDigest(url.origin, snapshot)
        : generateLlmsTxt(url.origin, snapshot.seoMeta, false);
    });
    return textResponse(data, 'text/markdown; charset=utf-8');
  }

  if (pathname === '/embed.js' && request.method === 'GET') {
    return new Response(generateEmbedScriptJs(url.origin), {
      status: 200,
      headers: {
        ...cors,
        'Content-Type': 'application/javascript; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  }

  // 2. Deep Ocean Funnel Edge Redirector: GET /go/:ctaSlug
  if (pathname.startsWith('/go/') && request.method === 'GET') {
    const ctaSlug = decodeURIComponent(pathname.slice('/go/'.length)).trim();
    const mappingRow = await env.DB.prepare(
      'SELECT * FROM funnel_cta_mappings WHERE cta_slug = ? AND is_enabled = 1 LIMIT 1'
    )
      .bind(ctaSlug)
      .first<Record<string, unknown>>();

    if (!mappingRow) {
      return jsonResponse({ error: 'Không tìm thấy liên kết phễu phù hợp.' }, 404, cors);
    }

    const destRow = await env.DB.prepare(
      'SELECT * FROM funnel_destinations WHERE id = ? LIMIT 1'
    )
      .bind(mappingRow.destination_id)
      .first<Record<string, unknown>>();

    if (!destRow) {
      return jsonResponse({ error: 'Đích bán hàng chưa được cấu hình.' }, 404, cors);
    }

    const destination: FunnelDestination = {
      id: String(destRow.id),
      code: String(destRow.code),
      label: String(destRow.label),
      base_url: String(destRow.base_url),
      default_utm_source: String(destRow.default_utm_source || 'chualanh.net'),
      default_utm_medium: String(destRow.default_utm_medium || 'editorial_funnel'),
      description: String(destRow.description || ''),
      is_active: Number(destRow.is_active) === 1,
      updated_at: String(destRow.updated_at || ''),
    };

    const mapping: FunnelCtaMapping = {
      id: String(mappingRow.id),
      cta_slug: String(mappingRow.cta_slug),
      destination_id: String(mappingRow.destination_id),
      path_suffix: String(mappingRow.path_suffix || ''),
      utm_campaign: String(mappingRow.utm_campaign || ''),
      utm_content: String(mappingRow.utm_content || ''),
      headline: String(mappingRow.headline || ''),
      subcopy: String(mappingRow.subcopy || ''),
      button_label: String(mappingRow.button_label || ''),
      entity_type: String(mappingRow.entity_type || ''),
      is_enabled: Number(mappingRow.is_enabled) === 1,
    };

    const resolved = buildFunnelRedirectUrl(destination, mapping);
    if (!resolved.ok || !resolved.targetUrl) {
      return jsonResponse(
        {
          status: 'pending_configuration',
          cta_slug: ctaSlug,
          destination: destination.label,
          message: resolved.reason,
        },
        200,
        cors
      );
    }

    const ua = request.headers.get('User-Agent') || '';
    if (!isBotUserAgent(ua)) {
      const uaGroup = /mobile|android|iphone/i.test(ua) ? 'mobile' : 'desktop';
      const refPath = extractSafeRefererPath(request.headers.get('Referer'));

      ctx.waitUntil(
        env.DB.prepare(
          'INSERT INTO funnel_click_events (id, cta_slug, destination_id, referrer_path, user_agent_group) VALUES (?, ?, ?, ?, ?)'
        )
          .bind(crypto.randomUUID(), ctaSlug, destination.id, refPath, uaGroup)
          .run()
      );
    }

    return Response.redirect(resolved.targetUrl, 302);
  }

  // 3. R2 Media Public Serving: GET /api/files/:key
  if (pathname.startsWith('/api/files/') && request.method === 'GET') {
    const objectKey = decodeURIComponent(pathname.slice('/api/files/'.length));
    if (!isValidR2ObjectKey(objectKey)) {
      return jsonResponse({ error: 'Khóa tệp không hợp lệ.' }, 400, cors);
    }
    const object = await env.R2.get(objectKey);
    if (!object) {
      return jsonResponse({ error: 'Không tìm thấy tệp trên R2.' }, 404, cors);
    }
    const ifNoneMatch = request.headers.get('If-None-Match');
    if (ifNoneMatch && ifNoneMatch === object.httpEtag) {
      return new Response(null, {
        status: 304,
        headers: {
          'ETag': object.httpEtag,
          'Cache-Control': R2_IMMUTABLE_CACHE_CONTROL,
        },
      });
    }
    return new Response(object.body, {
      status: 200,
      headers: {
        'Content-Type': object.httpMetadata?.contentType || 'application/octet-stream',
        'ETag': object.httpEtag,
        'Cache-Control': R2_IMMUTABLE_CACHE_CONTROL,
      },
    });
  }

  // 4. Centralized Admin Bearer Token Gate & APIs
  if (pathname.startsWith('/api/')) {
    if (pathname === '/api/auth/status' && request.method === 'GET') {
      const envConfigured = Boolean(env.ADMIN_TOKEN?.trim());
      return jsonResponse(
        { mode: 'env_configured', envConfigured, hasClaimedAdmin: false },
        200,
        cors
      );
    }

    if (pathname === '/api/auth/setup' && request.method === 'POST') {
      return jsonResponse(
        {
          error:
            'Môi trường Cloudflare Worker luôn dùng secret ADMIN_TOKEN (wrangler secret put ADMIN_TOKEN), không cho phép tự khởi tạo qua trình duyệt.',
        },
        409,
        cors
      );
    }

    if (pathname === '/api/auth/verify' && request.method === 'POST') {
      const ip = getClientIp(request);
      const rateKey = `auth:fail:${ip}`;
      const existingFails = Number((await env.KV.get(rateKey)) || '0');
      if (existingFails >= AUTH_RATE_LIMIT_MAX_FAILS) {
        return jsonResponse(
          {
            authenticated: false,
            error: 'Quá nhiều lần nhập sai mã quản trị. Vui lòng thử lại sau 15 phút.',
          },
          429,
          { ...cors, 'Retry-After': String(AUTH_RATE_LIMIT_WINDOW_SEC) }
        );
      }

      const verified = verifyAdminToken(request, env.ADMIN_TOKEN);
      if (!verified) {
        await env.KV.put(rateKey, String(existingFails + 1), {
          expirationTtl: AUTH_RATE_LIMIT_WINDOW_SEC,
        });
        return jsonResponse({ authenticated: false, error: 'Mã ADMIN_TOKEN không hợp lệ.' }, 401, cors);
      }

      if (existingFails > 0) {
        ctx.waitUntil(env.KV.delete(rateKey));
      }
      return jsonResponse({ authenticated: true, role: 'editorial_admin' }, 200, cors);
    }

    if (isMutationMethod(request.method) || pathname.startsWith('/api/admin/')) {
      if (!verifyAdminToken(request, env.ADMIN_TOKEN)) {
        return jsonResponse(
          { error: 'Yêu cầu xác thực Authorization: Bearer <ADMIN_TOKEN> hợp lệ.' },
          401,
          cors
        );
      }
    }

    // GET /api/admin/media & DELETE /api/admin/media/:id
    if (pathname === '/api/admin/media' && request.method === 'GET') {
      const res = await env.DB.prepare(
        'SELECT * FROM r2_media_assets ORDER BY uploaded_at DESC LIMIT 100'
      ).all<Record<string, unknown>>();
      const coverMap = new Map<string, string[]>();
      try {
        const artCovers = await env.DB.prepare(
          'SELECT slug, cover_image_url FROM articles WHERE cover_image_url IS NOT NULL'
        ).all<{ slug: string; cover_image_url: string }>();
        for (const row of artCovers.results) {
          const list = coverMap.get(row.cover_image_url) || [];
          list.push(row.slug);
          coverMap.set(row.cover_image_url, list);
        }
      } catch {
        // Ignore if table unavailable
      }
      const items = res.results.map((row) => {
        const pubUrl = String(row.public_url || '');
        const usedBy = coverMap.get(pubUrl) || [];
        return {
          ...row,
          usage_count: usedBy.length,
          used_as_cover_by: usedBy,
        };
      });
      return jsonResponse({ items }, 200, cors);
    }

    if (pathname.startsWith('/api/admin/media/') && request.method === 'DELETE') {
      const id = decodeURIComponent(pathname.slice('/api/admin/media/'.length));
      const existing = await env.DB.prepare(
        'SELECT id, object_key FROM r2_media_assets WHERE id = ?'
      )
        .bind(id)
        .first<{ id: string; object_key: string }>();

      if (!existing) {
        return jsonResponse({ error: 'Không tìm thấy ảnh trong thư viện R2.' }, 404, cors);
      }

      await env.R2.delete(existing.object_key);
      await env.DB.prepare('DELETE FROM r2_media_assets WHERE id = ?').bind(id).run();
      writeAuditLog(
        env,
        ctx,
        'MEDIA_DELETE',
        'r2_media',
        id,
        `Xóa tệp ảnh khỏi chualanh-r2 và D1 (${existing.object_key})`
      );
      return jsonResponse({ deleted: true, id, object_key: existing.object_key }, 200, cors);
    }

    // POST /api/upload -> R2 bucket chualanh-r2 (with strict 12-byte magic signature check)
    if (pathname === '/api/upload' && request.method === 'POST') {
      const contentType = request.headers.get('Content-Type') || '';
      let fileBuffer: ArrayBuffer;
      let mimeType = '';
      let entityType = 'article';
      let altText = 'Ảnh tải lên R2';
      let caption = '';

      if (contentType.includes('multipart/form-data')) {
        const formData = await request.formData();
        const file = formData.get('file');
        entityType = String(formData.get('entity_type') || 'article');
        altText = String(formData.get('alt_text') || 'Ảnh tải lên R2');
        caption = String(formData.get('caption') || '');
        if (!(file instanceof File)) {
          return jsonResponse({ error: 'Thiếu tệp ảnh tải lên.' }, 400, cors);
        }
        mimeType = file.type;
        fileBuffer = await file.arrayBuffer();
      } else {
        const body = (await request.json()) as {
          fileName?: string;
          mimeType?: string;
          base64Data?: string;
          entityType?: string;
          altText?: string;
          caption?: string;
        };
        mimeType = body.mimeType || '';
        entityType = body.entityType || 'article';
        altText = body.altText?.trim() || body.fileName || 'Ảnh tải lên R2';
        caption = body.caption?.trim() || '';
        const cleanBase64 = (body.base64Data || '').replace(/^data:image\/[a-z+]+;base64,/i, '');
        let binary = '';
        try {
          binary = atob(cleanBase64);
        } catch {
          return jsonResponse({ error: 'Dữ liệu ảnh base64 không hợp lệ.' }, 400, cors);
        }
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
        fileBuffer = bytes.buffer;
      }

      const fileBytes = new Uint8Array(fileBuffer);
      const validation = validateR2Upload(mimeType, fileBuffer.byteLength, fileBytes);
      if (!validation.ok || !validation.extension) {
        return jsonResponse({ error: validation.error || 'Tệp ảnh không hợp lệ.' }, 400, cors);
      }

      // Layer-1 SHA-256 Zero-Duplicate Check (graceful pre- and post-migration 0004)
      const contentHash = await computeSha256Hex(fileBytes);
      try {
        const existingByHash = await env.DB.prepare(
          'SELECT * FROM r2_media_assets WHERE content_hash = ? LIMIT 1'
        )
          .bind(contentHash)
          .first<Record<string, unknown>>();
        if (existingByHash) {
          writeAuditLog(
            env,
            ctx,
            'MEDIA_DEDUP_HIT',
            'r2_media',
            String(existingByHash.id || ''),
            `Tái sử dụng ảnh trùng SHA-256 (${String(existingByHash.object_key || '')})`
          );
          return jsonResponse({ item: existingByHash, deduplicated: true }, 200, cors);
        }
      } catch {
        // content_hash column not migrated yet on this D1 instance; proceed normally
      }

      const key = buildR2ObjectKey(entityType, validation.extension);
      await env.R2.put(key, fileBuffer, {
        httpMetadata: {
          contentType: mimeType,
          cacheControl: R2_IMMUTABLE_CACHE_CONTROL,
        },
        customMetadata: caption ? { caption, altText } : { altText },
      });

      const publicUrl = buildR2PublicUrl(key);
      const assetId = crypto.randomUUID();
      const safeEntity = key.split('/')[1] || 'article';
      try {
        await env.DB.prepare(
          'INSERT INTO r2_media_assets (id, object_key, public_url, entity_type, mime_type, size_bytes, alt_text, content_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        )
          .bind(
            assetId,
            key,
            publicUrl,
            safeEntity,
            mimeType,
            fileBuffer.byteLength,
            altText,
            contentHash
          )
          .run();
      } catch {
        await env.DB.prepare(
          'INSERT INTO r2_media_assets (id, object_key, public_url, entity_type, mime_type, size_bytes, alt_text) VALUES (?, ?, ?, ?, ?, ?, ?)'
        )
          .bind(assetId, key, publicUrl, safeEntity, mimeType, fileBuffer.byteLength, altText)
          .run();
      }

      writeAuditLog(env, ctx, 'MEDIA_UPLOAD', 'r2_media', assetId, `Tải lên ảnh R2 (${key})`);
      return jsonResponse(
        {
          item: {
            id: assetId,
            object_key: key,
            public_url: publicUrl,
            entity_type: safeEntity,
            mime_type: mimeType,
            size_bytes: fileBuffer.byteLength,
            alt_text: altText,
            caption: caption || undefined,
            content_hash: contentHash,
            usage_count: 0,
            used_as_cover_by: [],
            uploaded_at: new Date().toISOString(),
          },
          deduplicated: false,
        },
        201,
        cors
      );
    }

    // ==================== PUBLIC CATALOG READS ====================
    if (pathname === '/api/foods' && request.method === 'GET') {
      const classification = url.searchParams.get('classification') || 'all';
      const cacheKey = `foods:list:${classification}`;
      const result = await getOrSetCache(env.KV, cacheKey, 900, async () => {
        const stmt =
          classification === 'all'
            ? env.DB.prepare('SELECT * FROM food_items ORDER BY classification, name')
            : env.DB.prepare('SELECT * FROM food_items WHERE classification = ? ORDER BY name').bind(
                classification
              );
        const { results } = await stmt.all();
        return results;
      });
      return jsonWithEtag(request, { source: result.source, items: result.data }, cors);
    }

    if (pathname === '/api/herbs' && request.method === 'GET') {
      const result = await getOrSetCache(env.KV, 'herbs:list', 900, async () => {
        const { results } = await env.DB.prepare(
          'SELECT * FROM australian_herbs ORDER BY risk_level, name'
        ).all<AustralianHerb>();
        return results.map((herb) => ({
          ...herb,
          cta_slug: resolveSafeHerbCtaSlug(herb),
        }));
      });
      return jsonWithEtag(request, { source: result.source, items: result.data }, cors);
    }

    if (pathname === '/api/protocols' && request.method === 'GET') {
      const result = await getOrSetCache(env.KV, 'protocols:list', 1200, async () => {
        const protocols = await env.DB.prepare('SELECT * FROM healing_protocols').all<Record<string, unknown>>();
        const steps = await env.DB.prepare(
          'SELECT * FROM protocol_steps ORDER BY protocol_id, step_number ASC'
        ).all<Record<string, unknown>>();
        return protocols.results.map((p) => ({
          ...p,
          steps: steps.results.filter((s) => s.protocol_id === p.id),
        }));
      });
      return jsonWithEtag(request, { source: result.source, items: result.data }, cors);
    }

    if (pathname === '/api/conditions' && request.method === 'GET') {
      const { results } = await env.DB.prepare('SELECT * FROM health_conditions').all<Record<string, unknown>>();
      return jsonWithEtag(
        request,
        {
          source: 'D1_DATABASE',
          items: results.map((c) => ({
            ...c,
            protocol_slugs: safeJsonParse<string[]>(c.protocol_slugs_json, []),
          })),
        },
        cors
      );
    }

    if (pathname === '/api/glossary' && request.method === 'GET') {
      const result = await getOrSetCache(env.KV, 'glossary:list', 1800, async () => {
        try {
          const { results } = await env.DB.prepare(
            'SELECT * FROM glossary_terms ORDER BY length(term) DESC'
          ).all<GlossaryTerm>();
          return results.length > 0 ? results : createInitialSeedState().glossaryTerms;
        } catch {
          return createInitialSeedState().glossaryTerms;
        }
      });
      return jsonWithEtag(request, { source: result.source, items: result.data }, cors, 300);
    }

    if (pathname === '/api/diagrams' && request.method === 'GET') {
      const result = await getOrSetCache(env.KV, 'diagrams:list', 1800, async () => {
        try {
          const { results } = await env.DB.prepare(
            'SELECT * FROM diagrams ORDER BY updated_at DESC'
          ).all<DiagramItem>();
          return results.length > 0 ? results : createInitialSeedState().diagrams;
        } catch {
          return createInitialSeedState().diagrams;
        }
      });
      return jsonWithEtag(request, { source: result.source, items: result.data }, cors, 300);
    }

    if (pathname === '/api/articles' && request.method === 'GET') {
      const result = await getOrSetCache(env.KV, 'articles:published:v2', 600, async () => {
        const { results } = await env.DB.prepare(
          `SELECT a.id, a.slug, a.title, a.title_unsigned, a.category_id, a.author_id,
                  a.status, a.excerpt, a.geo_direct_answer, a.reading_time_min,
                  a.cover_image_url, a.cta_slug, a.ymyl_verified, a.health_sensitive,
                  a.published_at, a.reviewed_by_note, a.reviewed_at, a.source_ku_codes_json,
                  a.updated_at, c.name as category_name, au.display_name as author_name
           FROM articles a
           LEFT JOIN article_categories c ON c.id = a.category_id
           LEFT JOIN authors au ON au.id = a.author_id
           WHERE a.status = 'published'
           ORDER BY a.published_at DESC`
        ).all<Record<string, unknown>>();
        return results.map((r) => ({
          ...r,
          content_markdown: '',
          category_name: String(r.category_name || 'Thực dưỡng hiện đại'),
          author_name: String(r.author_name || 'Ban Biên Tập chualanh.net'),
          micro_habit_swap: { before: '', after: '', impact: '', timeNeeded: '' },
          source_ku_codes: safeJsonParse<string[]>(r.source_ku_codes_json, []),
          cta_slug: isArticleCtaLocked({ slug: String(r.slug) }) ? null : r.cta_slug ? String(r.cta_slug) : null,
          ymyl_verified: Number(r.ymyl_verified) === 1,
          health_sensitive: Number(r.health_sensitive) === 1,
        }));
      });
      return jsonWithEtag(request, { source: result.source, items: result.data }, cors);
    }

    if (pathname.startsWith('/api/articles/') && request.method === 'GET') {
      const slug = decodeURIComponent(pathname.slice('/api/articles/'.length));
      const row = await env.DB.prepare(
        `SELECT a.*, c.name as category_name, au.display_name as author_name
         FROM articles a
         LEFT JOIN article_categories c ON c.id = a.category_id
         LEFT JOIN authors au ON au.id = a.author_id
         WHERE a.slug = ? AND a.status = 'published'
         LIMIT 1`
      )
        .bind(slug)
        .first<Record<string, unknown>>();
      if (!row) {
        return jsonResponse({ error: 'Không tìm thấy bài viết.' }, 404, cors);
      }
      const seoRow = await env.DB.prepare('SELECT * FROM seo_geo_metadata WHERE entity_slug = ? LIMIT 1')
        .bind(slug)
        .first<Record<string, unknown>>();
      const bodyStr = String(row.content_markdown || '');
      const locked = isArticleCtaLocked({ slug, content_markdown: bodyStr });
      const item = {
        ...row,
        category_name: String(row.category_name || 'Thực dưỡng hiện đại'),
        author_name: String(row.author_name || 'Ban Biên Tập chualanh.net'),
        micro_habit_swap: safeJsonParse(row.micro_habit_swap_json, {}),
        source_ku_codes: safeJsonParse<string[]>(row.source_ku_codes_json, []),
        cta_slug: locked ? null : row.cta_slug ? String(row.cta_slug) : null,
        ymyl_verified: Number(row.ymyl_verified) === 1,
        health_sensitive: Number(row.health_sensitive) === 1,
      };
      const seo = seoRow
        ? {
            ...seoRow,
            faq: safeJsonParse(seoRow.faq_json, []),
            is_indexable: Number(seoRow.is_indexable) === 1,
          }
        : null;
      return jsonWithEtag(request, { item, seo }, cors, 300);
    }

    if (pathname === '/api/funnel/ctas' && request.method === 'GET') {
      const { results } = await env.DB.prepare(
        'SELECT * FROM funnel_cta_mappings WHERE is_enabled = 1'
      ).all();
      return jsonResponse({ items: results }, 200, cors);
    }

    if (pathname === '/api/search' && request.method === 'GET') {
      const q = removeVietnameseAccents(url.searchParams.get('q') || '');
      if (!q) {
        return jsonResponse({ query: '', items: [] }, 200, cors);
      }
      const ftsQuery = q
        .split(' ')
        .filter(Boolean)
        .map((t) => `${t}*`)
        .join(' ');
      const { results } = await env.DB.prepare(
        'SELECT entity_id, entity_type, slug, title, excerpt FROM search_index_fts WHERE search_index_fts MATCH ? LIMIT 20'
      )
        .bind(ftsQuery)
        .all<Record<string, unknown>>();
      const routePrefix: Record<string, string> = {
        article: '/bai-viet/',
        food: '/thuc-pham/',
        herb: '/duoc-thao-uc/',
        protocol: '/phac-do/',
        condition: '/benh-ly/',
      };
      const items = results.map((r) => ({
        entity_id: String(r.entity_id),
        entity_type: String(r.entity_type),
        slug: String(r.slug),
        route: `${routePrefix[String(r.entity_type)] || '/'}${String(r.slug)}`,
        title: String(r.title),
        excerpt: String(r.excerpt || ''),
        meta: String(r.entity_type),
      }));
      return jsonResponse({ query: q, normalized: q, items }, 200, cors);
    }

    // ==================== PHASE 5: ADMIN CMS CRUD APIs ====================
    if (pathname === '/api/admin/dashboard' && request.method === 'GET') {
      const [artCounts, foodCount, herbRows, protoCount, kuCount, mediaCount, clicks7d, audits] =
        await Promise.all([
          env.DB.prepare('SELECT status, COUNT(*) as cnt FROM articles GROUP BY status').all<
            Record<string, unknown>
          >(),
          env.DB.prepare('SELECT COUNT(*) as cnt FROM food_items').first<{ cnt: number }>(),
          env.DB.prepare('SELECT risk_level FROM australian_herbs').all<Record<string, unknown>>(),
          env.DB.prepare('SELECT COUNT(*) as cnt FROM healing_protocols').first<{ cnt: number }>(),
          env.DB.prepare('SELECT COUNT(*) as cnt FROM knowledge_units').first<{ cnt: number }>(),
          env.DB.prepare('SELECT COUNT(*) as cnt FROM r2_media_assets').first<{ cnt: number }>(),
          env.DB.prepare(
            "SELECT cta_slug, user_agent_group, substr(clicked_at, 1, 10) as day FROM funnel_click_events WHERE clicked_at >= datetime('now', '-7 days')"
          ).all<Record<string, unknown>>(),
          env.DB.prepare('SELECT * FROM cms_audit_logs ORDER BY created_at DESC LIMIT 20').all(),
        ]);

      const byStatus = Object.fromEntries(
        artCounts.results.map((r) => [String(r.status), Number(r.cnt || 0)])
      );
      const clicksByCta: Record<string, number> = {};
      const clicksByDay: Record<string, number> = {};
      const clicksByDevice: Record<string, number> = { mobile: 0, desktop: 0 };

      for (const row of clicks7d.results) {
        const slug = String(row.cta_slug);
        const day = String(row.day);
        const dev = String(row.user_agent_group || 'desktop');
        clicksByCta[slug] = (clicksByCta[slug] || 0) + 1;
        clicksByDay[day] = (clicksByDay[day] || 0) + 1;
        clicksByDevice[dev] = (clicksByDevice[dev] || 0) + 1;
      }

      return jsonResponse(
        {
          counts: {
            articlesDraft: byStatus.draft || 0,
            articlesReview: byStatus.review || 0,
            articlesPublished: byStatus.published || 0,
            foods: Number(foodCount?.cnt || 0),
            herbs: herbRows.results.length,
            highRiskHerbsBlocked: herbRows.results.filter(
              (h) => String(h.risk_level) === 'high_toxicity_risk'
            ).length,
            protocols: Number(protoCount?.cnt || 0),
            knowledgeUnits: Number(kuCount?.cnt || 0),
            totalFunnelClicks: clicks7d.results.length,
            mediaAssets: Number(mediaCount?.cnt || 0),
            kvEntries: ALL_CACHE_KEYS.length,
          },
          topCtas: Object.entries(clicksByCta)
            .map(([cta_slug, clicks]) => ({ cta_slug, clicks }))
            .sort((a, b) => b.clicks - a.clicks),
          dailyClicks: Object.entries(clicksByDay)
            .map(([date, clicks]) => ({ date, clicks }))
            .sort((a, b) => a.date.localeCompare(b.date)),
          clicksByDevice,
          auditLogs: audits.results,
        },
        200,
        cors
      );
    }

    // Admin Search FTS5 Rebuild
    if (pathname === '/api/admin/search/rebuild' && request.method === 'POST') {
      const indexed = await rebuildAllSearchFts(env);
      writeAuditLog(env, ctx, 'SEARCH_REBUILD', 'search_fts', 'all', `Dựng lại chỉ mục FTS5 (${indexed} mục)`);
      return jsonResponse({ indexed }, 200, cors);
    }

    // Admin Content Factory (Automated Gemini + Workers AI + YMYL 10-block pipeline)
    const contentFactoryRes = await handleAdminContentFactoryRoute(request, pathname, env, cors);
    if (contentFactoryRes) {
      return contentFactoryRes;
    }

    // Admin Articles CRUD (/api/admin/articles)
    if (pathname === '/api/admin/articles' && request.method === 'GET') {
      const { results } = await env.DB.prepare(
        `SELECT a.*, c.name as category_name, au.display_name as author_name
         FROM articles a
         LEFT JOIN article_categories c ON c.id = a.category_id
         LEFT JOIN authors au ON au.id = a.author_id
         ORDER BY a.published_at DESC`
      ).all<Record<string, unknown>>();
      return jsonResponse(
        {
          items: results.map((r) => ({
            ...r,
            micro_habit_swap: safeJsonParse(r.micro_habit_swap_json, {}),
            source_ku_codes: safeJsonParse<string[]>(r.source_ku_codes_json, []),
            ymyl_verified: Number(r.ymyl_verified) === 1,
          })),
        },
        200,
        cors
      );
    }

    if ((pathname === '/api/admin/articles' || pathname === '/api/articles') && request.method === 'POST') {
      const body = (await request.json()) as Partial<Article>;
      if (!body.title?.trim() || !body.content_markdown?.trim()) {
        return jsonResponse({ error: 'Vui lòng nhập đầy đủ tiêu đề và nội dung bài viết.' }, 400, cors);
      }
      const ymyl = auditYmylContent(
        stripSafeDisclaimers(
          `${body.title} ${body.excerpt || ''} ${body.geo_direct_answer || ''} ${body.content_markdown}`
        )
      );
      if (!ymyl.passed) {
        return jsonResponse({ error: ymyl.notes, flaggedTerms: ymyl.flaggedTerms }, 422, cors);
      }

      const id = `art-${crypto.randomUUID()}`;
      const slug = body.slug?.trim() || slugifyVietnamese(body.title);
      const status = body.status || 'draft';
      await env.DB.prepare(
        `INSERT INTO articles (id, slug, title, title_unsigned, category_id, author_id, status, excerpt, geo_direct_answer, content_markdown, micro_habit_swap_json, reading_time_min, cover_image_url, cta_slug, ymyl_verified, published_at)
         VALUES (?, ?, ?, ?, ?, 'author-bbt', ?, ?, ?, ?, ?, ?, ?, ?, 1, datetime('now'))`
      )
        .bind(
          id,
          slug,
          body.title.trim(),
          removeVietnameseAccents(body.title),
          body.category_id || 'cat-thuc-duong',
          status,
          body.excerpt?.trim() || body.title.trim(),
          body.geo_direct_answer?.trim() || '',
          body.content_markdown.trim(),
          JSON.stringify(body.micro_habit_swap || {}),
          Math.max(3, Math.round(body.content_markdown.split(/\s+/).length / 180)),
          body.cover_image_url || '',
          body.cta_slug ?? 'mua-thuc-pham-cau-5'
        )
        .run();

      syncSearchFts(env, ctx, {
        entityId: id,
        entityType: 'article',
        slug,
        title: body.title.trim(),
        excerpt: body.excerpt?.trim() || '',
        bodyText: body.content_markdown.trim(),
      });
      invalidateCacheKeys(env.KV, ctx, ['articles:published:v2', 'articles:published', 'seo:registry:v2', 'seo:registry', 'seo:sitemap', 'seo:llms', 'seo:llms-full']);
      writeAuditLog(env, ctx, 'ARTICLE_CREATE', 'article', id, `Tạo bài viết "${body.title.trim()}" (${status})`);
      return jsonResponse({ item: { id, slug, status } }, 201, cors);
    }

    if (
      (pathname.startsWith('/api/admin/articles/') || pathname.startsWith('/api/articles/')) &&
      request.method === 'PUT'
    ) {
      const id = decodeURIComponent(pathname.split('/').pop() || '');
      const body = (await request.json()) as Partial<Article>;
      const existing = await env.DB.prepare('SELECT * FROM articles WHERE id = ? LIMIT 1')
        .bind(id)
        .first<Record<string, unknown>>();
      if (!existing) return jsonResponse({ error: 'Không tìm thấy bài viết.' }, 404, cors);

      const title = body.title?.trim() || String(existing.title);
      const excerpt = body.excerpt?.trim() ?? String(existing.excerpt || '');
      const geo = body.geo_direct_answer?.trim() ?? String(existing.geo_direct_answer || '');
      const md = body.content_markdown?.trim() ?? String(existing.content_markdown || '');
      const status = body.status || String(existing.status);
      const swapJson = body.micro_habit_swap
        ? JSON.stringify(body.micro_habit_swap)
        : String(existing.micro_habit_swap_json || '{}');

      const ymyl = auditYmylContent(stripSafeDisclaimers(`${title} ${excerpt} ${geo} ${md}`));
      if (!ymyl.passed) {
        return jsonResponse({ error: ymyl.notes, flaggedTerms: ymyl.flaggedTerms }, 422, cors);
      }

      await env.DB.prepare(
        'UPDATE articles SET title = ?, title_unsigned = ?, excerpt = ?, geo_direct_answer = ?, content_markdown = ?, micro_habit_swap_json = ?, status = ?, cover_image_url = ?, ymyl_verified = 1 WHERE id = ?'
      )
        .bind(
          title,
          removeVietnameseAccents(title),
          excerpt,
          geo,
          md,
          swapJson,
          status,
          body.cover_image_url ?? String(existing.cover_image_url || ''),
          id
        )
        .run();

      syncSearchFts(env, ctx, {
        entityId: id,
        entityType: 'article',
        slug: String(existing.slug),
        title,
        excerpt,
        bodyText: md,
      });
      invalidateCacheKeys(env.KV, ctx, ['articles:published:v2', 'articles:published', 'seo:registry:v2', 'seo:registry', 'seo:sitemap', 'seo:llms', 'seo:llms-full']);
      writeAuditLog(env, ctx, 'ARTICLE_UPDATE', 'article', id, `Cập nhật bài viết "${title}" -> ${status}`);
      return jsonResponse({ updated: true, id }, 200, cors);
    }

    if (
      (pathname.startsWith('/api/admin/articles/') || pathname.startsWith('/api/articles/')) &&
      request.method === 'DELETE'
    ) {
      const id = decodeURIComponent(pathname.split('/').pop() || '');
      await env.DB.prepare('DELETE FROM articles WHERE id = ?').bind(id).run();
      deleteSearchFts(env, ctx, id);
      invalidateCacheKeys(env.KV, ctx, ['articles:published:v2', 'articles:published', 'seo:registry:v2', 'seo:registry', 'seo:sitemap', 'seo:llms', 'seo:llms-full']);
      writeAuditLog(env, ctx, 'ARTICLE_DELETE', 'article', id, `Xóa bài viết ${id}`);
      return jsonResponse({ deleted: true, id }, 200, cors);
    }

    // Admin Foods CRUD (/api/admin/foods)
    if (pathname === '/api/admin/foods' && request.method === 'GET') {
      const { results } = await env.DB.prepare('SELECT * FROM food_items ORDER BY classification, name').all();
      return jsonResponse({ items: results }, 200, cors);
    }
    if (pathname === '/api/admin/foods' && request.method === 'POST') {
      const body = (await request.json()) as Partial<FoodItem>;
      if (!body.name?.trim() || !body.summary?.trim()) {
        return jsonResponse({ error: 'Vui lòng nhập tên và mô tả thực phẩm.' }, 400, cors);
      }
      const id = `food-${crypto.randomUUID()}`;
      const slug = body.slug?.trim() || slugifyVietnamese(body.name);
      await env.DB.prepare(
        'INSERT INTO food_items (id, slug, name, name_unsigned, classification, yin_yang_score, food_group, summary, cooking_tip, caution_note, image_url, cta_slug) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      )
        .bind(
          id,
          slug,
          body.name.trim(),
          removeVietnameseAccents(body.name),
          body.classification || 'prefer_q5',
          body.yin_yang_score || 'balanced',
          body.food_group?.trim() || 'Ngũ cốc & Rau củ',
          body.summary.trim(),
          body.cooking_tip?.trim() || '',
          body.caution_note?.trim() || '',
          body.image_url || '',
          body.classification === 'avoid_q3' ? null : body.cta_slug || 'mua-thuc-pham-cau-5'
        )
        .run();

      syncSearchFts(env, ctx, {
        entityId: id,
        entityType: 'food',
        slug,
        title: body.name.trim(),
        excerpt: body.summary.trim(),
        bodyText: body.cooking_tip || '',
      });
      invalidateCacheKeys(env.KV, ctx, ALL_CACHE_KEYS);
      writeAuditLog(env, ctx, 'FOOD_CREATE', 'food', id, `Thêm thực phẩm "${body.name.trim()}"`);
      return jsonResponse({ item: { id, slug } }, 201, cors);
    }
    if (pathname.startsWith('/api/admin/foods/') && request.method === 'PUT') {
      const id = decodeURIComponent(pathname.split('/').pop() || '');
      const body = (await request.json()) as Partial<FoodItem>;
      await env.DB.prepare(
        'UPDATE food_items SET name = ?, name_unsigned = ?, classification = ?, yin_yang_score = ?, food_group = ?, summary = ?, cooking_tip = ?, caution_note = ?, image_url = ? WHERE id = ?'
      )
        .bind(
          body.name?.trim() || '',
          removeVietnameseAccents(body.name || ''),
          body.classification || 'prefer_q5',
          body.yin_yang_score || 'balanced',
          body.food_group || '',
          body.summary || '',
          body.cooking_tip || '',
          body.caution_note || '',
          body.image_url || '',
          id
        )
        .run();
      invalidateCacheKeys(env.KV, ctx, ALL_CACHE_KEYS);
      writeAuditLog(env, ctx, 'FOOD_UPDATE', 'food', id, `Cập nhật thực phẩm "${body.name}"`);
      return jsonResponse({ updated: true, id }, 200, cors);
    }
    if (pathname.startsWith('/api/admin/foods/') && request.method === 'DELETE') {
      const id = decodeURIComponent(pathname.split('/').pop() || '');
      await env.DB.prepare('DELETE FROM food_items WHERE id = ?').bind(id).run();
      deleteSearchFts(env, ctx, id);
      invalidateCacheKeys(env.KV, ctx, ALL_CACHE_KEYS);
      writeAuditLog(env, ctx, 'FOOD_DELETE', 'food', id, `Xóa thực phẩm ${id}`);
      return jsonResponse({ deleted: true, id }, 200, cors);
    }

    // Admin Herbs CRUD (/api/admin/herbs) — enforces high_toxicity_risk CTA blocking
    if (pathname === '/api/admin/herbs' && request.method === 'GET') {
      const { results } = await env.DB.prepare('SELECT * FROM australian_herbs ORDER BY risk_level, name').all<
        AustralianHerb
      >();
      return jsonResponse(
        { items: results.map((h) => ({ ...h, cta_slug: resolveSafeHerbCtaSlug(h) })) },
        200,
        cors
      );
    }
    if (pathname === '/api/admin/herbs' && request.method === 'POST') {
      const body = (await request.json()) as Partial<AustralianHerb>;
      if (!body.name?.trim() || !body.summary?.trim()) {
        return jsonResponse({ error: 'Vui lòng nhập tên và mô tả dược thảo.' }, 400, cors);
      }
      const risk = body.risk_level || 'low';
      const safeCta = resolveSafeHerbCtaSlug({ risk_level: risk, cta_slug: body.cta_slug ?? null });
      const id = `herb-${crypto.randomUUID()}`;
      const slug = body.slug?.trim() || slugifyVietnamese(body.name);
      await env.DB.prepare(
        'INSERT INTO australian_herbs (id, slug, name, name_unsigned, english_name, organ_system, risk_level, reference_price_vnd, summary, usage_guide, safety_warning, image_url, cta_slug) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      )
        .bind(
          id,
          slug,
          body.name.trim(),
          removeVietnameseAccents(body.name),
          body.english_name || '',
          body.organ_system || 'Hệ miễn dịch',
          risk,
          risk === 'high_toxicity_risk' ? 0 : Number(body.reference_price_vnd || 0),
          body.summary.trim(),
          body.usage_guide || '',
          body.safety_warning || '',
          body.image_url || '',
          safeCta
        )
        .run();
      invalidateCacheKeys(env.KV, ctx, ALL_CACHE_KEYS);
      writeAuditLog(env, ctx, 'HERB_CREATE', 'herb', id, `Thêm dược thảo "${body.name.trim()}" (${risk})`);
      return jsonResponse({ item: { id, slug, cta_slug: safeCta } }, 201, cors);
    }
    if (pathname.startsWith('/api/admin/herbs/') && request.method === 'PUT') {
      const id = decodeURIComponent(pathname.split('/').pop() || '');
      const body = (await request.json()) as Partial<AustralianHerb>;
      const risk = body.risk_level || 'low';
      const safeCta = resolveSafeHerbCtaSlug({ risk_level: risk, cta_slug: body.cta_slug ?? null });
      await env.DB.prepare(
        'UPDATE australian_herbs SET name = ?, name_unsigned = ?, english_name = ?, organ_system = ?, risk_level = ?, reference_price_vnd = ?, summary = ?, usage_guide = ?, safety_warning = ?, image_url = ?, cta_slug = ? WHERE id = ?'
      )
        .bind(
          body.name?.trim() || '',
          removeVietnameseAccents(body.name || ''),
          body.english_name || '',
          body.organ_system || '',
          risk,
          risk === 'high_toxicity_risk' ? 0 : Number(body.reference_price_vnd || 0),
          body.summary || '',
          body.usage_guide || '',
          body.safety_warning || '',
          body.image_url || '',
          safeCta,
          id
        )
        .run();
      invalidateCacheKeys(env.KV, ctx, ALL_CACHE_KEYS);
      writeAuditLog(env, ctx, 'HERB_UPDATE', 'herb', id, `Cập nhật dược thảo "${body.name}" (${risk})`);
      return jsonResponse({ updated: true, id }, 200, cors);
    }
    if (pathname.startsWith('/api/admin/herbs/') && request.method === 'DELETE') {
      const id = decodeURIComponent(pathname.split('/').pop() || '');
      await env.DB.prepare('DELETE FROM australian_herbs WHERE id = ?').bind(id).run();
      deleteSearchFts(env, ctx, id);
      invalidateCacheKeys(env.KV, ctx, ALL_CACHE_KEYS);
      writeAuditLog(env, ctx, 'HERB_DELETE', 'herb', id, `Xóa dược thảo ${id}`);
      return jsonResponse({ deleted: true, id }, 200, cors);
    }

    // Admin Protocols CRUD (/api/admin/protocols)
    if (pathname === '/api/admin/protocols' && request.method === 'GET') {
      const protocols = await env.DB.prepare('SELECT * FROM healing_protocols').all<Record<string, unknown>>();
      const steps = await env.DB.prepare(
        'SELECT * FROM protocol_steps ORDER BY protocol_id, step_number ASC'
      ).all<Record<string, unknown>>();
      return jsonResponse(
        {
          items: protocols.results.map((p) => ({
            ...p,
            steps: steps.results.filter((s) => s.protocol_id === p.id),
          })),
        },
        200,
        cors
      );
    }
    if (pathname === '/api/admin/protocols' && request.method === 'POST') {
      const body = (await request.json()) as Partial<HealingProtocol>;
      if (!body.title?.trim() || !body.summary?.trim()) {
        return jsonResponse({ error: 'Vui lòng nhập tên và tóm tắt phác đồ.' }, 400, cors);
      }
      const id = `proto-${crypto.randomUUID()}`;
      const slug = body.slug?.trim() || slugifyVietnamese(body.title);
      await env.DB.prepare(
        'INSERT INTO healing_protocols (id, slug, title, title_unsigned, category, duration_days, summary, geo_direct_answer, image_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
      )
        .bind(
          id,
          slug,
          body.title.trim(),
          removeVietnameseAccents(body.title),
          body.category?.trim() || 'Lối sống nền tảng',
          Number(body.duration_days || 7),
          body.summary.trim(),
          body.geo_direct_answer?.trim() || body.summary.trim(),
          body.image_url?.trim() || ''
        )
        .run();
      invalidateCacheKeys(env.KV, ctx, ALL_CACHE_KEYS);
      writeAuditLog(env, ctx, 'PROTOCOL_CREATE', 'protocol', id, `Thêm phác đồ "${body.title.trim()}"`);
      return jsonResponse({ item: { id, slug } }, 201, cors);
    }
    if (pathname.startsWith('/api/admin/protocols/') && request.method === 'PUT') {
      const id = decodeURIComponent(pathname.split('/').pop() || '');
      const existing = await env.DB.prepare('SELECT * FROM healing_protocols WHERE id = ? LIMIT 1')
        .bind(id)
        .first<Record<string, unknown>>();
      if (!existing) return jsonResponse({ error: 'Không tìm thấy phác đồ.' }, 404, cors);
      const body = (await request.json()) as Partial<HealingProtocol>;
      const title = body.title?.trim() || String(existing.title);
      await env.DB.prepare(
        'UPDATE healing_protocols SET title = ?, title_unsigned = ?, category = ?, duration_days = ?, summary = ?, geo_direct_answer = ?, image_url = ? WHERE id = ?'
      )
        .bind(
          title,
          removeVietnameseAccents(title),
          body.category?.trim() ?? String(existing.category || ''),
          Number(body.duration_days ?? existing.duration_days ?? 7),
          body.summary?.trim() ?? String(existing.summary || ''),
          body.geo_direct_answer?.trim() ?? String(existing.geo_direct_answer || ''),
          body.image_url ?? String(existing.image_url || ''),
          id
        )
        .run();
      invalidateCacheKeys(env.KV, ctx, ALL_CACHE_KEYS);
      writeAuditLog(env, ctx, 'PROTOCOL_UPDATE', 'protocol', id, `Cập nhật phác đồ "${title}"`);
      return jsonResponse({ updated: true, id }, 200, cors);
    }
    if (pathname.startsWith('/api/admin/protocols/') && request.method === 'DELETE') {
      const id = decodeURIComponent(pathname.split('/').pop() || '');
      await env.DB.prepare('DELETE FROM protocol_steps WHERE protocol_id = ?').bind(id).run();
      await env.DB.prepare('DELETE FROM healing_protocols WHERE id = ?').bind(id).run();
      deleteSearchFts(env, ctx, id);
      invalidateCacheKeys(env.KV, ctx, ALL_CACHE_KEYS);
      writeAuditLog(env, ctx, 'PROTOCOL_DELETE', 'protocol', id, `Xóa phác đồ ${id}`);
      return jsonResponse({ deleted: true, id }, 200, cors);
    }

    // Admin Knowledge Units CRUD
    if (pathname === '/api/admin/knowledge-units' && request.method === 'GET') {
      const { results } = await env.DB.prepare('SELECT * FROM knowledge_units ORDER BY code ASC').all();
      return jsonResponse({ items: results }, 200, cors);
    }
    if (
      (pathname === '/api/admin/knowledge-units' || pathname === '/api/knowledge-units') &&
      request.method === 'POST'
    ) {
      const body = (await request.json()) as Partial<KnowledgeUnit>;
      if (!body.topic?.trim() || !body.statement?.trim()) {
        return jsonResponse({ error: 'Cần nhập chủ đề và nội dung tri thức.' }, 400, cors);
      }
      const id = `ku-${crypto.randomUUID()}`;
      const code = body.code?.trim() || `KU-${Date.now().toString().slice(-4)}`;
      await env.DB.prepare(
        'INSERT INTO knowledge_units (id, code, topic, pillar_slug, statement, practical_habit, safety_boundary) VALUES (?, ?, ?, ?, ?, ?, ?)'
      )
        .bind(
          id,
          code,
          body.topic.trim(),
          body.pillar_slug || 'thuc-duong-hien-dai',
          body.statement.trim(),
          body.practical_habit?.trim() || '',
          body.safety_boundary?.trim() || 'Không thay thế tư vấn bác sĩ.'
        )
        .run();
      writeAuditLog(env, ctx, 'KU_CREATE', 'knowledge_unit', id, `Thêm tri thức ${code}: ${body.topic.trim()}`);
      return jsonResponse({ item: { id, code } }, 201, cors);
    }
    if (pathname.startsWith('/api/admin/knowledge-units/') && request.method === 'DELETE') {
      const id = decodeURIComponent(pathname.split('/').pop() || '');
      await env.DB.prepare('DELETE FROM knowledge_units WHERE id = ?').bind(id).run();
      writeAuditLog(env, ctx, 'KU_DELETE', 'knowledge_unit', id, `Xóa đơn vị tri thức ${id}`);
      return jsonResponse({ deleted: true, id }, 200, cors);
    }

    // Admin Funnel Destinations & CTAs
    if (pathname === '/api/admin/funnel' && request.method === 'GET') {
      const [dests, ctas, clicks] = await Promise.all([
        env.DB.prepare('SELECT * FROM funnel_destinations').all(),
        env.DB.prepare('SELECT * FROM funnel_cta_mappings').all(),
        env.DB.prepare('SELECT * FROM funnel_click_events ORDER BY clicked_at DESC LIMIT 30').all(),
      ]);
      return jsonResponse(
        { destinations: dests.results, ctas: ctas.results, recentClicks: clicks.results },
        200,
        cors
      );
    }

    if (
      (pathname.startsWith('/api/admin/funnel/destinations/') ||
        pathname.startsWith('/api/funnel/destinations/')) &&
      request.method === 'PUT'
    ) {
      const id = decodeURIComponent(pathname.split('/').pop() || '');
      const body = (await request.json()) as Partial<FunnelDestination>;
      if (body.base_url && !isAllowedFunnelBaseUrl(body.base_url)) {
        return jsonResponse(
          { error: 'URL đích phải là đường dẫn HTTP/HTTPS công khai hợp lệ.' },
          400,
          cors
        );
      }
      const ymylCheck = auditYmylContent(`${body.label || ''} ${body.description || ''}`);
      if (!ymylCheck.passed) {
        return jsonResponse({ error: ymylCheck.notes }, 400, cors);
      }

      await env.DB.prepare(
        "UPDATE funnel_destinations SET label = ?, base_url = ?, default_utm_source = ?, default_utm_medium = ?, description = ?, is_active = ?, updated_at = datetime('now') WHERE id = ?"
      )
        .bind(
          body.label,
          body.base_url,
          body.default_utm_source || 'chualanh.net',
          body.default_utm_medium || 'editorial_funnel',
          body.description || '',
          body.is_active === false ? 0 : 1,
          id
        )
        .run();

      invalidateCacheKeys(env.KV, ctx, ['seo:llms', 'seo:llms-full']);
      writeAuditLog(
        env,
        ctx,
        'FUNNEL_DEST_UPDATE',
        'funnel_destination',
        id,
        `Cập nhật đích phễu "${body.label}" -> ${body.base_url}`
      );
      return jsonResponse({ updated: true, id }, 200, cors);
    }

    if (
      (pathname.startsWith('/api/admin/funnel/ctas/') || pathname.startsWith('/api/funnel/ctas/')) &&
      request.method === 'PUT'
    ) {
      const id = decodeURIComponent(pathname.split('/').pop() || '');
      const existing = await env.DB.prepare('SELECT * FROM funnel_cta_mappings WHERE id = ? LIMIT 1')
        .bind(id)
        .first<Record<string, unknown>>();
      if (!existing) {
        return jsonResponse({ error: 'Không tìm thấy cấu hình CTA.' }, 404, cors);
      }
      const body = (await request.json()) as Partial<FunnelCtaMapping>;
      await env.DB.prepare(
        'UPDATE funnel_cta_mappings SET headline = ?, subcopy = ?, button_label = ?, path_suffix = ?, utm_campaign = ?, is_enabled = ? WHERE id = ?'
      )
        .bind(
          body.headline?.trim() ?? String(existing.headline || ''),
          body.subcopy?.trim() ?? String(existing.subcopy || ''),
          body.button_label?.trim() ?? String(existing.button_label || ''),
          body.path_suffix?.trim() ?? String(existing.path_suffix || ''),
          body.utm_campaign?.trim() ?? String(existing.utm_campaign || ''),
          body.is_enabled === undefined ? Number(existing.is_enabled) : body.is_enabled ? 1 : 0,
          id
        )
        .run();
      writeAuditLog(env, ctx, 'FUNNEL_CTA_UPDATE', 'funnel_cta', id, `Cập nhật CTA ${String(existing.cta_slug)}`);
      return jsonResponse({ updated: true, id }, 200, cors);
    }

    // Admin SEO/GEO & KV Cache Purge
    if (pathname === '/api/admin/seo-geo' && request.method === 'GET') {
      const items = await loadSeoEntriesFromD1(env);
      return jsonResponse({ items, kvEntries: ALL_CACHE_KEYS.length }, 200, cors);
    }

    if (
      (pathname.startsWith('/api/admin/seo-geo/') || pathname.startsWith('/api/seo-geo/')) &&
      request.method === 'PUT'
    ) {
      const id = decodeURIComponent(pathname.split('/').pop() || '');
      const body = (await request.json()) as Partial<SeoGeoMetadata>;
      await env.DB.prepare(
        "UPDATE seo_geo_metadata SET meta_title = COALESCE(?, meta_title), meta_description = COALESCE(?, meta_description), geo_direct_answer = ?, faq_json = ?, llms_txt_priority = ?, updated_at = datetime('now') WHERE id = ?"
      )
        .bind(
          body.meta_title ?? null,
          body.meta_description ?? null,
          body.geo_direct_answer || '',
          JSON.stringify(body.faq || []),
          Number(body.llms_txt_priority ?? 80),
          id
        )
        .run();
      invalidateCacheKeys(env.KV, ctx, ['seo:registry', 'seo:sitemap', 'seo:llms', 'seo:llms-full']);
      writeAuditLog(env, ctx, 'SEO_UPDATE', 'seo_geo', id, `Cập nhật SEO/GEO ${id}`);
      return jsonResponse({ updated: true, id }, 200, cors);
    }

    if (pathname === '/api/admin/cache/purge' && request.method === 'POST') {
      invalidateCacheKeys(env.KV, ctx, ALL_CACHE_KEYS);
      writeAuditLog(env, ctx, 'KV_PURGE', 'kv_cache', 'all', 'Xóa sạch cache KV & tái tạo /llms.txt');
      return jsonResponse({ purged: ALL_CACHE_KEYS.length }, 200, cors);
    }

    // ==================== PHASE 6: AI CONTENT STUDIO APIs ====================
    if (pathname === '/api/admin/ai-studio' && request.method === 'GET') {
      const [pillars, templates, jobs, logs, draftArts] = await Promise.all([
        env.DB.prepare('SELECT * FROM ai_content_pillars').all<Record<string, unknown>>(),
        env.DB.prepare('SELECT * FROM ai_prompt_templates').all(),
        env.DB.prepare('SELECT * FROM ai_editorial_jobs ORDER BY created_at DESC').all<
          Record<string, unknown>
        >(),
        env.DB.prepare('SELECT * FROM ai_job_step_logs ORDER BY step_order ASC').all<
          Record<string, unknown>
        >(),
        env.DB.prepare("SELECT * FROM articles WHERE status IN ('review', 'published')").all<
          Record<string, unknown>
        >(),
      ]);

      const mappedJobs = jobs.results.map((j) => ({
        ...j,
        ymyl_check_passed: Number(j.ymyl_check_passed) === 1,
        ymyl_report: safeJsonParse(j.ymyl_report_json, { flaggedTerms: [], notes: '' }),
        step_logs: logs.results.filter((l) => String(l.job_id) === String(j.id)),
      }));

      const draftArticles: Record<string, unknown> = {};
      for (const a of draftArts.results) {
        draftArticles[String(a.id)] = {
          ...a,
          micro_habit_swap: safeJsonParse(a.micro_habit_swap_json, {}),
          source_ku_codes: safeJsonParse<string[]>(a.source_ku_codes_json, []),
          ymyl_verified: Number(a.ymyl_verified) === 1,
        };
      }

      return jsonResponse(
        {
          pillars: pillars.results.map((p) => ({
            ...p,
            forbidden_claims: safeJsonParse<string[]>(p.forbidden_claims_json, []),
            is_active: Number(p.is_active) === 1,
          })),
          templates: templates.results,
          jobs: mappedJobs,
          draftArticles,
        },
        200,
        cors
      );
    }

    if (pathname.startsWith('/api/admin/ai/templates/') && request.method === 'PUT') {
      const id = decodeURIComponent(pathname.split('/').pop() || '');
      const body = (await request.json()) as Partial<AiPromptTemplate>;
      await env.DB.prepare(
        'UPDATE ai_prompt_templates SET system_prompt = ?, user_prompt_template = ? WHERE id = ?'
      )
        .bind(body.system_prompt || '', body.user_prompt_template || '', id)
        .run();
      writeAuditLog(env, ctx, 'AI_TEMPLATE_UPDATE', 'ai_prompt_template', id, `Cập nhật prompt ${id}`);
      return jsonResponse({ updated: true, id }, 200, cors);
    }

    if ((pathname === '/api/admin/ai/jobs' || pathname === '/api/ai/jobs') && request.method === 'POST') {
      const body = (await request.json()) as { pillar_id?: string; topic_title?: string };
      if (!body.pillar_id || !body.topic_title?.trim()) {
        return jsonResponse({ error: 'Vui lòng chọn trụ cột và nhập chủ đề.' }, 400, cors);
      }
      const id = `job-${crypto.randomUUID()}`;
      const slug = slugifyVietnamese(body.topic_title);
      await env.DB.prepare(
        "INSERT INTO ai_editorial_jobs (id, pillar_id, topic_title, target_slug, status, ymyl_check_passed, ymyl_report_json) VALUES (?, ?, ?, ?, 'queued', 0, ?)"
      )
        .bind(
          id,
          body.pillar_id,
          body.topic_title.trim(),
          slug,
          JSON.stringify({ flaggedTerms: [], notes: 'Đang chờ chạy pipeline 6 bước.' })
        )
        .run();
      writeAuditLog(env, ctx, 'AI_JOB_CREATE', 'ai_job', id, `Tạo job AI "${body.topic_title.trim()}"`);
      return jsonResponse({ item: { id, target_slug: slug, status: 'queued' } }, 201, cors);
    }

    if (
      (pathname.match(/^\/api\/admin\/ai\/jobs\/[^/]+\/run$/) ||
        pathname.match(/^\/api\/ai\/jobs\/[^/]+\/run$/)) &&
      request.method === 'POST'
    ) {
      const parts = pathname.split('/');
      const jobId = decodeURIComponent(parts[parts.length - 2]);
      try {
        const result = await executeAiJobInD1(env, ctx, jobId);
        return jsonResponse(result, 200, cors);
      } catch (err) {
        const rawMsg = err instanceof Error ? err.message : '';
        const safeMsg = rawMsg.includes('GEMINI_API_KEY') || rawMsg.includes('giới hạn')
          ? rawMsg
          : 'Không thể hoàn tất quy trình AI ở thời điểm hiện tại. Vui lòng thử lại sau.';
        await env.DB.prepare(
          "UPDATE ai_editorial_jobs SET status = 'failed', error_message = ?, updated_at = datetime('now') WHERE id = ?"
        )
          .bind(safeMsg, jobId)
          .run();
        return jsonResponse({ error: safeMsg }, 502, cors);
      }
    }

    if (
      (pathname.match(/^\/api\/admin\/ai\/jobs\/[^/]+\/approve$/) ||
        pathname.match(/^\/api\/ai\/jobs\/[^/]+\/approve$/)) &&
      request.method === 'POST'
    ) {
      const parts = pathname.split('/');
      const jobId = decodeURIComponent(parts[parts.length - 2]);
      const body = (await request.json().catch(() => ({}))) as { override_reason?: string };
      const overrideReason = typeof body.override_reason === 'string' ? body.override_reason.trim() : '';

      const jobRow = await env.DB.prepare('SELECT * FROM ai_editorial_jobs WHERE id = ? LIMIT 1')
        .bind(jobId)
        .first<Record<string, unknown>>();
      if (!jobRow || !jobRow.generated_article_id) {
        return jsonResponse({ error: 'Job chưa có bài nháp để phê duyệt.' }, 404, cors);
      }

      const ymylPassed = Number(jobRow.ymyl_check_passed) === 1;
      const ymylReport = safeJsonParse<{ flaggedTerms?: string[]; notes?: string }>(
        jobRow.ymyl_report_json,
        { flaggedTerms: [], notes: '' }
      );
      if (!ymylPassed && overrideReason.length < 8) {
        return jsonResponse(
          {
            error:
              'Bản nháp có cảnh báo YMYL chưa đạt tự động. Cần chỉnh sửa bài hoặc cung cấp lý do xác nhận của biên tập viên (override_reason >= 8 ký tự).',
            requires_override_reason: true,
            flaggedTerms: ymylReport.flaggedTerms || [],
          },
          409,
          cors
        );
      }

      const artId = String(jobRow.generated_article_id);
      const artRow = await env.DB.prepare('SELECT * FROM articles WHERE id = ? LIMIT 1')
        .bind(artId)
        .first<Record<string, unknown>>();
      if (!artRow) {
        return jsonResponse({ error: 'Không tìm thấy bài nháp tương ứng.' }, 404, cors);
      }

      try {
        await env.DB.prepare(
          "UPDATE articles SET status = 'published', published_at = datetime('now'), reviewed_at = datetime('now'), reviewed_by_note = ? WHERE id = ?"
        )
          .bind(
            overrideReason
              ? `Ban Biên Tập chualanh.net đã rà soát & xác nhận (${overrideReason})`
              : 'Đã rà soát bởi Ban Biên Tập chualanh.net',
            artId
          )
          .run();
      } catch {
        await env.DB.prepare(
          "UPDATE articles SET status = 'published', published_at = datetime('now') WHERE id = ?"
        )
          .bind(artId)
          .run();
      }

      await env.DB.prepare(
        "UPDATE ai_editorial_jobs SET status = 'published', updated_at = datetime('now') WHERE id = ?"
      )
        .bind(jobId)
        .run();
      await env.DB.prepare(
        "UPDATE seo_geo_metadata SET is_indexable = 1, updated_at = datetime('now') WHERE entity_slug = ?"
      )
        .bind(String(artRow.slug))
        .run();

      syncSearchFts(env, ctx, {
        entityId: artId,
        entityType: 'article',
        slug: String(artRow.slug),
        title: String(artRow.title),
        excerpt: String(artRow.excerpt || ''),
        bodyText: String(artRow.content_markdown || ''),
      });
      invalidateCacheKeys(env.KV, ctx, ['articles:published:v2', 'articles:published', 'seo:registry:v2', 'seo:registry', 'seo:sitemap', 'seo:llms', 'seo:llms-full']);
      writeAuditLog(
        env,
        ctx,
        overrideReason ? 'AI_JOB_APPROVE_OVERRIDE' : 'AI_JOB_APPROVE',
        'article',
        artId,
        overrideReason
          ? `Duyệt bài "${artRow.title}" với lý do biên tập: ${overrideReason}`
          : `Duyệt 1 chạm bài "${artRow.title}"`
      );
      return jsonResponse({ approved: true, article_id: artId, job_id: jobId }, 200, cors);
    }

    // Admin Glossary & Diagrams CRUD
    if (pathname === '/api/admin/glossary' && request.method === 'GET') {
      try {
        const { results } = await env.DB.prepare(
          'SELECT * FROM glossary_terms ORDER BY updated_at DESC'
        ).all<GlossaryTerm>();
        return jsonResponse({ items: results }, 200, cors);
      } catch {
        return jsonResponse({ items: createInitialSeedState().glossaryTerms }, 200, cors);
      }
    }

    if (pathname === '/api/admin/glossary' && request.method === 'POST') {
      const body = (await request.json()) as Partial<GlossaryTerm>;
      if (!body.term?.trim() || !body.short_definition?.trim()) {
        return jsonResponse({ error: 'Vui lòng nhập thuật ngữ và giải thích ngắn.' }, 400, cors);
      }
      const id = `gl-${crypto.randomUUID().slice(0, 8)}`;
      const slug = body.slug?.trim() || slugifyVietnamese(body.term);
      await env.DB.prepare(
        `INSERT INTO glossary_terms (id, slug, term, short_definition, pillar_slug, related_route, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, datetime('now'))`
      )
        .bind(
          id,
          slug,
          body.term.trim(),
          body.short_definition.trim(),
          body.pillar_slug?.trim() || 'thuc-duong-hien-dai',
          body.related_route?.trim() || null
        )
        .run();
      invalidateCacheKeys(env.KV, ctx, ['glossary:list']);
      writeAuditLog(env, ctx, 'GLOSSARY_CREATE', 'glossary_term', id, `Thêm thuật ngữ "${body.term.trim()}"`);
      return jsonResponse(
        {
          item: {
            id,
            slug,
            term: body.term.trim(),
            short_definition: body.short_definition.trim(),
            pillar_slug: body.pillar_slug?.trim() || 'thuc-duong-hien-dai',
            related_route: body.related_route?.trim() || null,
            updated_at: new Date().toISOString(),
          },
        },
        201,
        cors
      );
    }

    if (pathname.startsWith('/api/admin/glossary/') && request.method === 'PUT') {
      const id = decodeURIComponent(pathname.slice('/api/admin/glossary/'.length));
      const body = (await request.json()) as Partial<GlossaryTerm>;
      await env.DB.prepare(
        `UPDATE glossary_terms SET term = COALESCE(?, term), slug = COALESCE(?, slug), short_definition = COALESCE(?, short_definition), pillar_slug = COALESCE(?, pillar_slug), related_route = ?, updated_at = datetime('now') WHERE id = ?`
      )
        .bind(
          body.term?.trim() || null,
          body.slug?.trim() || null,
          body.short_definition?.trim() || null,
          body.pillar_slug?.trim() || null,
          body.related_route ?? null,
          id
        )
        .run();
      const updated = await env.DB.prepare('SELECT * FROM glossary_terms WHERE id = ? LIMIT 1')
        .bind(id)
        .first<GlossaryTerm>();
      if (!updated) {
        return jsonResponse({ error: 'Không tìm thấy thuật ngữ.' }, 404, cors);
      }
      invalidateCacheKeys(env.KV, ctx, ['glossary:list']);
      writeAuditLog(env, ctx, 'GLOSSARY_UPDATE', 'glossary_term', id, `Cập nhật thuật ngữ "${updated.term}"`);
      return jsonResponse({ item: updated }, 200, cors);
    }

    if (pathname.startsWith('/api/admin/glossary/') && request.method === 'DELETE') {
      const id = decodeURIComponent(pathname.slice('/api/admin/glossary/'.length));
      await env.DB.prepare('DELETE FROM glossary_terms WHERE id = ?').bind(id).run();
      invalidateCacheKeys(env.KV, ctx, ['glossary:list']);
      writeAuditLog(env, ctx, 'GLOSSARY_DELETE', 'glossary_term', id, `Xóa thuật ngữ ${id}`);
      return jsonResponse({ deleted: true, id }, 200, cors);
    }

    if (pathname === '/api/admin/diagrams' && request.method === 'GET') {
      try {
        const { results } = await env.DB.prepare(
          'SELECT * FROM diagrams ORDER BY updated_at DESC'
        ).all<DiagramItem>();
        return jsonResponse({ items: results }, 200, cors);
      } catch {
        return jsonResponse({ items: createInitialSeedState().diagrams }, 200, cors);
      }
    }

    if (pathname === '/api/admin/diagrams' && request.method === 'POST') {
      const body = (await request.json()) as Partial<DiagramItem>;
      if (!body.title?.trim() || !body.svg_content?.trim()) {
        return jsonResponse({ error: 'Vui lòng nhập tiêu đề và mã SVG.' }, 400, cors);
      }
      if (!isSafeSvgMarkup(body.svg_content)) {
        return jsonResponse({ error: 'Mã SVG không hợp lệ hoặc chứa thẻ/thuộc tính không an toàn.' }, 400, cors);
      }
      const id = `diag-${crypto.randomUUID().slice(0, 8)}`;
      const slug = body.slug?.trim() || slugifyVietnamese(body.title);
      const safeSvg = sanitizeSvgMarkup(body.svg_content);
      await env.DB.prepare(
        `INSERT INTO diagrams (id, slug, title, caption, svg_content, pillar_slug, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, datetime('now'))`
      )
        .bind(
          id,
          slug,
          body.title.trim(),
          body.caption?.trim() || body.title.trim(),
          safeSvg,
          body.pillar_slug?.trim() || 'thuc-duong-hien-dai'
        )
        .run();
      invalidateCacheKeys(env.KV, ctx, ['diagrams:list']);
      writeAuditLog(env, ctx, 'DIAGRAM_CREATE', 'diagram', id, `Thêm sơ đồ "${body.title.trim()}"`);
      return jsonResponse(
        {
          item: {
            id,
            slug,
            title: body.title.trim(),
            caption: body.caption?.trim() || body.title.trim(),
            svg_content: safeSvg,
            pillar_slug: body.pillar_slug?.trim() || 'thuc-duong-hien-dai',
            updated_at: new Date().toISOString(),
          },
        },
        201,
        cors
      );
    }

    if (pathname.startsWith('/api/admin/diagrams/') && request.method === 'PUT') {
      const id = decodeURIComponent(pathname.slice('/api/admin/diagrams/'.length));
      const body = (await request.json()) as Partial<DiagramItem>;
      if (body.svg_content && !isSafeSvgMarkup(body.svg_content)) {
        return jsonResponse({ error: 'Mã SVG không hợp lệ hoặc chứa thẻ/thuộc tính không an toàn.' }, 400, cors);
      }
      await env.DB.prepare(
        `UPDATE diagrams SET title = COALESCE(?, title), slug = COALESCE(?, slug), caption = COALESCE(?, caption), svg_content = COALESCE(?, svg_content), pillar_slug = COALESCE(?, pillar_slug), updated_at = datetime('now') WHERE id = ?`
      )
        .bind(
          body.title?.trim() || null,
          body.slug?.trim() || null,
          body.caption?.trim() || null,
          body.svg_content ? sanitizeSvgMarkup(body.svg_content) : null,
          body.pillar_slug?.trim() || null,
          id
        )
        .run();
      const updated = await env.DB.prepare('SELECT * FROM diagrams WHERE id = ? LIMIT 1')
        .bind(id)
        .first<DiagramItem>();
      if (!updated) {
        return jsonResponse({ error: 'Không tìm thấy sơ đồ.' }, 404, cors);
      }
      invalidateCacheKeys(env.KV, ctx, ['diagrams:list']);
      writeAuditLog(env, ctx, 'DIAGRAM_UPDATE', 'diagram', id, `Cập nhật sơ đồ "${updated.title}"`);
      return jsonResponse({ item: updated }, 200, cors);
    }

    if (pathname.startsWith('/api/admin/diagrams/') && request.method === 'DELETE') {
      const id = decodeURIComponent(pathname.slice('/api/admin/diagrams/'.length));
      await env.DB.prepare('DELETE FROM diagrams WHERE id = ?').bind(id).run();
      invalidateCacheKeys(env.KV, ctx, ['diagrams:list']);
      writeAuditLog(env, ctx, 'DIAGRAM_DELETE', 'diagram', id, `Xóa sơ đồ ${id}`);
      return jsonResponse({ deleted: true, id }, 200, cors);
    }

    return jsonResponse({ error: 'API route not found' }, 404, cors);
  }

  // 5. Static Assets + Smart SPA Fallback with D1-backed HTMLRewriter Dynamic SEO & Real 404/noindex
  const assetResponse = await env.ASSETS.fetch(request);
  if (assetResponse.status !== 404) {
    return assetResponse;
  }

  const indexUrl = new URL('/index.html', url.origin);
  const spaResponse = await env.ASSETS.fetch(new Request(indexUrl, request));

  try {
    const snapshot = await loadSeoCatalogSnapshotFromD1(env);
    const resolved = resolveSeoForRoute(url.origin, pathname, snapshot);
    const appendHtml = buildSeoHeadAppendHtml(url.origin, resolved);

    const rewriter = new HTMLRewriter()
      .on('title', {
        element(el) {
          el.setInnerContent(resolved.meta.meta_title);
        },
      })
      .on('meta[name="description"]', {
        element(el) {
          el.setAttribute('content', resolved.meta.meta_description);
        },
      })
      .on('meta[property="og:title"]', {
        element(el) {
          el.setAttribute('content', resolved.meta.meta_title);
        },
      })
      .on('meta[property="og:description"]', {
        element(el) {
          el.setAttribute('content', resolved.meta.meta_description);
        },
      })
      .on('meta[property="og:type"]', {
        element(el) {
          el.setAttribute('content', resolved.ogType);
        },
      })
      .on('head', {
        element(el) {
          el.append(appendHtml, { html: true });
        },
      });

    if (resolved.noindex) {
      rewriter.on('script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]', {
        element(el) {
          el.remove();
        },
      });
    }

    const rewritten = rewriter.transform(spaResponse);

    const headers = new Headers(rewritten.headers);
    if (resolved.noindex) {
      headers.set('X-Robots-Tag', 'noindex, nofollow');
    }
    if (pathname.startsWith('/embed/')) {
      headers.set('Content-Security-Policy', 'frame-ancestors *');
      headers.delete('X-Frame-Options');
    }

    return new Response(rewritten.body, {
      status: resolved.status,
      headers,
    });
  } catch {
    return spaResponse;
  }
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    try {
      const response = await handleRequest(request, env, ctx);
      return withSecurityHeaders(response);
    } catch {
      const cors = buildCorsHeaders(request);
      return withSecurityHeaders(
        jsonResponse({ error: 'Hệ thống đang tạm bận, vui lòng thử lại sau ít phút.' }, 500, cors)
      );
    }
  },

  async scheduled(_event: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    // 1. Reset stuck 'running' AI jobs older than 10 minutes to 'failed'
    await env.DB.prepare(
      "UPDATE ai_editorial_jobs SET status = 'failed', error_message = 'Quá thời gian xử lý (timeout > 10 phút).', updated_at = datetime('now') WHERE status = 'running' AND updated_at < datetime('now', '-10 minutes')"
    ).run();

    // 2. Prune funnel click analytics older than 180 days (data hygiene & privacy)
    await env.DB.prepare(
      "DELETE FROM funnel_click_events WHERE clicked_at < datetime('now', '-180 days')"
    ).run();

    // 3. Automated Content Factory Cron (08:00, 12:00, 16:00 ICT; capped by DAILY_ARTICLE_LIMIT = 1-3)
    if (!env.GEMINI_API_KEY?.trim()) {
      return;
    }

    try {
      await runContentFactoryCycle(adaptMainEnvToContentWorker(env), 'cron');
    } catch {
      // Fallback to legacy ai_editorial_jobs queue if content_queue migration is not yet applied
      const queued = await env.DB.prepare(
        "SELECT id FROM ai_editorial_jobs WHERE status = 'queued' ORDER BY created_at ASC LIMIT 1"
      ).first<{ id: string }>();

      if (queued) {
        try {
          await executeAiJobInD1(env, ctx, queued.id);
        } catch (err) {
          const msg =
            err instanceof Error && err.message.includes('giới hạn')
              ? err.message
              : 'Lỗi khi chạy Cron AI Pipeline.';
          await env.DB.prepare(
            "UPDATE ai_editorial_jobs SET status = 'failed', error_message = ?, updated_at = datetime('now') WHERE id = ?"
          )
            .bind(msg, queued.id)
            .run();
        }
      }
    }
  },
};
