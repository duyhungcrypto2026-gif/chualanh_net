import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { createInitialSeedState } from './src/data/seedData.ts';
import { loadWaveArticlesFromMigrations } from './src/server/loadWaveArticlesFromMigrations.ts';
import { registerContentFactoryRoutes } from './src/server/contentFactoryRoutes.ts';
import { constantTimeEqual, extractBearerToken } from './src/shared/auth.ts';
import { removeVietnameseAccents, slugifyVietnamese } from './src/shared/http.ts';
import {
  auditYmylContent,
  buildFunnelRedirectUrl,
  extractSafeRefererPath,
  isArticleCtaLocked,
  isBotUserAgent,
  isSafeHttpUrl,
  resolveSafeHerbCtaSlug,
} from './src/shared/ymyl.ts';
import {
  generateAdsTxt,
  generateEmbedScriptJs,
  generateLlmsFullDigest,
  generateLlmsTxt,
  generateRobotsTxt,
  generateSitemapXml,
  injectSeoIntoHtml,
  LEGACY_ROUTE_REDIRECTS,
  resolveSeoForRoute,
} from './src/modules/seo-geo/domain/generators.ts';
import { computeWeakEtag, matchesIfNoneMatch } from './src/shared/edgeCache.ts';
import { stripSafeDisclaimers } from './src/shared/articleAudit.ts';
import { isSafeSvgMarkup, sanitizeSvgMarkup } from './src/shared/diagramShortcode.ts';
import { searchInMemoryCatalog } from './src/modules/search-fts/domain/searchEngine.ts';
import {
  runGroundedAiEditorialPipeline,
  type GroundedDraftOutput,
} from './src/modules/ai-content-factory/domain/pipeline.ts';
import {
  buildR2ObjectKey,
  buildR2PublicUrl,
  computeSha256Hex,
  isValidR2ObjectKey,
  R2_IMMUTABLE_CACHE_CONTROL,
  validateR2Upload,
} from './src/modules/media-r2/domain/mediaRules.ts';
import type {
  AiPromptTemplate,
  Article,
  DiagramItem,
  FoodItem,
  AustralianHerb,
  GlossaryTerm,
  HealingProtocol,
  KnowledgeUnit,
} from './src/shared/types.ts';

const PORT = 3000;
const isProduction = process.env.NODE_ENV === 'production';

// In-memory state mirroring Cloudflare D1 (22 tables), KV TTL cache, and R2 object store
const db = createInitialSeedState();
loadWaveArticlesFromMigrations(db);

interface KvEntry {
  value: unknown;
  expiresAt: number;
}
const kvCache = new Map<string, KvEntry>();

interface R2StoredBlob {
  buffer: Buffer;
  contentType: string;
  etag: string;
}
const r2Blobs = new Map<string, R2StoredBlob>();

// Admin credential state (process.env.ADMIN_TOKEN always takes precedence; otherwise one-time first-run claim)
interface ClaimedAdminHash {
  salt: string;
  hashHex: string;
}
let claimedAdmin: ClaimedAdminHash | null = null;

// IP-based brute-force protection for /api/auth/verify (>10 fails / 15 min -> HTTP 429)
const AUTH_RATE_LIMIT_MAX_FAILS = 10;
const AUTH_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const authFailByIp = new Map<string, { count: number; resetAt: number }>();

function getExpressClientIp(req: express.Request): string {
  const fwd = req.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return req.ip || 'unknown';
}

function getEnvAdminToken(): string | null {
  const val = process.env.ADMIN_TOKEN?.trim();
  return val && val.length > 0 ? val : null;
}

function hashToken(token: string, salt: string): string {
  return crypto.scryptSync(token, salt, 32).toString('hex');
}

function verifyServerAdminAuth(authHeader: string | undefined): boolean {
  const provided = extractBearerToken(authHeader ?? null);
  if (!provided) return false;

  const envToken = getEnvAdminToken();
  if (envToken) {
    return constantTimeEqual(provided, envToken);
  }

  if (claimedAdmin) {
    const candidateHex = hashToken(provided, claimedAdmin.salt);
    const a = Buffer.from(candidateHex, 'hex');
    const b = Buffer.from(claimedAdmin.hashHex, 'hex');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }

  return false;
}

function kvGet<T>(key: string): T | null {
  const entry = kvCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    kvCache.delete(key);
    return null;
  }
  return entry.value as T;
}

function kvSet(key: string, value: unknown, ttlSeconds: number): void {
  kvCache.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
}

function kvPurge(prefixes?: string[]): number {
  if (!prefixes || prefixes.length === 0) {
    const size = kvCache.size;
    kvCache.clear();
    return size;
  }
  let removed = 0;
  for (const key of kvCache.keys()) {
    if (prefixes.some((p) => key.startsWith(p))) {
      kvCache.delete(key);
      removed += 1;
    }
  }
  return removed;
}

function logAudit(action: string, entityType: string, entityId: string, summary: string): void {
  db.auditLogs.unshift({
    id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    action,
    entity_type: entityType,
    entity_id: entityId,
    summary,
    actor: 'admin_token',
    created_at: new Date().toISOString(),
  });
  if (db.auditLogs.length > 100) {
    db.auditLogs.length = 100;
  }
}

function getRequestOrigin(req: express.Request): string {
  const proto = req.get('x-forwarded-proto') || req.protocol || 'http';
  const host = req.get('x-forwarded-host') || req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

function sendJsonWithEtag(
  req: express.Request,
  res: express.Response,
  payload: unknown,
  maxAgeSec = 120
): void {
  const serialized = JSON.stringify(payload);
  const etagInput =
    payload && typeof payload === 'object' && !Array.isArray(payload) && 'source' in (payload as Record<string, unknown>)
      ? JSON.stringify({ ...(payload as Record<string, unknown>), source: undefined })
      : serialized;
  const etag = computeWeakEtag(etagInput);
  const cacheControl = `public, max-age=${maxAgeSec}, stale-while-revalidate=600`;
  if (matchesIfNoneMatch(req.headers['if-none-match'], etag)) {
    res.status(304).set('ETag', etag).set('Cache-Control', cacheControl).end();
    return;
  }
  res
    .status(200)
    .set('Content-Type', 'application/json; charset=utf-8')
    .set('ETag', etag)
    .set('Cache-Control', cacheControl)
    .send(serialized);
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng thiết lập khóa trong Settings > Secrets để chạy AI Content Factory.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function generateGroundedArticleWithGemini(params: {
  systemInstruction: string;
  prompt: string;
}): Promise<GroundedDraftOutput> {
  const ai = getGeminiClient();

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    system_instruction: params.systemInstruction,
    input: params.prompt,
    store: false,
    generation_config: { thinking_level: 'low' },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Tiêu đề bài viết tiếng Việt chuẩn SEO.' },
          excerpt: { type: 'string', description: 'Đoạn mô tả ngắn 1-2 câu.' },
          geo_direct_answer: {
            type: 'string',
            description: 'Khối Answer-First 40-60 từ trả lời thẳng trọng tâm cho AI Search.',
          },
          content_markdown: {
            type: 'string',
            description: 'Nội dung bài viết đầy đủ bằng Markdown có 3 mục ## rõ ràng.',
          },
          micro_habit_swap: {
            type: 'object',
            properties: {
              before: { type: 'string' },
              after: { type: 'string' },
              impact: { type: 'string' },
              timeNeeded: { type: 'string' },
            },
            required: ['before', 'after', 'impact', 'timeNeeded'],
          },
          faq: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                q: { type: 'string' },
                a: { type: 'string' },
              },
              required: ['q', 'a'],
            },
          },
        },
        required: ['title', 'excerpt', 'geo_direct_answer', 'content_markdown', 'micro_habit_swap', 'faq'],
      },
    },
  });

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error('Gemini API không trả về nội dung văn bản cho bản thảo.');
  }

  return JSON.parse(rawText) as GroundedDraftOutput;
}

async function bootstrap(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '8mb' }));

  // Baseline security headers (parity with Cloudflare Worker)
  app.use((_req, res, next) => {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Legacy route permanent redirects (301)
  app.use((req, res, next) => {
    if (req.method === 'GET') {
      const cleanPath = req.path === '/' ? '/' : req.path.replace(/\/+$/, '');
      if (LEGACY_ROUTE_REDIRECTS[cleanPath]) {
        res.redirect(301, LEGACY_ROUTE_REDIRECTS[cleanPath]);
        return;
      }
    }
    next();
  });

  const requireAdmin: express.RequestHandler = (req, res, next) => {
    if (!verifyServerAdminAuth(req.headers.authorization)) {
      res.status(401).json({
        authenticated: false,
        error: 'Yêu cầu mã Quản trị (Authorization: Bearer <ADMIN_TOKEN>) hợp lệ.',
      });
      return;
    }
    next();
  };

  // ==================== 1. SEO & GEO EDGE ROUTES ====================
  app.get('/robots.txt', (req, res) => {
    const cached = kvGet<string>('seo:robots');
    const body = cached ?? generateRobotsTxt(getRequestOrigin(req));
    if (!cached) kvSet('seo:robots', body, 43200);
    res.type('text/plain; charset=utf-8').send(body);
  });

  app.get('/ads.txt', (_req, res) => {
    res
      .setHeader('Cache-Control', 'public, max-age=86400')
      .type('text/plain; charset=utf-8')
      .send(generateAdsTxt());
  });

  app.get('/sitemap.xml', (req, res) => {
    const cached = kvGet<string>('seo:sitemap');
    const body = cached ?? generateSitemapXml(getRequestOrigin(req), db.seoMeta, db);
    if (!cached) kvSet('seo:sitemap', body, 43200);
    res.type('application/xml; charset=utf-8').send(body);
  });

  app.get('/llms.txt', (req, res) => {
    const cached = kvGet<string>('seo:llms');
    const body = cached ?? generateLlmsTxt(getRequestOrigin(req), db.seoMeta, false);
    if (!cached) kvSet('seo:llms', body, 43200);
    res.type('text/markdown; charset=utf-8').send(body);
  });

  app.get('/llms-full.txt', (req, res) => {
    const cached = kvGet<string>('seo:llms-full');
    const body = cached ?? generateLlmsFullDigest(getRequestOrigin(req), db);
    if (!cached) kvSet('seo:llms-full', body, 43200);
    res.type('text/markdown; charset=utf-8').send(body);
  });

  app.get('/embed.js', (req, res) => {
    const script = generateEmbedScriptJs(getRequestOrigin(req));
    res
      .status(200)
      .set('Content-Type', 'application/javascript; charset=utf-8')
      .set('Cache-Control', 'public, max-age=3600')
      .send(script);
  });

  // ==================== 2. DEEP OCEAN FUNNEL REDIRECTOR ====================
  app.get('/go/:ctaSlug', (req, res) => {
    const ctaSlug = req.params.ctaSlug;
    const mapping = db.funnelCtas.find((c) => c.cta_slug === ctaSlug && c.is_enabled);
    if (!mapping) {
      res.status(404).json({ error: 'Không tìm thấy liên kết phễu tương ứng.' });
      return;
    }

    const destination = db.funnelDestinations.find((d) => d.id === mapping.destination_id);
    if (!destination) {
      res.status(404).json({ error: 'Chưa cấu hình đích bán hàng cho liên kết này.' });
      return;
    }

    // Record funnel click (ignore bots, store only safe Referer pathname)
    const ua = req.headers['user-agent'] || '';
    if (!isBotUserAgent(ua)) {
      const uaGroup = /mobile|android|iphone/i.test(ua) ? 'mobile' : 'desktop';
      db.funnelClicks.unshift({
        id: `clk-${crypto.randomUUID()}`,
        cta_slug: ctaSlug,
        destination_id: destination.id,
        referrer_path: extractSafeRefererPath(req.get('referer') || null),
        user_agent_group: uaGroup,
        clicked_at: new Date().toISOString(),
      });
    }

    const resolved = buildFunnelRedirectUrl(destination, mapping);
    if (resolved.ok && resolved.targetUrl) {
      res.redirect(302, resolved.targetUrl);
      return;
    }

    // Friendly placeholder page when admin hasn't replaced [DOMAIN_BAN_HANG_...] yet
    const safeHeadline = mapping.headline.replace(/[<>&"]/g, '');
    const safeReason = (resolved.reason || '').replace(/[<>&"]/g, '');
    const safeLabel = destination.label.replace(/[<>&"]/g, '');
    res
      .status(200)
      .type('text/html; charset=utf-8')
      .send(`<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Điều hướng Phễu | chualanh.net</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #F8F6F1; color: #1C1B18; display: flex; min-height: 100vh; align-items: center; justify-content: center; margin: 0; padding: 24px; }
    .card { max-width: 540px; background: #fff; border: 1px solid #E2DDD2; border-radius: 16px; padding: 32px; }
    h1 { font-size: 22px; margin: 0 0 12px; color: #1A4731; }
    p { line-height: 1.6; color: #57534A; margin: 0 0 16px; }
    .meta { font-size: 13px; background: #F8F6F1; padding: 12px 14px; border-radius: 8px; border: 1px solid #E2DDD2; margin-bottom: 20px; }
    a { display: inline-block; background: #1A4731; color: #fff; text-decoration: none; padding: 10px 18px; border-radius: 8px; font-weight: 600; font-size: 14px; }
  </style>
</head>
<body>
  <div class="card">
    <h1>${safeHeadline}</h1>
    <p>${safeReason}</p>
    <div class="meta">Đích phễu: <strong>${safeLabel}</strong> · Mã CTA: <code>${ctaSlug}</code> · Lượt nhấp đã được ghi nhận vào thống kê Phễu.</div>
    <a href="/admin">Mở Quản trị Phễu (/admin)</a>
    <a href="/" style="background:transparent;color:#1A4731;border:1px solid #1A4731;margin-left:8px;">Quay về chualanh.net</a>
  </div>
</body>
</html>`);
  });

  // ==================== 3. AUTHENTICATION ====================
  app.get('/api/auth/status', (_req, res) => {
    const envConfigured = Boolean(getEnvAdminToken());
    res.json({
      mode: envConfigured ? 'env_configured' : claimedAdmin ? 'claimed' : 'needs_setup',
      envConfigured,
      hasClaimedAdmin: Boolean(claimedAdmin),
    });
  });

  app.post('/api/auth/setup', (req, res) => {
    if (getEnvAdminToken()) {
      res.status(409).json({
        error: 'Hệ thống đã cấu hình ADMIN_TOKEN qua biến môi trường. Vui lòng đăng nhập trực tiếp.',
      });
      return;
    }
    if (claimedAdmin) {
      res.status(409).json({
        error: 'Mã Quản trị đã được thiết lập trước đó. Vui lòng đăng nhập bằng mã đã tạo.',
      });
      return;
    }

    const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    if (token.length < 8) {
      res.status(400).json({ error: 'Mã Quản trị cần tối thiểu 8 ký tự để đảm bảo an toàn.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    claimedAdmin = { salt, hashHex: hashToken(token, salt) };
    logAudit('ADMIN_CLAIM', 'auth', 'admin', 'Thiết lập mã Quản trị lần đầu cho phiên làm việc');
    res.status(201).json({ authenticated: true, role: 'editorial_admin' });
  });

  app.post('/api/auth/verify', (req, res) => {
    const ip = getExpressClientIp(req);
    const now = Date.now();
    const record = authFailByIp.get(ip);
    if (record && record.resetAt > now && record.count >= AUTH_RATE_LIMIT_MAX_FAILS) {
      res
        .status(429)
        .set('Retry-After', String(Math.ceil((record.resetAt - now) / 1000)))
        .json({
          authenticated: false,
          error: 'Quá nhiều lần nhập sai mã quản trị. Vui lòng thử lại sau 15 phút.',
        });
      return;
    }

    if (!verifyServerAdminAuth(req.headers.authorization)) {
      const nextCount = record && record.resetAt > now ? record.count + 1 : 1;
      const resetAt = record && record.resetAt > now ? record.resetAt : now + AUTH_RATE_LIMIT_WINDOW_MS;
      authFailByIp.set(ip, { count: nextCount, resetAt });
      res.status(401).json({ authenticated: false, error: 'Mã Quản trị không chính xác.' });
      return;
    }

    authFailByIp.delete(ip);
    res.json({ authenticated: true, role: 'editorial_admin' });
  });

  // ==================== 4. PUBLIC CATALOG & SEARCH API ====================
  app.get('/api/foods', (req, res) => {
    const classification = String(req.query.classification || 'all');
    const cacheKey = `foods:${classification}`;
    const cached = kvGet<FoodItem[]>(cacheKey);
    if (cached) {
      sendJsonWithEtag(req, res, { source: 'KV_CACHE', items: cached });
      return;
    }

    const items =
      classification === 'all'
        ? db.foods
        : db.foods.filter((f) => f.classification === classification);
    kvSet(cacheKey, items, 900);
    sendJsonWithEtag(req, res, { source: 'D1_DATABASE', items });
  });

  app.get('/api/herbs', (req, res) => {
    const cacheKey = 'herbs:all';
    const cached = kvGet<AustralianHerb[]>(cacheKey);
    if (cached) {
      sendJsonWithEtag(req, res, { source: 'KV_CACHE', items: cached });
      return;
    }

    const safeItems = db.herbs.map((h) => ({
      ...h,
      cta_slug: resolveSafeHerbCtaSlug(h),
    }));
    kvSet(cacheKey, safeItems, 900);
    sendJsonWithEtag(req, res, { source: 'D1_DATABASE', items: safeItems });
  });

  app.get('/api/protocols', (req, res) => {
    const cached = kvGet('protocols:all');
    if (cached) {
      sendJsonWithEtag(req, res, { source: 'KV_CACHE', items: cached });
      return;
    }
    kvSet('protocols:all', db.protocols, 1200);
    sendJsonWithEtag(req, res, { source: 'D1_DATABASE', items: db.protocols });
  });

  app.get('/api/conditions', (req, res) => {
    sendJsonWithEtag(req, res, { source: 'D1_DATABASE', items: db.conditions });
  });

  app.get('/api/glossary', (req, res) => {
    const cached = kvGet<GlossaryTerm[]>('glossary:all');
    if (cached) {
      sendJsonWithEtag(req, res, { source: 'KV_CACHE', items: cached }, 300);
      return;
    }
    kvSet('glossary:all', db.glossaryTerms, 1800);
    sendJsonWithEtag(req, res, { source: 'D1_DATABASE', items: db.glossaryTerms }, 300);
  });

  app.get('/api/diagrams', (req, res) => {
    const cached = kvGet<DiagramItem[]>('diagrams:all');
    if (cached) {
      sendJsonWithEtag(req, res, { source: 'KV_CACHE', items: cached }, 300);
      return;
    }
    kvSet('diagrams:all', db.diagrams, 1800);
    sendJsonWithEtag(req, res, { source: 'D1_DATABASE', items: db.diagrams }, 300);
  });

  app.get('/api/articles', (req, res) => {
    const cached = kvGet<Article[]>('articles:published:v2');
    if (cached) {
      sendJsonWithEtag(req, res, { source: 'KV_CACHE', items: cached });
      return;
    }
    const published = db.articles
      .filter((a) => a.status === 'published')
      .map((a) => ({
        ...a,
        content_markdown: '',
        cta_slug: isArticleCtaLocked(a) ? null : a.cta_slug,
      }));
    kvSet('articles:published:v2', published, 600);
    sendJsonWithEtag(req, res, { source: 'D1_DATABASE', items: published });
  });

  app.get('/api/articles/:slug', (req, res) => {
    const article = db.articles.find(
      (a) => a.slug === req.params.slug && a.status === 'published'
    );
    if (!article) {
      res.status(404).json({ error: 'Không tìm thấy bài viết.' });
      return;
    }
    const locked = isArticleCtaLocked(article);
    const safeItem = locked ? { ...article, cta_slug: null } : article;
    const seo = db.seoMeta.find((s) => s.entity_slug === article.slug) || null;
    sendJsonWithEtag(req, res, { item: safeItem, seo }, 300);
  });

  app.get('/api/funnel/ctas', (_req, res) => {
    res.json({
      items: db.funnelCtas.filter((c) => c.is_enabled),
    });
  });

  app.get('/api/search', (req, res) => {
    const q = String(req.query.q || '');
    const items = searchInMemoryCatalog(db, q);
    res.json({ query: q, normalized: removeVietnameseAccents(q), items });
  });

  // Public R2 file route
  app.get('/api/files/:key(*)', (req, res) => {
    const key = req.params.key;
    if (!isValidR2ObjectKey(key)) {
      res.status(400).json({ error: 'Khóa tệp không hợp lệ.' });
      return;
    }
    const blob = r2Blobs.get(key);
    if (!blob) {
      res.status(404).json({ error: 'Không tìm thấy tệp trên bộ lưu trữ R2.' });
      return;
    }
    if (req.headers['if-none-match'] === blob.etag) {
      res
        .status(304)
        .set('ETag', blob.etag)
        .set('Cache-Control', R2_IMMUTABLE_CACHE_CONTROL)
        .end();
      return;
    }
    res
      .status(200)
      .set('Content-Type', blob.contentType)
      .set('ETag', blob.etag)
      .set('Cache-Control', R2_IMMUTABLE_CACHE_CONTROL)
      .send(blob.buffer);
  });

  // ==================== 5. ADMIN PROTECTED ROUTES ====================
  app.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
    const clicksByCta: Record<string, number> = {};
    const clicksByDay: Record<string, number> = {};
    const clicksByDevice: Record<string, number> = { mobile: 0, desktop: 0 };

    for (const clk of db.funnelClicks) {
      clicksByCta[clk.cta_slug] = (clicksByCta[clk.cta_slug] || 0) + 1;
      const day = clk.clicked_at.slice(0, 10);
      clicksByDay[day] = (clicksByDay[day] || 0) + 1;
      const dev = clk.user_agent_group === 'mobile' ? 'mobile' : 'desktop';
      clicksByDevice[dev] = (clicksByDevice[dev] || 0) + 1;
    }

    const topCtas = Object.entries(clicksByCta)
      .map(([cta_slug, clicks]) => ({ cta_slug, clicks }))
      .sort((a, b) => b.clicks - a.clicks);

    const dailyClicks = Object.entries(clicksByDay)
      .map(([date, clicks]) => ({ date, clicks }))
      .sort((a, b) => a.date.localeCompare(b.date));

    res.json({
      counts: {
        articlesDraft: db.articles.filter((a) => a.status === 'draft').length,
        articlesReview: db.articles.filter((a) => a.status === 'review').length,
        articlesPublished: db.articles.filter((a) => a.status === 'published').length,
        foods: db.foods.length,
        herbs: db.herbs.length,
        highRiskHerbsBlocked: db.herbs.filter((h) => h.risk_level === 'high_toxicity_risk').length,
        protocols: db.protocols.length,
        knowledgeUnits: db.knowledgeUnits.length,
        totalFunnelClicks: db.funnelClicks.length,
        mediaAssets: db.mediaAssets.length,
        kvEntries: kvCache.size,
      },
      topCtas,
      dailyClicks,
      clicksByDevice,
      auditLogs: db.auditLogs.slice(0, 25),
    });
  });

  app.get('/api/admin/articles', requireAdmin, (_req, res) => {
    res.json({ items: db.articles });
  });

  const handleCreateArticle: express.RequestHandler = (req, res) => {
    const body = req.body as Partial<Article>;
    if (!body.title?.trim() || !body.content_markdown?.trim()) {
      res.status(400).json({ error: 'Vui lòng nhập đầy đủ tiêu đề và nội dung bài viết.' });
      return;
    }

    const ymyl = auditYmylContent(
      stripSafeDisclaimers(
        `${body.title} ${body.excerpt || ''} ${body.geo_direct_answer || ''} ${body.content_markdown}`
      )
    );
    if (!ymyl.passed) {
      res.status(422).json({ error: ymyl.notes, flaggedTerms: ymyl.flaggedTerms });
      return;
    }

    const slug = body.slug?.trim() || slugifyVietnamese(body.title);
    const created: Article = {
      id: `art-${Date.now()}`,
      slug,
      title: body.title.trim(),
      title_unsigned: removeVietnameseAccents(body.title),
      category_id: body.category_id || 'cat-thuc-duong',
      category_name:
        body.category_id === 'cat-nhip-sinh-hoc'
          ? 'Nhịp sinh học & Thói quen'
          : body.category_id === 'cat-duoc-thao'
          ? 'Dược thảo Úc tham khảo'
          : 'Thực dưỡng hiện đại',
      author_name: 'Ban Biên Tập chualanh.net',
      status: body.status || 'published',
      excerpt: body.excerpt?.trim() || body.title.trim(),
      geo_direct_answer:
        body.geo_direct_answer?.trim() ||
        'Bài viết giáo dục lối sống thuận tự nhiên do Ban Biên Tập chualanh.net biên soạn.',
      content_markdown: body.content_markdown.trim(),
      micro_habit_swap: body.micro_habit_swap || {
        before: 'Ăn nhanh và thiếu tập trung khi dùng bữa',
        after: 'Dành 20 phút nhai kỹ cơm gạo lứt và rau củ ấm',
        impact: 'Hỗ trợ tiêu hóa nhẹ nhàng và giữ năng lượng đều',
        timeNeeded: '5 phút mỗi bữa',
      },
      reading_time_min: Math.max(3, Math.round(body.content_markdown.split(/\s+/).length / 180)),
      cover_image_url: body.cover_image_url || '/src/assets/images/foods_whole_grains_1797954989895.webp',
      cta_slug: body.cta_slug ?? 'mua-thuc-pham-cau-5',
      ymyl_verified: true,
      published_at: new Date().toISOString(),
    };

    db.articles.unshift(created);
    db.seoMeta.push({
      id: `seo-${created.id}`,
      entity_type: 'article',
      entity_slug: created.slug,
      route_path: `/bai-viet/${created.slug}`,
      meta_title: `${created.title} | chualanh.net`,
      meta_description: created.excerpt,
      geo_direct_answer: created.geo_direct_answer,
      schema_type: 'Article',
      faq: [],
      llms_txt_priority: 85,
      is_indexable: created.status === 'published',
      updated_at: new Date().toISOString(),
    });
    kvPurge(['articles:', 'seo:']);
    logAudit('ARTICLE_CREATE', 'article', created.id, `Tạo bài viết "${created.title}" (${created.status})`);
    res.status(201).json({ item: created });
  };
  app.post('/api/articles', requireAdmin, handleCreateArticle);
  app.post('/api/admin/articles', requireAdmin, handleCreateArticle);

  const handleUpdateArticle: express.RequestHandler = (req, res) => {
    const idx = db.articles.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy bài viết.' });
      return;
    }

    const current = db.articles[idx];
    const body = req.body as Partial<Article>;
    const merged: Article = {
      ...current,
      ...body,
      title_unsigned: body.title ? removeVietnameseAccents(body.title) : current.title_unsigned,
    };

    const ymyl = auditYmylContent(
      stripSafeDisclaimers(
        `${merged.title} ${merged.excerpt} ${merged.geo_direct_answer} ${merged.content_markdown}`
      )
    );
    if (!ymyl.passed) {
      res.status(422).json({ error: ymyl.notes, flaggedTerms: ymyl.flaggedTerms });
      return;
    }

    db.articles[idx] = { ...merged, ymyl_verified: true };
    const seoEntry = db.seoMeta.find((s) => s.entity_slug === merged.slug);
    if (seoEntry) {
      seoEntry.is_indexable = merged.status === 'published';
      seoEntry.geo_direct_answer = merged.geo_direct_answer;
      seoEntry.updated_at = new Date().toISOString();
    }
    kvPurge(['articles:', 'seo:']);
    logAudit('ARTICLE_UPDATE', 'article', merged.id, `Cập nhật bài viết "${merged.title}" -> ${merged.status}`);
    res.json({ item: db.articles[idx] });
  };
  app.put('/api/articles/:id', requireAdmin, handleUpdateArticle);
  app.put('/api/admin/articles/:id', requireAdmin, handleUpdateArticle);

  const handleDeleteArticle: express.RequestHandler = (req, res) => {
    const idx = db.articles.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy bài viết.' });
      return;
    }
    const [removed] = db.articles.splice(idx, 1);
    kvPurge(['articles:', 'seo:']);
    logAudit('ARTICLE_DELETE', 'article', removed.id, `Xóa bài viết "${removed.title}"`);
    res.json({ deleted: true, id: removed.id });
  };
  app.delete('/api/articles/:id', requireAdmin, handleDeleteArticle);
  app.delete('/api/admin/articles/:id', requireAdmin, handleDeleteArticle);

  registerContentFactoryRoutes({ app, db, requireAdmin, kvPurge, logAudit });

  // Admin Foods CRUD
  app.get('/api/admin/foods', requireAdmin, (_req, res) => {
    res.json({ items: db.foods });
  });

  app.post('/api/admin/foods', requireAdmin, (req, res) => {
    const body = req.body as Partial<FoodItem>;
    if (!body.name?.trim() || !body.summary?.trim()) {
      res.status(400).json({ error: 'Vui lòng nhập tên và mô tả thực phẩm.' });
      return;
    }
    const classification = body.classification || 'prefer_q5';
    const created: FoodItem = {
      id: `food-${Date.now()}`,
      slug: body.slug?.trim() || slugifyVietnamese(body.name),
      name: body.name.trim(),
      name_unsigned: removeVietnameseAccents(body.name),
      classification,
      yin_yang_score: body.yin_yang_score || 'balanced',
      food_group: body.food_group?.trim() || 'Ngũ cốc & Rau củ',
      summary: body.summary.trim(),
      cooking_tip: body.cooking_tip?.trim() || 'Chế biến ấm, nhai kỹ.',
      caution_note: body.caution_note?.trim() || null,
      image_url: body.image_url?.trim() || null,
      cta_slug: classification === 'avoid_q3' ? null : body.cta_slug ?? 'mua-thuc-pham-cau-5',
    };
    db.foods.unshift(created);
    kvPurge(['foods:', 'seo:']);
    logAudit('FOOD_CREATE', 'food', created.id, `Thêm thực phẩm "${created.name}" (${created.classification})`);
    res.status(201).json({ item: created });
  });

  app.put('/api/admin/foods/:id', requireAdmin, (req, res) => {
    const idx = db.foods.findIndex((f) => f.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy thực phẩm.' });
      return;
    }
    const current = db.foods[idx];
    const body = req.body as Partial<FoodItem>;
    const classification = body.classification || current.classification;
    db.foods[idx] = {
      ...current,
      ...body,
      classification,
      name_unsigned: body.name ? removeVietnameseAccents(body.name) : current.name_unsigned,
      cta_slug: classification === 'avoid_q3' ? null : body.cta_slug ?? current.cta_slug ?? 'mua-thuc-pham-cau-5',
    };
    kvPurge(['foods:', 'seo:']);
    logAudit('FOOD_UPDATE', 'food', db.foods[idx].id, `Cập nhật thực phẩm "${db.foods[idx].name}"`);
    res.json({ item: db.foods[idx] });
  });

  app.delete('/api/admin/foods/:id', requireAdmin, (req, res) => {
    const idx = db.foods.findIndex((f) => f.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy thực phẩm.' });
      return;
    }
    const [removed] = db.foods.splice(idx, 1);
    kvPurge(['foods:', 'seo:']);
    logAudit('FOOD_DELETE', 'food', removed.id, `Xóa thực phẩm "${removed.name}"`);
    res.json({ deleted: true, id: removed.id });
  });

  // Admin Herbs CRUD (enforcing strict high_toxicity_risk CTA block)
  app.get('/api/admin/herbs', requireAdmin, (_req, res) => {
    res.json({
      items: db.herbs.map((h) => ({ ...h, cta_slug: resolveSafeHerbCtaSlug(h) })),
    });
  });

  app.post('/api/admin/herbs', requireAdmin, (req, res) => {
    const body = req.body as Partial<AustralianHerb>;
    if (!body.name?.trim() || !body.summary?.trim()) {
      res.status(400).json({ error: 'Vui lòng nhập tên và mô tả dược thảo.' });
      return;
    }
    const risk = body.risk_level || 'low';
    const created: AustralianHerb = {
      id: `herb-${Date.now()}`,
      slug: body.slug?.trim() || slugifyVietnamese(body.name),
      name: body.name.trim(),
      name_unsigned: removeVietnameseAccents(body.name),
      english_name: body.english_name?.trim() || body.name.trim(),
      organ_system: body.organ_system?.trim() || 'Hệ miễn dịch & Phục hồi thể trạng',
      risk_level: risk,
      reference_price_vnd: risk === 'high_toxicity_risk' ? 0 : Number(body.reference_price_vnd || 0),
      specification: body.specification?.trim() || '',
      summary: body.summary.trim(),
      usage_guide: body.usage_guide?.trim() || '',
      safety_warning: body.safety_warning?.trim() || 'Thực phẩm tham khảo, không thay thế thuốc điều trị.',
      image_url: body.image_url?.trim() || null,
      cta_slug: resolveSafeHerbCtaSlug({ risk_level: risk, cta_slug: body.cta_slug ?? null }),
    };
    db.herbs.unshift(created);
    kvPurge(['herbs:', 'seo:']);
    logAudit('HERB_CREATE', 'herb', created.id, `Thêm dược thảo "${created.name}" (${created.risk_level})`);
    res.status(201).json({ item: created });
  });

  app.put('/api/admin/herbs/:id', requireAdmin, (req, res) => {
    const idx = db.herbs.findIndex((h) => h.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy dược thảo.' });
      return;
    }
    const current = db.herbs[idx];
    const body = req.body as Partial<AustralianHerb>;
    const risk = body.risk_level || current.risk_level;
    db.herbs[idx] = {
      ...current,
      ...body,
      risk_level: risk,
      name_unsigned: body.name ? removeVietnameseAccents(body.name) : current.name_unsigned,
      reference_price_vnd:
        risk === 'high_toxicity_risk'
          ? 0
          : Number(body.reference_price_vnd ?? current.reference_price_vnd),
      cta_slug: resolveSafeHerbCtaSlug({
        risk_level: risk,
        cta_slug: body.cta_slug !== undefined ? body.cta_slug : current.cta_slug,
      }),
    };
    kvPurge(['herbs:', 'seo:']);
    logAudit('HERB_UPDATE', 'herb', db.herbs[idx].id, `Cập nhật dược thảo "${db.herbs[idx].name}" (${risk})`);
    res.json({ item: db.herbs[idx] });
  });

  app.delete('/api/admin/herbs/:id', requireAdmin, (req, res) => {
    const idx = db.herbs.findIndex((h) => h.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy dược thảo.' });
      return;
    }
    const [removed] = db.herbs.splice(idx, 1);
    kvPurge(['herbs:', 'seo:']);
    logAudit('HERB_DELETE', 'herb', removed.id, `Xóa dược thảo "${removed.name}"`);
    res.json({ deleted: true, id: removed.id });
  });

  // Admin Protocols CRUD
  app.get('/api/admin/protocols', requireAdmin, (_req, res) => {
    res.json({ items: db.protocols });
  });

  app.post('/api/admin/protocols', requireAdmin, (req, res) => {
    const body = req.body as Partial<HealingProtocol>;
    if (!body.title?.trim() || !body.summary?.trim()) {
      res.status(400).json({ error: 'Vui lòng nhập tên và tóm tắt phác đồ.' });
      return;
    }
    const id = `proto-${Date.now()}`;
    const created: HealingProtocol = {
      id,
      slug: body.slug?.trim() || slugifyVietnamese(body.title),
      title: body.title.trim(),
      title_unsigned: removeVietnameseAccents(body.title),
      category: body.category?.trim() || 'Lối sống nền tảng',
      duration_days: Number(body.duration_days || 7),
      summary: body.summary.trim(),
      geo_direct_answer: body.geo_direct_answer?.trim() || body.summary.trim(),
      image_url: body.image_url?.trim() || null,
      steps: Array.isArray(body.steps) ? body.steps : [],
    };
    db.protocols.unshift(created);
    kvPurge(['protocols:', 'seo:']);
    logAudit('PROTOCOL_CREATE', 'protocol', created.id, `Thêm phác đồ "${created.title}"`);
    res.status(201).json({ item: created });
  });

  app.put('/api/admin/protocols/:id', requireAdmin, (req, res) => {
    const idx = db.protocols.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy phác đồ.' });
      return;
    }
    const current = db.protocols[idx];
    const body = req.body as Partial<HealingProtocol>;
    db.protocols[idx] = {
      ...current,
      ...body,
      title_unsigned: body.title ? removeVietnameseAccents(body.title) : current.title_unsigned,
    };
    kvPurge(['protocols:', 'seo:']);
    logAudit('PROTOCOL_UPDATE', 'protocol', db.protocols[idx].id, `Cập nhật phác đồ "${db.protocols[idx].title}"`);
    res.json({ item: db.protocols[idx] });
  });

  app.delete('/api/admin/protocols/:id', requireAdmin, (req, res) => {
    const idx = db.protocols.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy phác đồ.' });
      return;
    }
    const [removed] = db.protocols.splice(idx, 1);
    kvPurge(['protocols:', 'seo:']);
    logAudit('PROTOCOL_DELETE', 'protocol', removed.id, `Xóa phác đồ "${removed.title}"`);
    res.json({ deleted: true, id: removed.id });
  });



  // Admin Glossary Terms & SVG Diagrams CRUD
  app.get('/api/admin/glossary', requireAdmin, (_req, res) => {
    res.json({ items: db.glossaryTerms });
  });

  app.post('/api/admin/glossary', requireAdmin, (req, res) => {
    const body = req.body as Partial<GlossaryTerm>;
    if (!body.term?.trim() || !body.short_definition?.trim()) {
      res.status(400).json({ error: 'Vui lòng nhập thuật ngữ và giải thích ngắn.' });
      return;
    }
    const created: GlossaryTerm = {
      id: `gl-${Date.now()}`,
      slug: body.slug?.trim() || slugifyVietnamese(body.term),
      term: body.term.trim(),
      short_definition: body.short_definition.trim(),
      pillar_slug: body.pillar_slug?.trim() || 'thuc-duong-hien-dai',
      related_route: body.related_route?.trim() || null,
      updated_at: new Date().toISOString(),
    };
    db.glossaryTerms.unshift(created);
    kvPurge(['glossary:']);
    logAudit('GLOSSARY_CREATE', 'glossary_term', created.id, `Thêm thuật ngữ "${created.term}"`);
    res.status(201).json({ item: created });
  });

  app.put('/api/admin/glossary/:id', requireAdmin, (req, res) => {
    const idx = db.glossaryTerms.findIndex((g) => g.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy thuật ngữ.' });
      return;
    }
    const current = db.glossaryTerms[idx];
    const body = req.body as Partial<GlossaryTerm>;
    db.glossaryTerms[idx] = {
      ...current,
      ...body,
      term: body.term?.trim() || current.term,
      slug: body.slug?.trim() || current.slug,
      short_definition: body.short_definition?.trim() || current.short_definition,
      updated_at: new Date().toISOString(),
    };
    kvPurge(['glossary:']);
    logAudit('GLOSSARY_UPDATE', 'glossary_term', current.id, `Cập nhật thuật ngữ "${db.glossaryTerms[idx].term}"`);
    res.json({ item: db.glossaryTerms[idx] });
  });

  app.delete('/api/admin/glossary/:id', requireAdmin, (req, res) => {
    const idx = db.glossaryTerms.findIndex((g) => g.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy thuật ngữ.' });
      return;
    }
    const [removed] = db.glossaryTerms.splice(idx, 1);
    kvPurge(['glossary:']);
    logAudit('GLOSSARY_DELETE', 'glossary_term', removed.id, `Xóa thuật ngữ "${removed.term}"`);
    res.json({ deleted: true, id: removed.id });
  });

  app.get('/api/admin/diagrams', requireAdmin, (_req, res) => {
    res.json({ items: db.diagrams });
  });

  app.post('/api/admin/diagrams', requireAdmin, (req, res) => {
    const body = req.body as Partial<DiagramItem>;
    if (!body.title?.trim() || !body.svg_content?.trim()) {
      res.status(400).json({ error: 'Vui lòng nhập tiêu đề và mã SVG hợp lệ cho sơ đồ.' });
      return;
    }
    if (!isSafeSvgMarkup(body.svg_content)) {
      res.status(400).json({ error: 'Mã SVG không hợp lệ hoặc chứa thẻ/thuộc tính không an toàn.' });
      return;
    }
    const created: DiagramItem = {
      id: `diag-${Date.now()}`,
      slug: body.slug?.trim() || slugifyVietnamese(body.title),
      title: body.title.trim(),
      caption: body.caption?.trim() || body.title.trim(),
      svg_content: sanitizeSvgMarkup(body.svg_content),
      pillar_slug: body.pillar_slug?.trim() || 'thuc-duong-hien-dai',
      updated_at: new Date().toISOString(),
    };
    db.diagrams.unshift(created);
    kvPurge(['diagrams:']);
    logAudit('DIAGRAM_CREATE', 'diagram', created.id, `Thêm sơ đồ "${created.title}"`);
    res.status(201).json({ item: created });
  });

  app.put('/api/admin/diagrams/:id', requireAdmin, (req, res) => {
    const idx = db.diagrams.findIndex((d) => d.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy sơ đồ.' });
      return;
    }
    const current = db.diagrams[idx];
    const body = req.body as Partial<DiagramItem>;
    if (body.svg_content && !isSafeSvgMarkup(body.svg_content)) {
      res.status(400).json({ error: 'Mã SVG không hợp lệ hoặc chứa thẻ/thuộc tính không an toàn.' });
      return;
    }
    db.diagrams[idx] = {
      ...current,
      ...body,
      title: body.title?.trim() || current.title,
      slug: body.slug?.trim() || current.slug,
      caption: body.caption?.trim() || current.caption,
      svg_content: body.svg_content ? sanitizeSvgMarkup(body.svg_content) : current.svg_content,
      updated_at: new Date().toISOString(),
    };
    kvPurge(['diagrams:']);
    logAudit('DIAGRAM_UPDATE', 'diagram', current.id, `Cập nhật sơ đồ "${db.diagrams[idx].title}"`);
    res.json({ item: db.diagrams[idx] });
  });

  app.delete('/api/admin/diagrams/:id', requireAdmin, (req, res) => {
    const idx = db.diagrams.findIndex((d) => d.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy sơ đồ.' });
      return;
    }
    const [removed] = db.diagrams.splice(idx, 1);
    kvPurge(['diagrams:']);
    logAudit('DIAGRAM_DELETE', 'diagram', removed.id, `Xóa sơ đồ "${removed.title}"`);
    res.json({ deleted: true, id: removed.id });
  });

  // Admin Knowledge Units CRUD
  app.get('/api/admin/knowledge-units', requireAdmin, (_req, res) => {
    res.json({ items: db.knowledgeUnits });
  });

  const handleCreateKnowledgeUnit: express.RequestHandler = (req, res) => {
    const body = req.body as Partial<KnowledgeUnit>;
    if (!body.topic?.trim() || !body.statement?.trim()) {
      res.status(400).json({ error: 'Cần nhập tên chủ đề và nội dung đơn vị tri thức.' });
      return;
    }
    const ku: KnowledgeUnit = {
      id: `ku-${Date.now()}`,
      code: body.code?.trim() || `KU-${String(db.knowledgeUnits.length + 1).padStart(3, '0')}`,
      topic: body.topic.trim(),
      pillar_slug: body.pillar_slug || 'thuc-duong-hien-dai',
      statement: body.statement.trim(),
      practical_habit: body.practical_habit?.trim() || 'Áp dụng từng bước nhỏ mỗi ngày.',
      safety_boundary: body.safety_boundary?.trim() || 'Không thay thế tư vấn y khoa chuyên môn.',
    };
    db.knowledgeUnits.unshift(ku);
    logAudit('KU_CREATE', 'knowledge_unit', ku.id, `Thêm đơn vị tri thức ${ku.code}: ${ku.topic}`);
    res.status(201).json({ item: ku });
  };
  app.post('/api/knowledge-units', requireAdmin, handleCreateKnowledgeUnit);
  app.post('/api/admin/knowledge-units', requireAdmin, handleCreateKnowledgeUnit);

  app.delete('/api/admin/knowledge-units/:id', requireAdmin, (req, res) => {
    const idx = db.knowledgeUnits.findIndex((k) => k.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy đơn vị tri thức.' });
      return;
    }
    const [removed] = db.knowledgeUnits.splice(idx, 1);
    logAudit('KU_DELETE', 'knowledge_unit', removed.id, `Xóa đơn vị tri thức ${removed.code}`);
    res.json({ deleted: true, id: removed.id });
  });

  // Admin Funnel Manager
  app.get('/api/admin/funnel', requireAdmin, (_req, res) => {
    res.json({
      destinations: db.funnelDestinations,
      ctas: db.funnelCtas,
      recentClicks: db.funnelClicks.slice(0, 30),
    });
  });

  app.get('/api/admin/funnel/destinations', requireAdmin, (_req, res) => {
    res.json({ items: db.funnelDestinations });
  });

  app.get('/api/admin/funnel/ctas', requireAdmin, (_req, res) => {
    res.json({ items: db.funnelCtas });
  });

  const handleUpdateFunnelDest: express.RequestHandler = (req, res) => {
    const dest = db.funnelDestinations.find((d) => d.id === req.params.id);
    if (!dest) {
      res.status(404).json({ error: 'Không tìm thấy đích bán hàng.' });
      return;
    }
    const { label, base_url, default_utm_source, default_utm_medium, description, is_active } = req.body;
    if (typeof base_url === 'string' && base_url.trim()) {
      const trimmed = base_url.trim();
      const isPlaceholder = /^https:\/\/\[[A-Z0-9_]+\]$/.test(trimmed);
      if (!isPlaceholder && !isSafeHttpUrl(trimmed)) {
        res.status(400).json({ error: 'URL đích phải là liên kết HTTP/HTTPS công khai hợp lệ.' });
        return;
      }
      dest.base_url = trimmed;
    }
    if (typeof label === 'string' && label.trim()) dest.label = label.trim();
    if (typeof default_utm_source === 'string') dest.default_utm_source = default_utm_source.trim();
    if (typeof default_utm_medium === 'string') dest.default_utm_medium = default_utm_medium.trim();
    if (typeof description === 'string') dest.description = description.trim();
    if (typeof is_active === 'boolean') dest.is_active = is_active;
    dest.updated_at = new Date().toISOString();

    kvPurge(['seo:']);
    logAudit('FUNNEL_DEST_UPDATE', 'funnel_destination', dest.id, `Cập nhật đích phễu "${dest.label}" -> ${dest.base_url}`);
    res.json({ item: dest });
  };
  app.put('/api/funnel/destinations/:id', requireAdmin, handleUpdateFunnelDest);
  app.put('/api/admin/funnel/destinations/:id', requireAdmin, handleUpdateFunnelDest);

  const handleUpdateFunnelCta: express.RequestHandler = (req, res) => {
    const cta = db.funnelCtas.find((c) => c.id === req.params.id);
    if (!cta) {
      res.status(404).json({ error: 'Không tìm thấy cấu hình CTA.' });
      return;
    }
    const { headline, subcopy, button_label, path_suffix, utm_campaign, is_enabled } = req.body;
    if (typeof headline === 'string') cta.headline = headline.trim();
    if (typeof subcopy === 'string') cta.subcopy = subcopy.trim();
    if (typeof button_label === 'string') cta.button_label = button_label.trim();
    if (typeof path_suffix === 'string') cta.path_suffix = path_suffix.trim();
    if (typeof utm_campaign === 'string') cta.utm_campaign = utm_campaign.trim();
    if (typeof is_enabled === 'boolean') cta.is_enabled = is_enabled;

    logAudit('FUNNEL_CTA_UPDATE', 'funnel_cta', cta.id, `Cập nhật CTA /go/${cta.cta_slug}`);
    res.json({ item: cta });
  };
  app.put('/api/funnel/ctas/:id', requireAdmin, handleUpdateFunnelCta);
  app.put('/api/admin/funnel/ctas/:id', requireAdmin, handleUpdateFunnelCta);

  // Admin SEO/GEO & KV Cache Purge
  app.get('/api/admin/seo-geo', requireAdmin, (_req, res) => {
    res.json({ items: db.seoMeta, kvEntries: kvCache.size });
  });

  const handleUpdateSeoGeo: express.RequestHandler = (req, res) => {
    const entry = db.seoMeta.find((s) => s.id === req.params.id);
    if (!entry) {
      res.status(404).json({ error: 'Không tìm thấy bản ghi SEO/GEO.' });
      return;
    }
    const { meta_title, meta_description, geo_direct_answer, llms_txt_priority, is_indexable, faq } = req.body;
    if (typeof meta_title === 'string') entry.meta_title = meta_title.trim();
    if (typeof meta_description === 'string') entry.meta_description = meta_description.trim();
    if (typeof geo_direct_answer === 'string') entry.geo_direct_answer = geo_direct_answer.trim();
    if (typeof llms_txt_priority === 'number') entry.llms_txt_priority = llms_txt_priority;
    if (typeof is_indexable === 'boolean') entry.is_indexable = is_indexable;
    if (Array.isArray(faq)) entry.faq = faq;
    entry.updated_at = new Date().toISOString();

    kvPurge(['seo:']);
    logAudit('SEO_UPDATE', 'seo_geo', entry.id, `Cập nhật SEO/GEO cho ${entry.route_path}`);
    res.json({ item: entry });
  };
  app.put('/api/seo-geo/:id', requireAdmin, handleUpdateSeoGeo);
  app.put('/api/admin/seo-geo/:id', requireAdmin, handleUpdateSeoGeo);

  app.post('/api/admin/cache/purge', requireAdmin, (_req, res) => {
    const purged = kvPurge();
    logAudit('KV_PURGE', 'kv_cache', 'all', `Đã làm mới ${purged} khóa cache KV & /llms.txt`);
    res.json({ purged });
  });

  app.post('/api/admin/search/rebuild', requireAdmin, (_req, res) => {
    const indexed =
      db.articles.filter((a) => a.status === 'published').length +
      db.foods.length +
      db.herbs.length +
      db.protocols.length +
      db.conditions.length;
    logAudit('SEARCH_REBUILD', 'search_fts', 'all', `Dựng lại chỉ mục tìm kiếm không dấu (${indexed} mục)`);
    res.json({ indexed });
  });

  // Admin R2 Media Library & Upload (with Layer-1 SHA-256 dedup & Layer-2 usage counts)
  app.get('/api/admin/media', requireAdmin, (_req, res) => {
    const items = db.mediaAssets.map((asset) => {
      const coverArticles = db.articles
        .filter((a) => a.cover_image_url === asset.public_url)
        .map((a) => a.slug);
      const logCount = db.mediaUsageLogs.filter(
        (u) => u.asset_id === asset.id || u.r2_key === asset.object_key
      ).length;
      return {
        ...asset,
        usage_count: Math.max(coverArticles.length, logCount),
        used_as_cover_by: coverArticles,
      };
    });
    res.json({ items });
  });

  app.delete('/api/admin/media/:id', requireAdmin, (req, res) => {
    const idx = db.mediaAssets.findIndex((m) => m.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy tệp ảnh trong thư viện R2.' });
      return;
    }
    const [removed] = db.mediaAssets.splice(idx, 1);
    r2Blobs.delete(removed.object_key);
    db.mediaUsageLogs = db.mediaUsageLogs.filter(
      (u) => u.asset_id !== removed.id && u.r2_key !== removed.object_key
    );
    logAudit('MEDIA_DELETE', 'r2_media', removed.id, `Xóa ảnh khỏi chualanh-r2 (${removed.object_key})`);
    res.json({ deleted: true, id: removed.id, object_key: removed.object_key });
  });

  app.post('/api/upload', requireAdmin, async (req, res) => {
    const { fileName, mimeType, base64Data, entityType, altText, caption } = req.body as {
      fileName?: string;
      mimeType?: string;
      base64Data?: string;
      entityType?: string;
      altText?: string;
      caption?: string;
    };

    if (!mimeType || !base64Data) {
      res.status(400).json({ error: 'Chỉ hỗ trợ tải lên ảnh JPG, PNG, WEBP, AVIF hợp lệ.' });
      return;
    }

    const cleanBase64 = base64Data.replace(/^data:image\/[a-z+]+;base64,/i, '');
    const buffer = Buffer.from(cleanBase64, 'base64');
    const fileBytes = new Uint8Array(buffer);
    const validation = validateR2Upload(mimeType, buffer.byteLength, fileBytes);
    if (!validation.ok || !validation.extension) {
      res.status(400).json({ error: validation.error || 'Tệp ảnh không hợp lệ.' });
      return;
    }

    // Layer-1 SHA-256 Zero-Duplicate Check
    const contentHash = await computeSha256Hex(fileBytes);
    const existing = db.mediaAssets.find((m) => m.content_hash === contentHash);
    if (existing) {
      logAudit(
        'MEDIA_DEDUP_HIT',
        'r2_media',
        existing.id,
        `Tái sử dụng ảnh trùng SHA-256 (${existing.object_key})`
      );
      res.status(200).json({ item: existing, deduplicated: true });
      return;
    }

    const key = buildR2ObjectKey(entityType || 'article', validation.extension);
    const safeEntity = key.split('/')[1] || 'article';
    const etag = `"${crypto.createHash('sha1').update(buffer).digest('hex')}"`;

    r2Blobs.set(key, { buffer, contentType: mimeType, etag });
    const publicUrl = buildR2PublicUrl(key);

    const asset = {
      id: `media-${Date.now()}`,
      object_key: key,
      public_url: publicUrl,
      entity_type: safeEntity,
      mime_type: mimeType,
      size_bytes: buffer.byteLength,
      alt_text: altText?.trim() || fileName || 'Ảnh tải lên R2',
      caption: caption?.trim() || undefined,
      content_hash: contentHash,
      usage_count: 0,
      used_as_cover_by: [],
      uploaded_at: new Date().toISOString(),
    };
    db.mediaAssets.unshift(asset);
    logAudit('MEDIA_UPLOAD', 'r2_media', asset.id, `Tải lên ảnh R2 (${key}, ${Math.round(buffer.byteLength / 1024)}KB)`);
    res.status(201).json({ item: asset, deduplicated: false });
  });

  // Admin AI Content Factory Studio
  app.get('/api/admin/ai-studio', requireAdmin, (_req, res) => {
    const draftArticles: Record<string, Article> = {};
    for (const art of db.articles) {
      draftArticles[art.id] = art;
    }
    res.json({
      pillars: db.aiPillars,
      templates: db.aiTemplates,
      jobs: db.aiJobs,
      draftArticles,
    });
  });

  app.put('/api/admin/ai/templates/:id', requireAdmin, (req, res) => {
    const tpl = db.aiTemplates.find((t) => t.id === req.params.id);
    if (!tpl) {
      res.status(404).json({ error: 'Không tìm thấy mẫu prompt.' });
      return;
    }
    const body = req.body as Partial<AiPromptTemplate>;
    if (typeof body.system_prompt === 'string') tpl.system_prompt = body.system_prompt.trim();
    if (typeof body.user_prompt_template === 'string') {
      tpl.user_prompt_template = body.user_prompt_template.trim();
    }
    logAudit('AI_TEMPLATE_UPDATE', 'ai_prompt_template', tpl.id, `Cập nhật mẫu prompt bước ${tpl.step_name}`);
    res.json({ item: tpl });
  });

  const handleCreateAiJob: express.RequestHandler = (req, res) => {
    const { pillar_id, topic_title } = req.body as { pillar_id?: string; topic_title?: string };
    if (!topic_title?.trim() || !pillar_id) {
      res.status(400).json({ error: 'Vui lòng chọn trụ cột và nhập chủ đề bài viết.' });
      return;
    }
    const pillar = db.aiPillars.find((p) => p.id === pillar_id);
    if (!pillar) {
      res.status(404).json({ error: 'Không tìm thấy trụ cột nội dung.' });
      return;
    }

    const job = {
      id: `job-${Date.now()}`,
      pillar_id: pillar.id,
      topic_title: topic_title.trim(),
      target_slug: slugifyVietnamese(topic_title),
      status: 'queued' as const,
      ymyl_check_passed: false,
      ymyl_report: { flaggedTerms: [], notes: 'Đang chờ chạy pipeline 6 bước.' },
      generated_article_id: null,
      error_message: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      step_logs: [],
    };
    db.aiJobs.unshift(job);
    logAudit('AI_JOB_CREATE', 'ai_job', job.id, `Thêm chủ đề AI mới: "${job.topic_title}"`);
    res.status(201).json({ item: job });
  };
  app.post('/api/ai/jobs', requireAdmin, handleCreateAiJob);
  app.post('/api/admin/ai/jobs', requireAdmin, handleCreateAiJob);

  const handleRunAiJob: express.RequestHandler = async (req, res) => {
    const jobIdx = db.aiJobs.findIndex((j) => j.id === req.params.id);
    if (jobIdx === -1) {
      res.status(404).json({ error: 'Không tìm thấy công việc AI.' });
      return;
    }

    const job = db.aiJobs[jobIdx];
    const pillar = db.aiPillars.find((p) => p.id === job.pillar_id) || db.aiPillars[0];

    try {
      const result = await runGroundedAiEditorialPipeline({
        job,
        pillar,
        knowledgeUnits: db.knowledgeUnits,
        foods: db.foods,
        herbs: db.herbs,
        protocols: db.protocols,
        templates: db.aiTemplates,
        funnelCtas: db.funnelCtas,
        existingSlugs: db.articles.map((a) => a.slug),
        generateDraft: generateGroundedArticleWithGemini,
      });

      db.aiJobs[jobIdx] = result.job;
      db.articles.unshift(result.article);
      db.seoMeta.push({
        id: `seo-${result.article.id}`,
        entity_type: 'article',
        entity_slug: result.article.slug,
        route_path: `/bai-viet/${result.article.slug}`,
        meta_title: result.metaTitle,
        meta_description: result.metaDescription,
        geo_direct_answer: result.article.geo_direct_answer,
        schema_type: 'Article',
        faq: result.faq,
        llms_txt_priority: 82,
        is_indexable: false,
        updated_at: new Date().toISOString(),
      });

      logAudit(
        'AI_JOB_RUN',
        'ai_job',
        job.id,
        `Hoàn tất pipeline 6 bước cho "${job.topic_title}" — YMYL: ${result.job.ymyl_check_passed ? 'ĐẠT' : 'CẦN RÀ SOÁT'}`
      );
      res.json({ job: result.job, article: result.article });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Lỗi không xác định khi gọi Gemini API.';
      db.aiJobs[jobIdx] = {
        ...job,
        status: 'failed',
        error_message: message,
        updated_at: new Date().toISOString(),
        step_logs: [
          ...job.step_logs,
          {
            id: `log-err-${Date.now()}`,
            job_id: job.id,
            step_order: 2,
            step_name: 'draft_writer',
            status: 'error',
            output_summary: message,
            created_at: new Date().toISOString(),
          },
        ],
      };
      res.status(502).json({ error: message, job: db.aiJobs[jobIdx] });
    }
  };
  app.post('/api/ai/jobs/:id/run', requireAdmin, handleRunAiJob);
  app.post('/api/admin/ai/jobs/:id/run', requireAdmin, handleRunAiJob);

  const handleApproveAiJob: express.RequestHandler = (req, res) => {
    const job = db.aiJobs.find((j) => j.id === req.params.id);
    if (!job || !job.generated_article_id) {
      res.status(404).json({ error: 'Job chưa có bài viết nháp để phê duyệt.' });
      return;
    }

    const overrideReason =
      typeof req.body?.override_reason === 'string' ? req.body.override_reason.trim() : '';
    if (!job.ymyl_check_passed && overrideReason.length < 8) {
      res.status(409).json({
        error:
          'Bản nháp có cảnh báo YMYL chưa đạt tự động. Cần chỉnh sửa bài hoặc nhập lý do xác nhận của biên tập viên (tối thiểu 8 ký tự).',
        requires_override_reason: true,
        flaggedTerms: job.ymyl_report?.flaggedTerms || [],
      });
      return;
    }

    const article = db.articles.find((a) => a.id === job.generated_article_id);
    if (!article) {
      res.status(404).json({ error: 'Không tìm thấy bài viết nháp tương ứng.' });
      return;
    }

    const nowIso = new Date().toISOString();
    article.status = 'published';
    article.published_at = nowIso;
    article.updated_at = nowIso;
    article.reviewed_at = nowIso;
    article.reviewed_by_note = overrideReason
      ? `Ban Biên Tập chualanh.net đã rà soát & xác nhận (${overrideReason})`
      : 'Đã rà soát bởi Ban Biên Tập chualanh.net';
    job.status = 'published';
    job.updated_at = nowIso;

    const seoEntry = db.seoMeta.find((s) => s.entity_slug === article.slug);
    if (seoEntry) {
      seoEntry.is_indexable = true;
      seoEntry.updated_at = nowIso;
    }

    kvPurge(['articles:', 'seo:']);
    logAudit(
      overrideReason ? 'AI_JOB_APPROVE_OVERRIDE' : 'AI_JOB_APPROVE',
      'article',
      article.id,
      overrideReason
        ? `Xuất bản bài AI "${article.title}" kèm lý do biên tập: ${overrideReason}`
        : `Xuất bản 1 chạm bài AI "${article.title}"`
    );
    res.json({ job, article });
  };
  app.post('/api/ai/jobs/:id/approve', requireAdmin, handleApproveAiJob);
  app.post('/api/admin/ai/jobs/:id/approve', requireAdmin, handleApproveAiJob);

  // ==================== 6. VITE DEV MIDDLEWARE / STATIC PROD WITH SEO + REAL 404 ====================
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.get('*', async (req, res, next) => {
      if (req.originalUrl.startsWith('/api/')) {
        next();
        return;
      }
      try {
        const origin = getRequestOrigin(req);
        const pathname = req.originalUrl.split('?')[0] || '/';
        const resolved = resolveSeoForRoute(origin, pathname, db);
        const rawHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        const finalHtml = injectSeoIntoHtml(transformed, origin, resolved);
        if (resolved.noindex) {
          res.setHeader('X-Robots-Tag', 'noindex, nofollow');
        }
        if (pathname.startsWith('/embed/')) {
          res.setHeader('Content-Security-Policy', 'frame-ancestors *');
        }
        res.status(resolved.status).type('text/html; charset=utf-8').send(finalHtml);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const indexHtmlPath = path.join(distDir, 'index.html');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (req, res) => {
      const origin = getRequestOrigin(req);
      const pathname = req.originalUrl.split('?')[0] || '/';
      const resolved = resolveSeoForRoute(origin, pathname, db);
      const rawHtml = fs.readFileSync(indexHtmlPath, 'utf-8');
      const finalHtml = injectSeoIntoHtml(rawHtml, origin, resolved);
      if (resolved.noindex) {
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      }
      if (pathname.startsWith('/embed/')) {
        res.setHeader('Content-Security-Policy', 'frame-ancestors *');
      }
      res.status(resolved.status).type('text/html; charset=utf-8').send(finalHtml);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[chualanh.net] Server running on http://0.0.0.0:${PORT}`);
  });
}

bootstrap();
