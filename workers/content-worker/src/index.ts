import type { ContentWorkerEnv, QueueInputItem } from './types';
import {
  buildCorsHeaders,
  clampDailyLimit,
  getIctDateString,
  normalizeRiskLevel,
  resolveCategoryMapping,
  verifyBearerSecret,
} from './schemaMap';
import { approveArticleBySlug, runContentFactoryCycle } from './pipeline';

function jsonReply(
  payload: unknown,
  status: number,
  cors: Record<string, string>
): Response {
  return new Response(JSON.stringify(payload, null, 2), {
    status,
    headers: {
      ...cors,
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    },
  });
}

async function handleStatus(env: ContentWorkerEnv, cors: Record<string, string>): Promise<Response> {
  const runDateIct = getIctDateString();
  const dailyLimit = clampDailyLimit(env.DAILY_ARTICLE_LIMIT);

  const [todayCountRow, queueRows, recentRuns] = await Promise.all([
    env.DB.prepare(
      "SELECT COUNT(*) AS cnt FROM content_worker_runs WHERE run_date_ict = ? AND status = 'success'"
    )
      .bind(runDateIct)
      .first<{ cnt: number }>(),
    env.DB.prepare(
      'SELECT status, COUNT(*) AS cnt FROM content_queue GROUP BY status'
    ).all<{ status: string; cnt: number }>(),
    env.DB.prepare(
      'SELECT id, run_date_ict, trigger_source, queue_id, article_slug, status, publish_status, word_count, blocker_count, warning_count, image_provider, duration_ms, error_message, created_at FROM content_worker_runs ORDER BY created_at DESC LIMIT 10'
    ).all<Record<string, unknown>>(),
  ]);

  const queueSummary: Record<string, number> = {
    queued: 0,
    processing: 0,
    done: 0,
    failed: 0,
    skipped: 0,
  };
  for (const row of queueRows.results || []) {
    queueSummary[row.status] = Number(row.cnt || 0);
  }

  return jsonReply(
    {
      ok: true,
      worker: 'chualanh-content-worker',
      runDateIct,
      quota: {
        usedToday: Number(todayCountRow?.cnt || 0),
        dailyLimit,
        remainingToday: Math.max(0, dailyLimit - Number(todayCountRow?.cnt || 0)),
      },
      config: {
        publishMode: env.PUBLISH_MODE === 'auto_publish' ? 'auto_publish' : 'pending_review',
        geminiModel: env.GEMINI_MODEL || 'gemini-2.5-flash',
        imageProvider: env.IMAGE_PROVIDER === 'gemini_imagen' ? 'gemini_imagen' : 'workers_ai',
        siteUrl: env.SITE_URL || 'https://chualanh.net',
      },
      queueSummary,
      recentRuns: recentRuns.results || [],
    },
    200,
    cors
  );
}

async function handleQueueInsert(
  request: Request,
  env: ContentWorkerEnv,
  cors: Record<string, string>
): Promise<Response> {
  let body: { items?: QueueInputItem[] };
  try {
    body = (await request.json()) as { items?: QueueInputItem[] };
  } catch {
    return jsonReply({ ok: false, error: 'Payload JSON không hợp lệ.' }, 400, cors);
  }

  const items = Array.isArray(body.items) ? body.items : [];
  if (items.length === 0 || items.length > 50) {
    return jsonReply(
      { ok: false, error: 'Trường items phải là mảng từ 1 đến 50 chủ đề.' },
      400,
      cors
    );
  }

  const inserted: Array<{ id: string; topic_title: string; category_id: string }> = [];
  const errors: string[] = [];
  const statements: D1PreparedStatement[] = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const title = (item?.topic_title || '').trim();
    if (title.length < 10 || title.length > 220) {
      errors.push(`Mục #${i + 1}: topic_title phải dài từ 10 đến 220 ký tự.`);
      continue;
    }
    const category = resolveCategoryMapping(item?.category_slug || '');
    if (!category) {
      errors.push(`Mục #${i + 1}: category_slug "${item?.category_slug || ''}" không hợp lệ.`);
      continue;
    }
    const id = `q-man-${crypto.randomUUID().slice(0, 10)}`;
    const riskLevel = normalizeRiskLevel(item.risk_level);
    const priority = Number.isFinite(Number(item.priority))
      ? Math.max(1, Math.min(999, Math.round(Number(item.priority))))
      : 50;
    const keywords = String(item.target_keywords || '').trim().slice(0, 300);

    statements.push(
      env.DB.prepare(
        "INSERT INTO content_queue (id, topic_title, category_slug, category_id, target_keywords, risk_level, priority, status, source) VALUES (?, ?, ?, ?, ?, ?, ?, 'queued', 'manual')"
      ).bind(id, title, category.specSlug, category.categoryId, keywords, riskLevel, priority)
    );
    inserted.push({ id, topic_title: title, category_id: category.categoryId });
  }

  if (statements.length === 0) {
    return jsonReply({ ok: false, error: 'Không có mục hợp lệ để thêm vào hàng đợi.', errors }, 400, cors);
  }

  await env.DB.batch(statements);
  return jsonReply(
    {
      ok: true,
      insertedCount: inserted.length,
      inserted,
      errors,
    },
    201,
    cors
  );
}

export default {
  async fetch(request: Request, env: ContentWorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const cors = buildCorsHeaders(request, env);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }

    // Public lightweight health check (no secrets exposed)
    if (request.method === 'GET' && url.pathname === '/health') {
      return jsonReply(
        {
          ok: true,
          worker: 'chualanh-content-worker',
          dateIct: getIctDateString(),
          dailyLimit: clampDailyLimit(env.DAILY_ARTICLE_LIMIT),
        },
        200,
        cors
      );
    }

    // All /api/* management endpoints strictly require Bearer ADMIN_API_SECRET
    if (url.pathname.startsWith('/api/')) {
      const auth = verifyBearerSecret(request, env.ADMIN_API_SECRET);
      if (!auth.ok) {
        return jsonReply({ ok: false, error: auth.message }, auth.status, cors);
      }

      if (request.method === 'GET' && url.pathname === '/api/status') {
        return handleStatus(env, cors);
      }

      if (request.method === 'POST' && url.pathname === '/api/queue') {
        return handleQueueInsert(request, env, cors);
      }

      if (request.method === 'POST' && url.pathname === '/api/trigger') {
        const outcome = await runContentFactoryCycle(env, 'manual');
        const httpStatus = outcome.ok ? 200 : outcome.status === 'skipped_locked' ? 409 : 500;
        return jsonReply(outcome, httpStatus, cors);
      }

      const approveMatch = url.pathname.match(/^\/api\/approve\/([a-z0-9-]+)$/i);
      if (request.method === 'POST' && approveMatch) {
        const result = await approveArticleBySlug(env, decodeURIComponent(approveMatch[1]));
        return jsonReply(result, result.status, cors);
      }
    }

    return jsonReply({ ok: false, error: 'Endpoint không tồn tại.' }, 404, cors);
  },

  async scheduled(
    _controller: ScheduledController,
    env: ContentWorkerEnv,
    ctx: ExecutionContext
  ): Promise<void> {
    ctx.waitUntil(runContentFactoryCycle(env, 'cron'));
  },
};
