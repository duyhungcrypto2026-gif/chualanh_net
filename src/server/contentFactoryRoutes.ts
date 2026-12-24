import crypto from 'node:crypto';
import type express from 'express';
import type { SeedDatabaseState } from '../data/seedData.ts';
import { removeVietnameseAccents, slugifyVietnamese } from '../shared/http.ts';
import type { Article } from '../shared/types.ts';
import {
  clampDailyLimit,
  getIctDateString,
  normalizeRiskLevel,
  resolveCategoryMapping,
} from '../../workers/content-worker/src/schemaMap.ts';
import {
  assembleFinalArticleHtml,
  auditArticle,
} from '../../workers/content-worker/src/ymylAudit.ts';
import { generateGroundedArticle } from '../../workers/content-worker/src/geminiClient.ts';
import type {
  ContentWorkerEnv,
  QueueInputItem,
  QueueItemRow,
} from '../../workers/content-worker/src/types.ts';

interface LocalWorkerRun {
  id: string;
  run_date_ict: string;
  trigger_source: 'cron' | 'manual';
  queue_id: string | null;
  article_slug: string | null;
  status: 'success' | 'skipped_quota' | 'skipped_locked' | 'failed';
  publish_status: string | null;
  word_count: number;
  blocker_count: number;
  warning_count: number;
  image_provider: string | null;
  duration_ms: number;
  error_message: string | null;
  created_at: string;
}

const INITIAL_WAVE3_QUEUE: QueueItemRow[] = [
  {
    id: 'q-w3-01',
    topic_title:
      'Nguyên lý tự cân bằng nội môi (Homeostasis): Cơ thể tự điều chỉnh đường huyết, thân nhiệt và giấc ngủ thế nào?',
    category_slug: 'chua-lanh-tu-nhien',
    category_id: 'cat-triet-ly',
    target_keywords: 'can bang noi moi, homeostasis, tu phuc hoi co the, loi song thuan tu nhien',
    risk_level: 'moderate_ymyl',
    priority: 10,
    status: 'queued',
    source: 'seed_wave3',
    article_slug: null,
    error_message: null,
    created_at: '2026-12-24T01:00:00Z',
    updated_at: '2026-12-24T01:00:00Z',
  },
  {
    id: 'q-w3-02',
    topic_title:
      'Cách chuyển sang bữa sáng ấm bụng ít đường tinh luyện trong 14 ngày không bị mệt hay hạ đường huyết',
    category_slug: 'thuc-duong-hien-dai',
    category_id: 'cat-thuc-duong',
    target_keywords: 'bua sang am bung, thuc duong hien dai, giam duong tinh luyen, cau 5',
    risk_level: 'moderate_ymyl',
    priority: 20,
    status: 'queued',
    source: 'seed_wave3',
    article_slug: null,
    error_message: null,
    created_at: '2026-12-24T01:00:00Z',
    updated_at: '2026-12-24T01:00:00Z',
  },
  {
    id: 'q-w3-03',
    topic_title:
      'Kỹ thuật ngâm, nấu và phối đậu đỗ nguyên hạt giúp giảm đầy hơi và tăng hấp thu khoáng chất',
    category_slug: 'thuc-pham-quan-binh',
    category_id: 'cat-thuc-pham',
    target_keywords: 'ngam dau giam day hoi, phytic acid, thuc pham quan binh, dam thuc vat',
    risk_level: 'low',
    priority: 30,
    status: 'queued',
    source: 'seed_wave3',
    article_slug: null,
    error_message: null,
    created_at: '2026-12-24T01:00:00Z',
    updated_at: '2026-12-24T01:00:00Z',
  },
  {
    id: 'q-w3-04',
    topic_title:
      'Ánh sáng buổi sáng sớm và đồng hồ sinh học trung tâm (SCN): 15 phút đầu ngày định hình giấc ngủ đêm',
    category_slug: 'loi-song-sinh-hoc',
    category_id: 'cat-nhip-sinh-hoc',
    target_keywords: 'anh sang buoi sang, nhip sinh hoc scn, melatonin, ngu gio vang',
    risk_level: 'low',
    priority: 40,
    status: 'queued',
    source: 'seed_wave3',
    article_slug: null,
    error_message: null,
    created_at: '2026-12-24T01:00:00Z',
    updated_at: '2026-12-24T01:00:00Z',
  },
  {
    id: 'q-w3-05',
    topic_title:
      'Gan nhiễm mỡ không do rượu (MASLD): Điều chỉnh bữa cơm, vận động sau ăn và ranh giới theo dõi men gan',
    category_slug: 'benh-ly-tham-khao',
    category_id: 'cat-benh-ly',
    target_keywords: 'gan nhiem mo masld, loi song bao ve gan, chi so men gan, ymyl',
    risk_level: 'moderate_ymyl',
    priority: 50,
    status: 'queued',
    source: 'seed_wave3',
    article_slug: null,
    error_message: null,
    created_at: '2026-12-24T01:00:00Z',
    updated_at: '2026-12-24T01:00:00Z',
  },
  {
    id: 'q-w3-06',
    topic_title:
      'Cảnh báo độc tính cây Ma hoàng (Ephedra) và thảo mộc giảm cân chứa Ephedrine: Nguy cơ đột quỵ và rối loạn nhịp tim',
    category_slug: 'duoc-thao-uc',
    category_id: 'cat-duoc-thao',
    target_keywords: 'canh bao ma hoang ephedra, ephedrine doc tinh tim mach, an toan thao moc tga',
    risk_level: 'high_toxicity_risk',
    priority: 60,
    status: 'queued',
    source: 'seed_wave3',
    article_slug: null,
    error_message: null,
    created_at: '2026-12-24T01:00:00Z',
    updated_at: '2026-12-24T01:00:00Z',
  },
];

export function registerContentFactoryRoutes(params: {
  app: express.Express;
  db: SeedDatabaseState;
  requireAdmin: express.RequestHandler;
  kvPurge: (prefixes: string[]) => void;
  logAudit: (action: string, entityType: string, entityId: string, summary: string) => void;
}) {
  const { app, db, requireAdmin, kvPurge, logAudit } = params;
  const queue: QueueItemRow[] = INITIAL_WAVE3_QUEUE.map((q) => ({ ...q }));
  const runs: LocalWorkerRun[] = [];

  app.get('/api/admin/content-factory/status', requireAdmin, (_req, res) => {
    const runDateIct = getIctDateString();
    const dailyLimit = clampDailyLimit(process.env.DAILY_ARTICLE_LIMIT);
    const usedToday = runs.filter(
      (r) => r.run_date_ict === runDateIct && r.status === 'success'
    ).length;

    const queueSummary: Record<string, number> = {
      queued: 0,
      processing: 0,
      done: 0,
      failed: 0,
      skipped: 0,
    };
    for (const q of queue) {
      queueSummary[q.status] = (queueSummary[q.status] || 0) + 1;
    }

    const pendingReviewArticles = db.articles
      .filter((a) => a.status === 'review' || a.status === 'draft')
      .map((a) => ({
        id: a.id,
        slug: a.slug,
        title: a.title,
        category_id: a.category_id,
        status: a.status,
        reading_time_min: a.reading_time_min,
        cta_slug: a.cta_slug,
        health_sensitive: a.health_sensitive ? 1 : 0,
        reviewed_by_note: a.reviewed_by_note || '',
        updated_at: a.updated_at || a.published_at,
      }));

    res.json({
      ok: true,
      tablesReady: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      workersAiBound: false,
      publishedArticlesCount: db.articles.filter((a) => a.status === 'published').length,
      runDateIct,
      quota: {
        usedToday,
        dailyLimit,
        remainingToday: Math.max(0, dailyLimit - usedToday),
      },
      config: {
        publishMode: process.env.PUBLISH_MODE === 'auto_publish' ? 'auto_publish' : 'pending_review',
        geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
        imageProvider: process.env.IMAGE_PROVIDER === 'gemini_imagen' ? 'gemini_imagen' : 'workers_ai',
        cronsIct: ['08:00', '12:00', '16:00'],
      },
      queueSummary,
      queueItems: [...queue].sort((a, b) => a.priority - b.priority),
      pendingReviewArticles,
      recentRuns: runs.slice(0, 12),
    });
  });

  app.post('/api/admin/content-factory/queue', requireAdmin, (req, res) => {
    const body = (req.body || {}) as { items?: QueueInputItem[] };
    const items = Array.isArray(body.items) ? body.items : [];
    if (items.length === 0 || items.length > 50) {
      res.status(400).json({ ok: false, error: 'Cần gửi từ 1 đến 50 chủ đề trong trường items.' });
      return;
    }

    const inserted: Array<{ id: string; topic_title: string; category_id: string }> = [];
    const errors: string[] = [];
    const nowIso = new Date().toISOString();

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const title = String(item?.topic_title || '').trim();
      if (title.length < 10 || title.length > 220) {
        errors.push(`Mục #${i + 1}: Tiêu đề chủ đề phải dài 10–220 ký tự.`);
        continue;
      }
      const cat = resolveCategoryMapping(String(item?.category_slug || ''));
      if (!cat) {
        errors.push(`Mục #${i + 1}: Trụ cột "${item?.category_slug || ''}" không hợp lệ.`);
        continue;
      }
      const row: QueueItemRow = {
        id: `q-adm-${crypto.randomUUID().slice(0, 8)}`,
        topic_title: title,
        category_slug: cat.specSlug,
        category_id: cat.categoryId,
        target_keywords: String(item.target_keywords || '').trim().slice(0, 300),
        risk_level: normalizeRiskLevel(item.risk_level),
        priority: Number.isFinite(Number(item.priority))
          ? Math.max(1, Math.min(999, Math.round(Number(item.priority))))
          : 50,
        status: 'queued',
        source: 'manual',
        article_slug: null,
        error_message: null,
        created_at: nowIso,
        updated_at: nowIso,
      };
      queue.push(row);
      inserted.push({ id: row.id, topic_title: row.topic_title, category_id: row.category_id });
    }

    if (inserted.length === 0) {
      res.status(400).json({ ok: false, error: errors[0] || 'Không có mục hợp lệ.', errors });
      return;
    }

    logAudit('CONTENT_FACTORY_ENQUEUE', 'content_queue', inserted[0].id, `Thêm ${inserted.length} chủ đề vào hàng đợi`);
    res.status(201).json({ ok: true, insertedCount: inserted.length, inserted, errors });
  });

  app.post('/api/admin/content-factory/trigger', requireAdmin, async (_req, res) => {
    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      res.status(503).json({
        ok: false,
        error:
          'Chưa cấu hình GEMINI_API_KEY trên server hiện tại. Trên Cloudflare, chạy: npx wrangler secret put GEMINI_API_KEY',
      });
      return;
    }

    const startedAt = Date.now();
    const runDateIct = getIctDateString();
    const dailyLimit = clampDailyLimit(process.env.DAILY_ARTICLE_LIMIT);
    const usedToday = runs.filter(
      (r) => r.run_date_ict === runDateIct && r.status === 'success'
    ).length;
    if (usedToday >= dailyLimit) {
      res.json({
        ok: true,
        status: 'skipped_quota',
        runId: `run-${crypto.randomUUID().slice(0, 8)}`,
        runDateIct,
        reason: `Đã đủ hạn mức ${usedToday}/${dailyLimit} bài trong ngày ${runDateIct}.`,
        durationMs: Date.now() - startedAt,
      });
      return;
    }

    const nextItem = queue
      .filter((q) => q.status === 'queued')
      .sort((a, b) => a.priority - b.priority)[0];
    if (!nextItem) {
      res.status(400).json({ ok: false, error: 'Hàng đợi hiện đang trống. Hãy thêm chủ đề mới.' });
      return;
    }

    nextItem.status = 'processing';
    const runId = `run-${crypto.randomUUID().slice(0, 10)}`;
    try {
      const cat = resolveCategoryMapping(nextItem.category_slug)!;
      const pseudoEnv = {
        GEMINI_API_KEY: apiKey,
        GEMINI_MODEL: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
      } as unknown as ContentWorkerEnv;

      const payload = await generateGroundedArticle({
        env: pseudoEnv,
        item: nextItem,
        internalLinks: db.articles
          .filter((a) => a.status === 'published')
          .slice(0, 18)
          .map((a) => ({ slug: a.slug, title: a.title, category_id: a.category_id })),
      });

      const slug = slugifyVietnamese(payload.slug || payload.title);
      const finalHtml = assembleFinalArticleHtml({
        payload,
        inlineUrl: '/src/assets/images/foods_whole_grains_1797954989895.webp',
        riskLevel: nextItem.risk_level,
      });
      const audit = auditArticle({ finalHtml, payload, riskLevel: nextItem.risk_level });
      const nowIso = new Date().toISOString();

      const created: Article = {
        id: `art-auto-${slug.slice(0, 48)}`,
        slug,
        title: payload.title || nextItem.topic_title,
        title_unsigned: removeVietnameseAccents(payload.title || nextItem.topic_title),
        category_id: cat.categoryId,
        category_name: cat.label,
        author_name: 'Ban Biên Tập chualanh.net',
        status: 'review',
        excerpt: payload.excerpt || payload.geo_direct_answer,
        geo_direct_answer: payload.geo_direct_answer,
        content_markdown: finalHtml,
        micro_habit_swap: payload.micro_habit_swap,
        reading_time_min: Math.max(6, Math.ceil(audit.wordCount / 220)),
        cover_image_url: '/src/assets/images/hero_macrobiotic_table_1797954987266.webp',
        cta_slug: nextItem.risk_level === 'high_toxicity_risk' ? null : cat.defaultCtaSlug,
        ymyl_verified: audit.ok,
        health_sensitive: cat.defaultHealthSensitive || nextItem.risk_level === 'high_toxicity_risk',
        published_at: nowIso,
        reviewed_by_note: `Chờ Ban Biên Tập duyệt (blockers=${audit.blockers.length}, risk=${nextItem.risk_level})`,
        updated_at: nowIso,
      };

      db.articles.unshift(created);
      nextItem.status = 'done';
      nextItem.article_slug = slug;
      nextItem.updated_at = nowIso;

      const durationMs = Date.now() - startedAt;
      runs.unshift({
        id: runId,
        run_date_ict: runDateIct,
        trigger_source: 'manual',
        queue_id: nextItem.id,
        article_slug: slug,
        status: 'success',
        publish_status: 'review',
        word_count: audit.wordCount,
        blocker_count: audit.blockers.length,
        warning_count: audit.warnings.length,
        image_provider: 'local_preview',
        duration_ms: durationMs,
        error_message: null,
        created_at: nowIso,
      });

      res.json({
        ok: true,
        status: 'success',
        runId,
        runDateIct,
        articleSlug: slug,
        publishStatus: 'review',
        wordCount: audit.wordCount,
        blockers: audit.blockers,
        warnings: audit.warnings,
        durationMs,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      nextItem.status = 'failed';
      nextItem.error_message = msg;
      runs.unshift({
        id: runId,
        run_date_ict: runDateIct,
        trigger_source: 'manual',
        queue_id: nextItem.id,
        article_slug: null,
        status: 'failed',
        publish_status: null,
        word_count: 0,
        blocker_count: 0,
        warning_count: 0,
        image_provider: null,
        duration_ms: Date.now() - startedAt,
        error_message: msg,
        created_at: new Date().toISOString(),
      });
      res.status(500).json({ ok: false, status: 'failed', runId, reason: msg });
    }
  });

  app.post('/api/admin/content-factory/approve/:slug', requireAdmin, (req, res) => {
    const slug = decodeURIComponent(String(req.params.slug || '')).trim();
    const article = db.articles.find((a) => a.slug === slug);
    if (!article) {
      res.status(404).json({ ok: false, error: `Không tìm thấy bài viết "${slug}".` });
      return;
    }
    const nowIso = new Date().toISOString();
    article.status = 'published';
    article.ymyl_verified = true;
    article.published_at = nowIso;
    article.updated_at = nowIso;
    kvPurge(['articles:', 'seo:']);
    logAudit('CONTENT_FACTORY_APPROVE', 'article', article.id, `Duyệt xuất bản "${article.title}"`);
    res.json({
      ok: true,
      message: 'Đã duyệt xuất bản bài viết và xóa cache thành công.',
      article: {
        slug: article.slug,
        title: article.title,
        publishedAt: nowIso,
        url: `/bai-viet/${article.slug}`,
      },
    });
  });
}
