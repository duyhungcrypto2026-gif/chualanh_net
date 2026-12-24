import type { Env } from '../../shared/env';
import { jsonResponse } from '../../shared/http';
import type { ContentWorkerEnv, QueueInputItem } from '../../../workers/content-worker/src/types';
import {
  clampDailyLimit,
  getIctDateString,
  normalizeRiskLevel,
  resolveCategoryMapping,
} from '../../../workers/content-worker/src/schemaMap';
import {
  approveArticleBySlug,
  runContentFactoryCycle,
} from '../../../workers/content-worker/src/pipeline';

/**
 * Adapts main chualanh-net Worker Env (DB, KV, R2, AI) into ContentWorkerEnv
 * so the automated Content Factory runs seamlessly inside chualanh-net as well
 * as in the standalone workers/content-worker deployment.
 */
export function adaptMainEnvToContentWorker(env: Env): ContentWorkerEnv {
  return {
    DB: env.DB,
    MEDIA_BUCKET: env.R2,
    CACHE_KV: env.KV,
    AI: env.AI,
    DAILY_ARTICLE_LIMIT: env.DAILY_ARTICLE_LIMIT || env.AI_DAILY_QUOTA_LIMIT || '3',
    PUBLISH_MODE: env.PUBLISH_MODE || 'pending_review',
    GEMINI_MODEL: env.GEMINI_MODEL || 'gemini-2.5-flash',
    IMAGE_PROVIDER: env.IMAGE_PROVIDER || 'workers_ai',
    R2_PUBLIC_URL: env.R2_PUBLIC_URL || 'https://media.chualanh.net',
    SITE_URL: env.SITE_URL || 'https://chualanh.net',
    GEMINI_API_KEY: env.GEMINI_API_KEY,
    ADMIN_API_SECRET: env.ADMIN_TOKEN,
    TELEGRAM_BOT_TOKEN: env.TELEGRAM_BOT_TOKEN,
    TELEGRAM_CHAT_ID: env.TELEGRAM_CHAT_ID,
  };
}

async function getContentFactoryStatusPayload(env: Env) {
  const runDateIct = getIctDateString();
  const dailyLimit = clampDailyLimit(env.DAILY_ARTICLE_LIMIT || env.AI_DAILY_QUOTA_LIMIT);

  let tablesReady = true;
  let usedToday = 0;
  const queueSummary: Record<string, number> = {
    queued: 0,
    processing: 0,
    done: 0,
    failed: 0,
    skipped: 0,
  };
  let queueItems: Array<Record<string, unknown>> = [];
  let recentRuns: Array<Record<string, unknown>> = [];

  try {
    const [todayRow, summaryRows, queueRows, runRows] = await Promise.all([
      env.DB.prepare(
        "SELECT COUNT(*) AS cnt FROM content_worker_runs WHERE run_date_ict = ? AND status = 'success'"
      )
        .bind(runDateIct)
        .first<{ cnt: number }>(),
      env.DB.prepare('SELECT status, COUNT(*) AS cnt FROM content_queue GROUP BY status').all<{
        status: string;
        cnt: number;
      }>(),
      env.DB.prepare(
        'SELECT id, topic_title, category_slug, category_id, target_keywords, risk_level, priority, status, source, article_slug, error_message, created_at FROM content_queue ORDER BY CASE status WHEN \'queued\' THEN 0 WHEN \'processing\' THEN 1 ELSE 2 END, priority ASC, created_at DESC LIMIT 30'
      ).all<Record<string, unknown>>(),
      env.DB.prepare(
        'SELECT id, run_date_ict, trigger_source, queue_id, article_slug, status, publish_status, word_count, blocker_count, warning_count, image_provider, duration_ms, error_message, created_at FROM content_worker_runs ORDER BY created_at DESC LIMIT 12'
      ).all<Record<string, unknown>>(),
    ]);
    usedToday = Number(todayRow?.cnt || 0);
    for (const row of summaryRows.results || []) {
      queueSummary[row.status] = Number(row.cnt || 0);
    }
    queueItems = queueRows.results || [];
    recentRuns = runRows.results || [];
  } catch {
    tablesReady = false;
  }

  const reviewRows = await env.DB.prepare(
    "SELECT id, slug, title, category_id, status, reading_time_min, cta_slug, health_sensitive, reviewed_by_note, updated_at FROM articles WHERE status IN ('review', 'draft') ORDER BY updated_at DESC LIMIT 30"
  )
    .all<Record<string, unknown>>()
    .catch(() => ({ results: [] as Array<Record<string, unknown>> }));

  const publishedCountRow = await env.DB.prepare(
    "SELECT COUNT(*) AS cnt FROM articles WHERE status = 'published'"
  )
    .first<{ cnt: number }>()
    .catch(() => ({ cnt: 0 }));

  return {
    ok: true,
    tablesReady,
    geminiConfigured: Boolean(env.GEMINI_API_KEY?.trim()),
    workersAiBound: Boolean(env.AI),
    publishedArticlesCount: Number(publishedCountRow?.cnt || 0),
    runDateIct,
    quota: {
      usedToday,
      dailyLimit,
      remainingToday: Math.max(0, dailyLimit - usedToday),
    },
    config: {
      publishMode: env.PUBLISH_MODE === 'auto_publish' ? 'auto_publish' : 'pending_review',
      geminiModel: env.GEMINI_MODEL || 'gemini-2.5-flash',
      imageProvider: env.IMAGE_PROVIDER === 'gemini_imagen' ? 'gemini_imagen' : 'workers_ai',
      cronsIct: ['08:00', '12:00', '16:00'],
    },
    queueSummary,
    queueItems,
    pendingReviewArticles: reviewRows.results || [],
    recentRuns,
  };
}

/**
 * Handles /api/admin/content-factory/* routes (caller has already verified Admin Bearer token).
 * Returns null if the pathname does not match.
 */
export async function handleAdminContentFactoryRoute(
  request: Request,
  pathname: string,
  env: Env,
  cors: Record<string, string>
): Promise<Response | null> {
  if (!pathname.startsWith('/api/admin/content-factory')) {
    return null;
  }

  if (pathname === '/api/admin/content-factory/status' && request.method === 'GET') {
    const data = await getContentFactoryStatusPayload(env);
    return jsonResponse(data, 200, cors);
  }

  if (pathname === '/api/admin/content-factory/queue' && request.method === 'POST') {
    let body: { items?: QueueInputItem[] };
    try {
      body = (await request.json()) as { items?: QueueInputItem[] };
    } catch {
      return jsonResponse({ ok: false, error: 'Payload JSON không hợp lệ.' }, 400, cors);
    }

    const items = Array.isArray(body.items) ? body.items : [];
    if (items.length === 0 || items.length > 50) {
      return jsonResponse(
        { ok: false, error: 'Cần gửi từ 1 đến 50 chủ đề trong trường items.' },
        400,
        cors
      );
    }

    const statements: D1PreparedStatement[] = [];
    const inserted: Array<{ id: string; topic_title: string; category_id: string }> = [];
    const errors: string[] = [];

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
      const id = `q-adm-${crypto.randomUUID().slice(0, 10)}`;
      const riskLevel = normalizeRiskLevel(item.risk_level);
      const priority = Number.isFinite(Number(item.priority))
        ? Math.max(1, Math.min(999, Math.round(Number(item.priority))))
        : 50;
      const keywords = String(item.target_keywords || '').trim().slice(0, 300);

      statements.push(
        env.DB.prepare(
          "INSERT INTO content_queue (id, topic_title, category_slug, category_id, target_keywords, risk_level, priority, status, source) VALUES (?, ?, ?, ?, ?, ?, ?, 'queued', 'manual')"
        ).bind(id, title, cat.specSlug, cat.categoryId, keywords, riskLevel, priority)
      );
      inserted.push({ id, topic_title: title, category_id: cat.categoryId });
    }

    if (statements.length === 0) {
      return jsonResponse({ ok: false, error: errors[0] || 'Không có mục hợp lệ.', errors }, 400, cors);
    }

    await env.DB.batch(statements);
    return jsonResponse({ ok: true, insertedCount: inserted.length, inserted, errors }, 201, cors);
  }

  if (pathname === '/api/admin/content-factory/trigger' && request.method === 'POST') {
    if (!env.GEMINI_API_KEY?.trim()) {
      return jsonResponse(
        {
          ok: false,
          error:
            'Chưa cấu hình Secret GEMINI_API_KEY trên Cloudflare Worker. Hãy cài bằng lệnh: npx wrangler secret put GEMINI_API_KEY',
        },
        503,
        cors
      );
    }
    const outcome = await runContentFactoryCycle(adaptMainEnvToContentWorker(env), 'manual');
    const status = outcome.ok ? 200 : outcome.status === 'skipped_locked' ? 409 : 500;
    return jsonResponse(outcome, status, cors);
  }

  if (pathname.startsWith('/api/admin/content-factory/approve/') && request.method === 'POST') {
    const rawSlug = decodeURIComponent(
      pathname.slice('/api/admin/content-factory/approve/'.length)
    ).trim();
    if (!/^[a-z0-9-]+$/i.test(rawSlug)) {
      return jsonResponse({ ok: false, error: 'Slug bài viết không hợp lệ.' }, 400, cors);
    }
    const result = await approveArticleBySlug(adaptMainEnvToContentWorker(env), rawSlug);
    return jsonResponse(result, result.status, cors);
  }

  return jsonResponse({ ok: false, error: 'Route Content Factory không tồn tại.' }, 404, cors);
}
