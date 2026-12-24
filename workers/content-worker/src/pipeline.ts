import type {
  ArticleStatus,
  ContentWorkerEnv,
  InternalLinkCandidate,
  PublishMode,
  QueueItemRow,
  WorkerRunOutcome,
} from './types';
import {
  clampDailyLimit,
  getIctDateString,
  listAllCategories,
  normalizeRiskLevel,
  purgeCaches,
  removeVietnameseAccents,
  resolveCategoryMapping,
  slugifyVietnamese,
} from './schemaMap';
import { assembleFinalArticleHtml, auditArticle, stripHtmlToWords } from './ymylAudit';
import {
  generateAndUploadArticleImages,
  generateAutoIdeationTopic,
  generateGroundedArticle,
} from './geminiClient';

const LOCK_KEY = 'lock:content-worker:active';
const LOCK_TTL_SEC = 300;

async function sendTelegramNotice(env: ContentWorkerEnv, message: string): Promise<void> {
  const token = (env.TELEGRAM_BOT_TOKEN || '').trim();
  const chatId = (env.TELEGRAM_CHAT_ID || '').trim();
  if (!token || !chatId) return;
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        disable_web_page_preview: true,
      }),
    });
  } catch {
    // Non-blocking notification failure
  }
}

async function ensureUniqueSlugInD1(env: ContentWorkerEnv, baseSlug: string): Promise<string> {
  const clean = slugifyVietnamese(baseSlug) || `bai-viet-${Date.now()}`;
  const existing = await env.DB.prepare('SELECT slug FROM articles WHERE slug = ? OR slug LIKE ?')
    .bind(clean, `${clean}-%`)
    .all<{ slug: string }>();
  const taken = new Set((existing.results || []).map((r) => r.slug.toLowerCase()));
  if (!taken.has(clean)) return clean;
  let n = 2;
  while (taken.has(`${clean}-${n}`)) n++;
  return `${clean}-${n}`;
}

async function pickOrIdeateQueueItem(env: ContentWorkerEnv): Promise<QueueItemRow> {
  const queued = await env.DB.prepare(
    "SELECT id, topic_title, category_slug, category_id, target_keywords, risk_level, priority, status, source, article_slug, error_message, created_at, updated_at FROM content_queue WHERE status = 'queued' ORDER BY priority ASC, created_at ASC LIMIT 1"
  ).first<QueueItemRow>();

  if (queued) {
    await env.DB.prepare(
      "UPDATE content_queue SET status = 'processing', updated_at = datetime('now') WHERE id = ?"
    )
      .bind(queued.id)
      .run();
    return queued;
  }

  // Queue empty -> Auto-Ideation grounded against latest 100 articles
  const recent = await env.DB.prepare(
    'SELECT title FROM articles ORDER BY created_at DESC LIMIT 100'
  ).all<{ title: string }>();
  const existingTitles = (recent.results || []).map((r) => r.title);

  const ideated = await generateAutoIdeationTopic({ env, existingTitles });
  const mapped = resolveCategoryMapping(ideated.category_slug) || listAllCategories()[1];
  const id = `q-auto-${crypto.randomUUID().slice(0, 8)}`;
  const nowIso = new Date().toISOString();

  await env.DB.prepare(
    "INSERT INTO content_queue (id, topic_title, category_slug, category_id, target_keywords, risk_level, priority, status, source, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'processing', 'auto_ideation', ?, ?)"
  )
    .bind(
      id,
      ideated.topic_title,
      mapped.specSlug,
      mapped.categoryId,
      ideated.target_keywords,
      normalizeRiskLevel(ideated.risk_level),
      50,
      nowIso,
      nowIso
    )
    .run();

  return {
    id,
    topic_title: ideated.topic_title,
    category_slug: mapped.specSlug,
    category_id: mapped.categoryId,
    target_keywords: ideated.target_keywords,
    risk_level: normalizeRiskLevel(ideated.risk_level),
    priority: 50,
    status: 'processing',
    source: 'auto_ideation',
    article_slug: null,
    error_message: null,
    created_at: nowIso,
    updated_at: nowIso,
  };
}

export async function runContentFactoryCycle(
  env: ContentWorkerEnv,
  triggerSource: 'cron' | 'manual'
): Promise<WorkerRunOutcome> {
  const startedAt = Date.now();
  const runId = `run-${crypto.randomUUID().slice(0, 12)}`;
  const runDateIct = getIctDateString();
  const dailyLimit = clampDailyLimit(env.DAILY_ARTICLE_LIMIT);
  const publishMode: PublishMode =
    env.PUBLISH_MODE === 'auto_publish' ? 'auto_publish' : 'pending_review';

  // Step 1: KV distributed lock to prevent overlapping executions
  const existingLock = await env.CACHE_KV.get(LOCK_KEY);
  if (existingLock) {
    const durationMs = Date.now() - startedAt;
    await env.DB.prepare(
      "INSERT INTO content_worker_runs (id, run_date_ict, trigger_source, status, error_message, duration_ms) VALUES (?, ?, ?, 'skipped_locked', ?, ?)"
    )
      .bind(runId, runDateIct, triggerSource, `Đang có tiến trình khác chạy (${existingLock}).`, durationMs)
      .run();
    return {
      ok: false,
      status: 'skipped_locked',
      runId,
      runDateIct,
      reason: 'Worker đang bận xử lý bài viết khác (KV lock đang hoạt động).',
      durationMs,
    };
  }

  await env.CACHE_KV.put(LOCK_KEY, runId, { expirationTtl: LOCK_TTL_SEC });
  let activeQueueId: string | null = null;

  try {
    // Step 2: Check daily ICT quota
    const quotaRow = await env.DB.prepare(
      "SELECT COUNT(*) AS cnt FROM content_worker_runs WHERE run_date_ict = ? AND status = 'success'"
    )
      .bind(runDateIct)
      .first<{ cnt: number }>();
    const doneToday = Number(quotaRow?.cnt || 0);
    if (doneToday >= dailyLimit) {
      const durationMs = Date.now() - startedAt;
      await env.DB.prepare(
        "INSERT INTO content_worker_runs (id, run_date_ict, trigger_source, status, error_message, duration_ms) VALUES (?, ?, ?, 'skipped_quota', ?, ?)"
      )
        .bind(
          runId,
          runDateIct,
          triggerSource,
          `Đã đạt hạn mức ${doneToday}/${dailyLimit} bài ngày ${runDateIct} (ICT).`,
          durationMs
        )
        .run();
      return {
        ok: true,
        status: 'skipped_quota',
        runId,
        runDateIct,
        reason: `Đã đủ hạn mức ${doneToday}/${dailyLimit} bài trong ngày ${runDateIct}.`,
        durationMs,
      };
    }

    // Step 3: Pick queued topic or auto-ideate
    const queueItem = await pickOrIdeateQueueItem(env);
    activeQueueId = queueItem.id;
    const category = resolveCategoryMapping(queueItem.category_slug) || listAllCategories()[1];

    // Step 4: Load 18 recent published articles for internal link context
    const linkRows = await env.DB.prepare(
      "SELECT slug, title, category_id FROM articles WHERE status = 'published' ORDER BY published_at DESC LIMIT 18"
    ).all<InternalLinkCandidate>();
    const internalLinks = linkRows.results || [];

    // Step 5: Generate grounded 10-block article with Gemini + Google Search
    const payload = await generateGroundedArticle({
      env,
      item: queueItem,
      internalLinks,
    });

    const uniqueSlug = await ensureUniqueSlugInD1(env, payload.slug || payload.title);

    // Step 6: Generate & upload cover + inline images to R2 with SHA-256
    const { cover, inline, provider } = await generateAndUploadArticleImages({
      env,
      articleSlug: uniqueSlug,
      coverPrompt: payload.cover_image_prompt || payload.title,
      coverAlt: payload.cover_image_alt || payload.title,
      inlinePrompt: payload.inline_image_prompt || payload.title,
      inlineAlt: payload.inline_image_alt || payload.title,
    });

    // Step 7: Assemble HTML & execute mandatory YMYL 10-block Audit Gate
    const finalHtml = assembleFinalArticleHtml({
      payload,
      inlineUrl: inline.publicUrl,
      riskLevel: queueItem.risk_level,
    });
    const audit = auditArticle({
      finalHtml,
      payload,
      riskLevel: queueItem.risk_level,
    });

    // Determine final publish status: high_toxicity_risk or any blocker ALWAYS forces 'review'
    let publishStatus: ArticleStatus = 'review';
    if (
      publishMode === 'auto_publish' &&
      audit.ok &&
      queueItem.risk_level !== 'high_toxicity_risk'
    ) {
      publishStatus = 'published';
    }

    const nowIso = new Date().toISOString();
    const articleId = `art-auto-${uniqueSlug.slice(0, 48)}`;
    const titleUnsigned = removeVietnameseAccents(payload.title || queueItem.topic_title);
    const bodyUnsigned = removeVietnameseAccents(
      `${payload.title} ${payload.excerpt} ${finalHtml.replace(/<[^>]+>/g, ' ')}`
    ).slice(0, 12000);
    const healthSensitive =
      category.defaultHealthSensitive || queueItem.risk_level === 'high_toxicity_risk' ? 1 : 0;
    const safeCtaSlug =
      queueItem.risk_level === 'high_toxicity_risk' ? null : category.defaultCtaSlug;
    const microHabitJson = JSON.stringify({
      before: payload.micro_habit_swap?.before || 'Thói quen cũ thiếu ổn định nhịp sinh học',
      after: payload.micro_habit_swap?.after || 'Điều chỉnh 1 bước nhỏ nhẹ nhàng mỗi ngày trong 7 ngày',
      impact: payload.micro_habit_swap?.impact || 'Hỗ trợ tiêu hóa êm ái và giấc ngủ sâu hơn',
      timeNeeded: payload.micro_habit_swap?.timeNeeded || '7 ngày',
    });
    const readingTimeMin = Math.max(
      6,
      Math.min(25, Number(payload.reading_time_min) || Math.ceil(audit.wordCount / 220))
    );
    const reviewNote =
      publishStatus === 'published'
        ? `Ban Biên Tập chualanh.net — Tự động kiểm định YMYL 10 khối (${category.editorialTeamSlug})`
        : `Chờ Ban Biên Tập duyệt (${category.editorialTeamSlug}; blockers=${audit.blockers.length}, risk=${queueItem.risk_level})`;
    const durationMs = Date.now() - startedAt;

    // Step 8: Atomic D1 batch write across articles, r2_media_assets, media_usage_log, seo_geo_metadata, queue, runs
    const statements: D1PreparedStatement[] = [
      env.DB.prepare(
        'INSERT OR REPLACE INTO articles (id, slug, title, title_unsigned, category_id, author_id, status, excerpt, geo_direct_answer, content_markdown, micro_habit_swap_json, reading_time_min, cover_image_url, cta_slug, ymyl_verified, health_sensitive, published_at, reviewed_by_note, source_ku_codes_json, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      ).bind(
        articleId,
        uniqueSlug,
        payload.title || queueItem.topic_title,
        titleUnsigned,
        category.categoryId,
        category.authorId,
        publishStatus,
        payload.excerpt || payload.geo_direct_answer,
        payload.geo_direct_answer,
        finalHtml,
        microHabitJson,
        readingTimeMin,
        cover.publicUrl,
        safeCtaSlug,
        audit.ok ? 1 : 0,
        healthSensitive,
        publishStatus === 'published' ? nowIso : null,
        reviewNote,
        JSON.stringify((payload.references || []).map((r) => r.source).slice(0, 6)),
        nowIso
      ),
      env.DB.prepare(
        'INSERT OR REPLACE INTO r2_media_assets (id, object_key, public_url, entity_type, mime_type, size_bytes, alt_text, content_hash, width, height, uploaded_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      ).bind(
        cover.assetId,
        cover.objectKey,
        cover.publicUrl,
        'article',
        cover.mimeType,
        cover.sizeBytes,
        cover.altText,
        cover.sha256,
        cover.width,
        cover.height,
        nowIso
      ),
      env.DB.prepare(
        'INSERT OR REPLACE INTO r2_media_assets (id, object_key, public_url, entity_type, mime_type, size_bytes, alt_text, content_hash, width, height, uploaded_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      ).bind(
        inline.assetId,
        inline.objectKey,
        inline.publicUrl,
        'article',
        inline.mimeType,
        inline.sizeBytes,
        inline.altText,
        inline.sha256,
        inline.width,
        inline.height,
        nowIso
      ),
      env.DB.prepare(
        "INSERT OR IGNORE INTO media_usage_log (asset_id, r2_key, entity_type, entity_id, role) VALUES (?, ?, 'article', ?, 'cover')"
      ).bind(cover.assetId, cover.objectKey, articleId),
      env.DB.prepare(
        "INSERT OR IGNORE INTO media_usage_log (asset_id, r2_key, entity_type, entity_id, role) VALUES (?, ?, 'article', ?, 'inline')"
      ).bind(inline.assetId, inline.objectKey, articleId),
      env.DB.prepare(
        'INSERT OR REPLACE INTO seo_geo_metadata (id, entity_type, entity_slug, route_path, meta_title, meta_description, geo_direct_answer, schema_type, faq_json, llms_txt_priority, is_indexable, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      ).bind(
        `seo-auto-${uniqueSlug.slice(0, 48)}`,
        'article',
        uniqueSlug,
        `/bai-viet/${uniqueSlug}`,
        (payload.meta_title || payload.title).slice(0, 65),
        (payload.meta_description || payload.excerpt).slice(0, 155),
        payload.geo_direct_answer,
        'Article',
        JSON.stringify((payload.faq || []).slice(0, 8)),
        86,
        1,
        nowIso
      ),
      env.DB.prepare(
        "UPDATE content_queue SET status = 'done', article_slug = ?, error_message = NULL, updated_at = ? WHERE id = ?"
      ).bind(uniqueSlug, nowIso, queueItem.id),
      env.DB.prepare(
        "INSERT INTO content_worker_runs (id, run_date_ict, trigger_source, queue_id, article_slug, status, publish_status, word_count, blocker_count, warning_count, audit_summary_json, image_provider, duration_ms) VALUES (?, ?, ?, ?, ?, 'success', ?, ?, ?, ?, ?, ?, ?)"
      ).bind(
        runId,
        runDateIct,
        triggerSource,
        queueItem.id,
        uniqueSlug,
        publishStatus,
        audit.wordCount,
        audit.blockers.length,
        audit.warnings.length,
        JSON.stringify(audit),
        provider,
        durationMs
      ),
    ];

    if (publishStatus === 'published') {
      statements.push(
        env.DB.prepare('DELETE FROM search_index_fts WHERE entity_id = ?').bind(articleId),
        env.DB.prepare(
          "INSERT INTO search_index_fts (entity_id, entity_type, slug, title, title_unsigned, excerpt, body_unsigned) VALUES (?, 'article', ?, ?, ?, ?, ?)"
        ).bind(
          articleId,
          uniqueSlug,
          payload.title || queueItem.topic_title,
          titleUnsigned,
          payload.excerpt || payload.geo_direct_answer,
          bodyUnsigned
        )
      );
    }

    await env.DB.batch(statements);

    if (publishStatus === 'published') {
      await purgeCaches(env, category.specSlug, uniqueSlug);
    }

    const siteUrl = (env.SITE_URL || 'https://chualanh.net').replace(/\/+$/, '');
    await sendTelegramNotice(
      env,
      `[chualanh-content-worker] ${publishStatus.toUpperCase()}: ${payload.title}\nSlug: ${uniqueSlug}\nWords: ${audit.wordCount} | Blockers: ${audit.blockers.length} | Risk: ${queueItem.risk_level}\nURL: ${siteUrl}/bai-viet/${uniqueSlug}`
    );

    return {
      ok: true,
      status: 'success',
      runId,
      runDateIct,
      queueId: queueItem.id,
      articleSlug: uniqueSlug,
      publishStatus,
      wordCount: audit.wordCount,
      blockers: audit.blockers,
      warnings: audit.warnings,
      coverUrl: cover.publicUrl,
      inlineUrl: inline.publicUrl,
      durationMs,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const durationMs = Date.now() - startedAt;
    const failStatements: D1PreparedStatement[] = [
      env.DB.prepare(
        "INSERT INTO content_worker_runs (id, run_date_ict, trigger_source, queue_id, status, error_message, duration_ms) VALUES (?, ?, ?, ?, 'failed', ?, ?)"
      ).bind(runId, runDateIct, triggerSource, activeQueueId, message.slice(0, 500), durationMs),
    ];
    if (activeQueueId) {
      failStatements.push(
        env.DB.prepare(
          "UPDATE content_queue SET status = 'failed', error_message = ?, updated_at = datetime('now') WHERE id = ?"
        ).bind(message.slice(0, 500), activeQueueId)
      );
    }
    await env.DB.batch(failStatements).catch(() => undefined);
    await sendTelegramNotice(env, `[chualanh-content-worker] FAILED (${runId}): ${message}`);

    return {
      ok: false,
      status: 'failed',
      runId,
      runDateIct,
      queueId: activeQueueId ?? undefined,
      reason: message,
      durationMs,
    };
  } finally {
    await env.CACHE_KV.delete(LOCK_KEY).catch(() => undefined);
  }
}

export async function approveArticleBySlug(
  env: ContentWorkerEnv,
  slug: string
): Promise<{
  ok: boolean;
  status: number;
  message: string;
  article?: { slug: string; title: string; publishedAt: string; url: string };
  purgedKeys?: string[];
}> {
  const cleanSlug = (slug || '').trim();
  if (!cleanSlug) {
    return { ok: false, status: 400, message: 'Thiếu slug bài viết cần duyệt.' };
  }

  const row = await env.DB.prepare(
    'SELECT id, slug, title, title_unsigned, category_id, status, excerpt, content_markdown FROM articles WHERE slug = ?'
  )
    .bind(cleanSlug)
    .first<{
      id: string;
      slug: string;
      title: string;
      title_unsigned: string;
      category_id: string;
      status: string;
      excerpt: string;
      content_markdown: string;
    }>();

  if (!row) {
    return { ok: false, status: 404, message: `Không tìm thấy bài viết "${cleanSlug}".` };
  }

  if (row.status === 'published') {
    return {
      ok: true,
      status: 200,
      message: 'Bài viết đã ở trạng thái published trước đó.',
      article: {
        slug: row.slug,
        title: row.title,
        publishedAt: new Date().toISOString(),
        url: `${(env.SITE_URL || 'https://chualanh.net').replace(/\/+$/, '')}/bai-viet/${row.slug}`,
      },
    };
  }

  const nowIso = new Date().toISOString();
  const bodyUnsigned = removeVietnameseAccents(
    `${row.title} ${row.excerpt} ${(row.content_markdown || '').replace(/<[^>]+>/g, ' ')}`
  ).slice(0, 12000);
  const category = resolveCategoryMapping(row.category_id);

  await env.DB.batch([
    env.DB.prepare(
      "UPDATE articles SET status = 'published', ymyl_verified = 1, published_at = ?, updated_at = ? WHERE slug = ?"
    ).bind(nowIso, nowIso, row.slug),
    env.DB.prepare('DELETE FROM search_index_fts WHERE entity_id = ?').bind(row.id),
    env.DB.prepare(
      "INSERT INTO search_index_fts (entity_id, entity_type, slug, title, title_unsigned, excerpt, body_unsigned) VALUES (?, 'article', ?, ?, ?, ?, ?)"
    ).bind(
      row.id,
      row.slug,
      row.title,
      row.title_unsigned || removeVietnameseAccents(row.title),
      row.excerpt,
      bodyUnsigned
    ),
  ]);

  const purgedKeys = await purgeCaches(env, category?.specSlug || 'thuc-duong-hien-dai', row.slug);
  const siteUrl = (env.SITE_URL || 'https://chualanh.net').replace(/\/+$/, '');
  const wordCount = stripHtmlToWords(row.content_markdown || '');
  await sendTelegramNotice(
    env,
    `[chualanh-content-worker] APPROVED & PUBLISHED: ${row.title} (${wordCount} từ)\n${siteUrl}/bai-viet/${row.slug}`
  );

  return {
    ok: true,
    status: 200,
    message: 'Đã duyệt xuất bản bài viết và xóa cache KV thành công.',
    article: {
      slug: row.slug,
      title: row.title,
      publishedAt: nowIso,
      url: `${siteUrl}/bai-viet/${row.slug}`,
    },
    purgedKeys,
  };
}
