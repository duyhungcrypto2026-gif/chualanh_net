/**
 * chualanh-content-worker — Automated YMYL Health Content Factory on Cloudflare Workers
 * Native bindings: D1 (chualanh-db), R2 (chualanh-r2), KV (CACHE_KV), Workers AI (AI), Cron Triggers.
 */

export interface Env {
  DB: D1Database;
  MEDIA_BUCKET: R2Bucket;
  CACHE_KV: KVNamespace;
  AI: Ai;
  GEMINI_API_KEY: string;
  ADMIN_API_SECRET: string;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHAT_ID?: string;
  DAILY_ARTICLE_LIMIT: string;
  PUBLISH_MODE: string; // "pending_review" | "auto_publish"
  GEMINI_MODEL: string;
  IMAGE_PROVIDER: string; // "workers_ai" | "gemini_imagen"
  R2_PUBLIC_URL: string;
  SITE_URL: string;
}

interface QueueRow {
  id: number;
  topic_title: string;
  slug_hint: string | null;
  category_slug: string;
  target_keywords_json: string;
  risk_level: "moderate_ymyl" | "high_toxicity_risk";
  retry_count: number;
}

interface GeneratedArticlePayload {
  slug: string;
  title: string;
  subtitle: string;
  meta_title: string;
  meta_description: string;
  geo_direct_answer: string;
  cover_prompt: string;
  cover_alt: string;
  inline_prompt: string;
  inline_alt: string;
  svg_diagram: string;
  body_html: string;
  micro_habit_swap: { old_habit: string; new_habit: string; trigger: string };
  outline_sections: string[];
  faq: Array<{ q: string; a: string }>;
  references: Array<{ title: string; source: string; url: string; year: number }>;
}

const VALID_PILLARS = new Set([
  "chua-lanh-tu-nhien",
  "thuc-duong-hien-dai",
  "thuc-pham-quan-binh",
  "loi-song-sinh-hoc",
  "benh-ly-tham-khao",
  "duoc-thao-uc",
]);

function resolveEditorialTeam(categorySlug: string): string {
  switch (categorySlug) {
    case "thuc-duong-hien-dai":
    case "thuc-pham-quan-binh":
      return "ban-bien-tap-thuc-duong";
    case "benh-ly-tham-khao":
    case "duoc-thao-uc":
      return "ban-bien-tap-duoc-thao-ymyl";
    default:
      return "ban-bien-tap-loi-song-sinh-hoc";
  }
}

function getTodayICT(): string {
  const now = new Date(Date.now() + 7 * 3600 * 1000);
  return now.toISOString().slice(0, 10);
}

function slugifyVi(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 88);
}

async function sha256Hex(bytes: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function countWords(html: string): number {
  const stripped = html
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .trim();
  if (!stripped) return 0;
  return stripped.split(/\s+/).length;
}

function auditArticle(
  payload: GeneratedArticlePayload,
  riskLevel: "moderate_ymyl" | "high_toxicity_risk",
  categorySlug: string
): { blockers: string[]; warnings: string[]; wordCount: number } {
  const blockers: string[] = [];
  const warnings: string[] = [];
  const html = payload.body_html || "";
  const wordCount = countWords(html);

  if (!VALID_PILLARS.has(categorySlug)) {
    blockers.push(`Trụ cột không hợp lệ: ${categorySlug}`);
  }
  if (wordCount < 1600) {
    blockers.push(`Bài quá ngắn (${wordCount} từ, tối thiểu 1.600 từ).`);
  }
  const requiredClasses = [
    "cl-story",
    "cl-geo-answer",
    "cl-red-flags",
    "cl-counterpoint",
    "cl-inline-figure",
    "cl-table",
    "cl-three-pillars",
    "cl-experiment",
    "cl-faq",
    "cl-ymyl-banner",
  ];
  for (const cls of requiredClasses) {
    if (!html.includes(cls)) {
      blockers.push(`Thiếu khối HTML bắt buộc: .${cls}`);
    }
  }

  if (riskLevel === "high_toxicity_risk") {
    if (html.includes("cl-cta-box")) {
      blockers.push("Bài high_toxicity_risk KHÔNG được chứa .cl-cta-box thương mại.");
    }
    if (!html.includes('data-cta-locked="true"')) {
      blockers.push('Bài high_toxicity_risk phải có thuộc tính data-cta-locked="true".');
    }
  }

  if (!payload.faq || payload.faq.length < 5) {
    warnings.push(`Nên có đủ 5 FAQ (hiện có ${payload.faq?.length ?? 0}).`);
  }
  if (!payload.references || payload.references.length < 2) {
    blockers.push("Cần ít nhất 2 tài liệu tham khảo y khoa có URL rõ ràng.");
  }
  if (!payload.svg_diagram || !payload.svg_diagram.includes("<svg")) {
    warnings.push("Thiếu biểu đồ SVG inline.");
  }

  return { blockers, warnings, wordCount };
}

async function callGeminiJSON(
  env: Env,
  prompt: string,
  useSearchGrounding: boolean
): Promise<string> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${env.GEMINI_MODEL}:generateContent?key=${encodeURIComponent(
    env.GEMINI_API_KEY
  )}`;

  const body: Record<string, unknown> = {
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.45,
      maxOutputTokens: 16384,
      responseMimeType: "application/json",
    },
  };

  if (useSearchGrounding) {
    body.tools = [{ google_search: {} }];
  }

  const resp = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Gemini API HTTP ${resp.status}: ${errText.slice(0, 400)}`);
  }

  const data = (await resp.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
  if (!text) {
    throw new Error("Gemini API trả về nội dung rỗng.");
  }
  return text;
}

async function generateAndUploadImage(
  env: Env,
  prompt: string,
  r2Key: string
): Promise<{ sizeBytes: number; contentHash: string; mimeType: string }> {
  let bytes: ArrayBuffer;
  let mimeType = "image/jpeg";

  if (env.IMAGE_PROVIDER === "gemini_imagen") {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict?key=${encodeURIComponent(
      env.GEMINI_API_KEY
    )}`;
    const resp = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        instances: [{ prompt }],
        parameters: { sampleCount: 1, aspectRatio: "16:9", outputMimeType: "image/webp" },
      }),
    });
    if (!resp.ok) {
      throw new Error(`Imagen API HTTP ${resp.status}: ${(await resp.text()).slice(0, 300)}`);
    }
    const json = (await resp.json()) as {
      predictions?: Array<{ bytesBase64Encoded?: string }>;
    };
    const b64 = json.predictions?.[0]?.bytesBase64Encoded;
    if (!b64) throw new Error("Imagen không trả về dữ liệu ảnh.");
    const raw = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    bytes = raw.buffer;
    mimeType = "image/webp";
  } else {
    // Mặc định: Cloudflare Workers AI (@cf/black-forest-labs/flux-1-schnell) chạy nội mạng Cloudflare
    const aiResp = (await env.AI.run("@cf/black-forest-labs/flux-1-schnell" as any, {
      prompt,
      steps: 4,
    })) as { image?: string };

    if (!aiResp?.image) {
      throw new Error("Cloudflare Workers AI không trả về dữ liệu ảnh base64.");
    }
    const raw = Uint8Array.from(atob(aiResp.image), (c) => c.charCodeAt(0));
    bytes = raw.buffer;
    mimeType = "image/jpeg";
  }

  const contentHash = await sha256Hex(bytes);
  await env.MEDIA_BUCKET.put(r2Key, bytes, {
    httpMetadata: {
      contentType: mimeType,
      cacheControl: "public, max-age=31536000, immutable",
    },
    customMetadata: {
      sha256: contentHash,
      generator: env.IMAGE_PROVIDER,
    },
  });

  return { sizeBytes: bytes.byteLength, contentHash, mimeType };
}

async function autoIdeateTopic(env: Env): Promise<QueueRow | null> {
  const existing = await env.DB.prepare(
    "SELECT slug, title, category_slug FROM articles ORDER BY updated_at DESC LIMIT 100"
  ).all<{ slug: string; title: string; category_slug: string }>();

  const existingList = (existing.results || [])
    .map((r) => `- [${r.category_slug}] ${r.title} (${r.slug})`)
    .join("\n");

  const prompt = `Bạn là Trưởng Ban Biên Tập chualanh.net (giáo dục sức khỏe chủ động, dưỡng sinh thuận tự nhiên dựa trên bằng chứng y khoa cho người Việt).
Dưới đây là các bài viết ĐÃ TỒN TẠI trên hệ thống (tuyệt đối KHÔNG trùng lặp):
${existingList}

Hãy đề xuất ĐÚNG 1 chủ đề bài viết mới, thiết thực cho người Việt, thuộc một trong 6 trụ cột hợp lệ:
chua-lanh-tu-nhien | thuc-duong-hien-dai | thuc-pham-quan-binh | loi-song-sinh-hoc | benh-ly-tham-khao | duoc-thao-uc.

Trả về JSON thuần theo đúng cấu trúc:
{
  "topic_title": "Tiêu đề tiếng Việt rõ ràng",
  "slug_hint": "slug-khong-dau-url-sach",
  "category_slug": "1-trong-6-tru-cot",
  "target_keywords": ["từ khóa 1", "từ khóa 2", "từ khóa 3"],
  "risk_level": "moderate_ymyl"
}`;

  const raw = await callGeminiJSON(env, prompt, false);
  const parsed = JSON.parse(raw) as {
    topic_title: string;
    slug_hint: string;
    category_slug: string;
    target_keywords: string[];
    risk_level?: "moderate_ymyl" | "high_toxicity_risk";
  };

  if (!VALID_PILLARS.has(parsed.category_slug)) return null;
  const slugHint = slugifyVi(parsed.slug_hint || parsed.topic_title);

  const inserted = await env.DB.prepare(
    `INSERT INTO content_queue (topic_title, slug_hint, category_slug, target_keywords_json, risk_level, priority, status)
     VALUES (?, ?, ?, ?, ?, 50, 'queued') RETURNING *`
  )
    .bind(
      parsed.topic_title,
      slugHint,
      parsed.category_slug,
      JSON.stringify(parsed.target_keywords || []),
      parsed.risk_level === "high_toxicity_risk" ? "high_toxicity_risk" : "moderate_ymyl"
    )
    .first<QueueRow>();

  return inserted || null;
}

async function notifyTelegram(env: Env, message: string): Promise<void> {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return;
  await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: env.TELEGRAM_CHAT_ID,
      text: message,
      parse_mode: "HTML",
    }),
  }).catch(() => {});
}

async function purgeCaches(env: Env, categorySlug: string, slug: string): Promise<void> {
  const keys = [
    "cache:home",
    "cache:sitemap",
    `cache:category:${categorySlug}`,
    `cache:article:${slug}`,
  ];
  await Promise.all(keys.map((k) => env.CACHE_KV.delete(k)));
}

async function processOneArticle(
  env: Env,
  triggerSource: "cron" | "manual"
): Promise<Record<string, unknown>> {
  const start = Date.now();
  const todayICT = getTodayICT();
  const dailyLimit = Math.min(3, Math.max(1, parseInt(env.DAILY_ARTICLE_LIMIT || "3", 10)));

  // 1. Distributed lock via KV (tránh 2 tiến trình chạy chồng nhau)
  const lockKey = "lock:content-worker:active";
  const existingLock = await env.CACHE_KV.get(lockKey);
  if (existingLock) {
    return { ok: true, skipped: "locked", message: "Một tiến trình viết bài khác đang chạy." };
  }
  await env.CACHE_KV.put(lockKey, new Date().toISOString(), { expirationTtl: 300 });

  let queueItem: QueueRow | null = null;
  try {
    // 2. Check daily quota (1–3 bài/ngày)
    const quotaRow = await env.DB.prepare(
      `SELECT COUNT(*) AS cnt FROM content_worker_runs WHERE run_date_ict = ? AND status = 'success'`
    )
      .bind(todayICT)
      .first<{ cnt: number }>();

    if ((quotaRow?.cnt ?? 0) >= dailyLimit) {
      await env.DB.prepare(
        `INSERT INTO content_worker_runs (run_date_ict, trigger_source, model_used, status, notes, duration_ms)
         VALUES (?, ?, ?, 'skipped_quota', ?, ?)`
      )
        .bind(todayICT, triggerSource, env.GEMINI_MODEL, `Đạt hạn mức ${dailyLimit} bài/ngày`, Date.now() - start)
        .run();
      return { ok: true, skipped: "quota_reached", todayICT, dailyLimit };
    }

    // 3. Pick next queued item (or auto-ideate if queue is empty)
    queueItem = await env.DB.prepare(
      `SELECT * FROM content_queue WHERE status = 'queued' ORDER BY priority ASC, id ASC LIMIT 1`
    ).first<QueueRow>();

    if (!queueItem) {
      queueItem = await autoIdeateTopic(env);
    }
    if (!queueItem) {
      return { ok: false, error: "Không có chủ đề trong hàng đợi và không thể tự đề xuất." };
    }

    await env.DB.prepare(
      `UPDATE content_queue SET status = 'processing', updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now') WHERE id = ?`
    )
      .bind(queueItem.id)
      .run();

    // 4. Fetch internal linking candidates from D1
    const related = await env.DB.prepare(
      `SELECT slug, title, category_slug FROM articles WHERE status = 'published' ORDER BY updated_at DESC LIMIT 18`
    ).all<{ slug: string; title: string; category_slug: string }>();

    const internalLinksContext = (related.results || [])
      .map((a) => `- /${a.category_slug}/${a.slug} : ${a.title}`)
      .join("\n");

    const ctaRule =
      queueItem.risk_level === "high_toxicity_risk"
        ? `BẮT BUỘC KHÓA CTA: Khối 9 PHẢI dùng <section class="cl-toxicity-alert" data-block="toxicity-alert" data-cta-locked="true"> và TUYỆT ĐỐI KHÔNG có .cl-cta-box hay liên kết mua hàng.`
        : `Khối 9 dùng <section class="cl-cta-box"> dẫn người đọc sang bài liên kết nội bộ trên chualanh.net (không bán hàng quá mức).`;

    // 5. Generate full 10-block YMYL article via Gemini API (Google Search Grounding)
    const prompt = `Bạn là Ban Biên Tập chualanh.net (100% độc lập, không nhắc tên cá nhân hay cửa hàng ngoài).
Hãy nghiên cứu bằng Google Search và viết 1 bài giáo dục sức khỏe chuẩn YMYL dài 2.200–2.800 từ bằng tiếng Việt.

THÔNG TIN CHỦ ĐỀ:
- Tiêu đề gợi ý: ${queueItem.topic_title}
- Slug gợi ý: ${queueItem.slug_hint || ""}
- Trụ cột (category_slug): ${queueItem.category_slug}
- Từ khóa: ${queueItem.target_keywords_json}
- Mức rủi ro: ${queueItem.risk_level}

DANH SÁCH BÀI VIẾT HIỆN CÓ ĐỂ GẮN 2–3 LIÊN KẾT NỘI BỘ CHÍNH XÁC:
${internalLinksContext}

YÊU CẦU CẤU TRÚC HTML 10 KHỐI TRONG TRƯỜNG "body_html":
1. <section class="cl-story" data-block="story"> (câu chuyện bối cảnh Việt Nam thực tế)
2. <section class="cl-geo-answer"> (trả lời trực diện chuẩn GEO)
3. <section class="cl-mechanism"> kèm <div class="cl-red-flags"> (cơ chế khoa học + dấu hiệu cảnh báo đỏ)
4. <section class="cl-counterpoint" data-block="counterpoint"> (góc nhìn phản biện công bằng)
5. <section class="cl-lifestyle"> kèm placeholder CHÍNH XÁC {{INLINE_FIGURE}} (ứng dụng bếp Việt / dưỡng sinh)
6. <section class="cl-data-visual"> chứa bảng <table class="cl-table"> có <thead>/<tbody> và data-label + placeholder {{SVG_DIAGRAM}}
7. <section class="cl-three-pillars"> (Thân - Khẩu - Tâm) kèm <div class="cl-experiment" data-block="experiment">
8. <section class="cl-faq"> chứa đúng 5 câu hỏi <details><summary>...</summary><p>...</p></details>
9. ${ctaRule}
10. <section class="cl-ymyl-banner"> (miễn trừ trách nhiệm y khoa Ban Biên Tập chualanh.net + danh sách <ul class="cl-ref-list"> dẫn nguồn thật)

Trả về JSON thuần (không bọc markdown fence) gồm các khóa:
{
  "slug": "slug-url-sach-khong-dau",
  "title": "Tiêu đề bài viết",
  "subtitle": "Sapo 1-2 câu",
  "meta_title": "Tiêu đề SEO <= 65 ký tự | chualanh.net",
  "meta_description": "Mô tả SEO 140-160 ký tự",
  "geo_direct_answer": "Đoạn tóm tắt trực diện 2-3 câu",
  "cover_prompt": "English editorial photography prompt 16:9, no text, no watermark",
  "cover_alt": "Mô tả ảnh bìa tiếng Việt",
  "inline_prompt": "English editorial photography prompt 16:9, no text, no watermark",
  "inline_alt": "Mô tả ảnh minh họa tiếng Việt",
  "svg_diagram": "<svg xmlns=\\"http://www.w3.org/2000/svg\\" viewBox=\\"0 0 840 420\\">... hỗ trợ [data-theme=\\"night\\"] ...</svg>",
  "body_html": "<section class=\\"cl-story\\" ...>...</section>",
  "micro_habit_swap": {"old_habit": "...", "new_habit": "...", "trigger": "..."},
  "outline_sections": ["1. ...", "2. ...", "..."],
  "faq": [{"q": "...", "a": "..."}],
  "references": [{"title": "...", "source": "...", "url": "https://...", "year": 2025}]
}`;

    const rawJson = await callGeminiJSON(env, prompt, true);
    const payload = JSON.parse(rawJson) as GeneratedArticlePayload;
    const finalSlug = slugifyVi(payload.slug || queueItem.slug_hint || payload.title);
    const editorialTeamSlug = resolveEditorialTeam(queueItem.category_slug);

    // 6. Generate 2 images & upload directly to Cloudflare R2
    const ext = env.IMAGE_PROVIDER === "gemini_imagen" ? "webp" : "jpg";
    const coverKey = `articles/auto-${finalSlug}/cover.${ext}`;
    const inlineKey = `articles/auto-${finalSlug}/inline.${ext}`;

    const [coverAsset, inlineAsset] = await Promise.all([
      generateAndUploadImage(env, payload.cover_prompt, coverKey),
      generateAndUploadImage(env, payload.inline_prompt, inlineKey),
    ]);

    const inlineUrl = `${env.R2_PUBLIC_URL}/${inlineKey}`;
    const inlineFigureHtml = `<figure class="cl-inline-figure"><img src="${inlineUrl}" alt="${payload.inline_alt.replace(/"/g, "&quot;")}" width="960" height="540" loading="lazy" /><figcaption>${payload.inline_alt}</figcaption></figure>`;
    const diagramHtml = `<figure class="cl-diagram">${payload.svg_diagram}<figcaption>Sơ đồ trực quan: ${payload.title}</figcaption></figure>`;

    payload.body_html = payload.body_html
      .replace("{{INLINE_FIGURE}}", inlineFigureHtml)
      .replace("{{SVG_DIAGRAM}}", diagramHtml);

    // 7. Run built-in YMYL Quality Audit Gate
    const audit = auditArticle(payload, queueItem.risk_level, queueItem.category_slug);
    const shouldAutoPublish =
      env.PUBLISH_MODE === "auto_publish" &&
      queueItem.risk_level !== "high_toxicity_risk" &&
      audit.blockers.length === 0;

    // Khớp CHECK (status IN ('draft', 'review', 'published', 'archived')) của bảng articles
    const articleStatus =
      audit.blockers.length > 0 ? "draft" : shouldAutoPublish ? "published" : "review";
    const queueStatus =
      audit.blockers.length > 0
        ? "failed"
        : shouldAutoPublish
        ? "published"
        : "pending_review";
    const nowIso = new Date().toISOString();

    // 8. Atomic D1 Batch Write (articles + r2_media_assets + content_queue + content_worker_runs)
    await env.DB.batch([
      env.DB.prepare(
        `INSERT OR REPLACE INTO articles (
          slug, title, meta_title, meta_description, category_slug, editorial_team_slug,
          excerpt, body_markdown, micro_habit_swap_json, outline_sections_json,
          knowledge_unit_slugs_json, cover_r2_key, authored_by_ai, status,
          published_at, updated_at, health_sensitive
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', ?, 1, ?, ?, ?, 1)`
      ).bind(
        finalSlug,
        payload.title,
        payload.meta_title,
        payload.meta_description,
        queueItem.category_slug,
        editorialTeamSlug,
        payload.geo_direct_answer,
        payload.body_html,
        JSON.stringify(payload.micro_habit_swap || {}),
        JSON.stringify(payload.outline_sections || []),
        coverKey,
        articleStatus,
        shouldAutoPublish ? nowIso : null,
        nowIso
      ),
      env.DB.prepare(
        `INSERT OR REPLACE INTO r2_media_assets (
          r2_key, entity_type, entity_slug, mime_type, alt_text,
          width, height, size_bytes, is_mobile_variant, content_hash
        ) VALUES (?, 'article', ?, ?, ?, 1200, 675, ?, 1, ?)`
      ).bind(coverKey, finalSlug, coverAsset.mimeType, payload.cover_alt, coverAsset.sizeBytes, coverAsset.contentHash),
      env.DB.prepare(
        `INSERT OR REPLACE INTO r2_media_assets (
          r2_key, entity_type, entity_slug, mime_type, alt_text,
          width, height, size_bytes, is_mobile_variant, content_hash
        ) VALUES (?, 'article', ?, ?, ?, 960, 540, ?, 1, ?)`
      ).bind(inlineKey, finalSlug, inlineAsset.mimeType, payload.inline_alt, inlineAsset.sizeBytes, inlineAsset.contentHash),
      env.DB.prepare(
        `UPDATE content_queue SET status = ?, article_slug = ?, error_message = ?, updated_at = ? WHERE id = ?`
      ).bind(
        queueStatus,
        finalSlug,
        audit.blockers.length > 0 ? audit.blockers.join("; ") : null,
        nowIso,
        queueItem.id
      ),
      env.DB.prepare(
        `INSERT INTO content_worker_runs (
          run_date_ict, trigger_source, queue_id, article_slug, model_used,
          word_count, audit_blockers, audit_warnings, status, notes, duration_ms
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        todayICT,
        triggerSource,
        queueItem.id,
        finalSlug,
        env.GEMINI_MODEL,
        audit.wordCount,
        audit.blockers.length,
        audit.warnings.length,
        audit.blockers.length === 0 ? "success" : "failed",
        audit.blockers.join("; ") || audit.warnings.join("; ") || "OK",
        Date.now() - start
      ),
    ]);

    if (shouldAutoPublish) {
      await purgeCaches(env, queueItem.category_slug, finalSlug);
    }

    await notifyTelegram(
      env,
      `<b>[chualanh-content-worker]</b> ${shouldAutoPublish ? "✅ Đã đăng" : "📝 Chờ duyệt"}\n• Bài: ${payload.title}\n• Trụ cột: <code>${queueItem.category_slug}</code>\n• Độ dài: ${audit.wordCount} từ | Blockers: ${audit.blockers.length} | Warnings: ${audit.warnings.length}\n• Slug: <code>${finalSlug}</code>`
    );

    return {
      ok: audit.blockers.length === 0,
      slug: finalSlug,
      title: payload.title,
      status: articleStatus,
      wordCount: audit.wordCount,
      blockers: audit.blockers,
      warnings: audit.warnings,
      durationMs: Date.now() - start,
    };
  } catch (err: any) {
    const msg = String(err?.message || err);
    if (queueItem) {
      await env.DB.prepare(
        `UPDATE content_queue SET status = CASE WHEN retry_count >= 2 THEN 'failed' ELSE 'queued' END,
         retry_count = retry_count + 1, error_message = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
         WHERE id = ?`
      )
        .bind(msg.slice(0, 500), queueItem.id)
        .run();
    }
    await env.DB.prepare(
      `INSERT INTO content_worker_runs (run_date_ict, trigger_source, queue_id, model_used, status, notes, duration_ms)
       VALUES (?, ?, ?, ?, 'failed', ?, ?)`
    )
      .bind(todayICT, triggerSource, queueItem?.id ?? null, env.GEMINI_MODEL, msg.slice(0, 500), Date.now() - start)
      .run();

    await notifyTelegram(env, `<b>[chualanh-content-worker]</b> ❌ Lỗi: ${msg.slice(0, 300)}`);
    return { ok: false, error: msg };
  } finally {
    await env.CACHE_KV.delete(lockKey);
  }
}

function isAuthorized(req: Request, env: Env): boolean {
  const auth = req.headers.get("Authorization") || "";
  return Boolean(env.ADMIN_API_SECRET) && auth === `Bearer ${env.ADMIN_API_SECRET}`;
}

export default {
  async scheduled(_event: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(processOneArticle(env, "cron"));
  },

  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/health") {
      return Response.json({ ok: true, service: "chualanh-content-worker", todayICT: getTodayICT() });
    }

    if (!isAuthorized(request, env)) {
      return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    // GET /api/status — xem quota hôm nay, hàng đợi và 10 lần chạy gần nhất
    if (request.method === "GET" && url.pathname === "/api/status") {
      const todayICT = getTodayICT();
      const [todayCount, queueSummary, recentRuns] = await Promise.all([
        env.DB.prepare(`SELECT COUNT(*) AS cnt FROM content_worker_runs WHERE run_date_ict = ? AND status = 'success'`)
          .bind(todayICT)
          .first<{ cnt: number }>(),
        env.DB.prepare(`SELECT status, COUNT(*) AS cnt FROM content_queue GROUP BY status`).all(),
        env.DB.prepare(`SELECT * FROM content_worker_runs ORDER BY id DESC LIMIT 10`).all(),
      ]);
      return Response.json({
        ok: true,
        todayICT,
        dailyLimit: Number(env.DAILY_ARTICLE_LIMIT || 3),
        publishedToday: todayCount?.cnt ?? 0,
        queueSummary: queueSummary.results,
        recentRuns: recentRuns.results,
      });
    }

    // POST /api/queue — nạp danh sách chủ đề mới vào hàng đợi D1
    if (request.method === "POST" && url.pathname === "/api/queue") {
      const body = (await request.json()) as {
        items?: Array<{
          topic_title: string;
          slug_hint?: string;
          category_slug: string;
          target_keywords?: string[];
          risk_level?: "moderate_ymyl" | "high_toxicity_risk";
          priority?: number;
        }>;
      };
      const items = body.items || [];
      if (!items.length) {
        return Response.json({ ok: false, error: "Cần truyền mảng items." }, { status: 400 });
      }
      const stmts = items
        .filter((it) => VALID_PILLARS.has(it.category_slug))
        .map((it) =>
          env.DB.prepare(
            `INSERT OR IGNORE INTO content_queue (topic_title, slug_hint, category_slug, target_keywords_json, risk_level, priority)
             VALUES (?, ?, ?, ?, ?, ?)`
          ).bind(
            it.topic_title,
            slugifyVi(it.slug_hint || it.topic_title),
            it.category_slug,
            JSON.stringify(it.target_keywords || []),
            it.risk_level === "high_toxicity_risk" ? "high_toxicity_risk" : "moderate_ymyl",
            it.priority ?? 100
          )
        );
      await env.DB.batch(stmts);
      return Response.json({ ok: true, queued: stmts.length });
    }

    // POST /api/trigger — kích hoạt viết ngay 1 bài để kiểm thử
    if (request.method === "POST" && url.pathname === "/api/trigger") {
      const result = await processOneArticle(env, "manual");
      return Response.json(result, { status: result.ok ? 200 : 500 });
    }

    // POST /api/approve/:slug — duyệt xuất bản bài đang ở trạng thái review / draft
    if (request.method === "POST" && url.pathname.startsWith("/api/approve/")) {
      const slug = decodeURIComponent(url.pathname.replace("/api/approve/", "")).trim();
      const row = await env.DB.prepare(`SELECT slug, category_slug FROM articles WHERE slug = ?`)
        .bind(slug)
        .first<{ slug: string; category_slug: string }>();
      if (!row) {
        return Response.json({ ok: false, error: "Không tìm thấy bài viết." }, { status: 404 });
      }
      const nowIso = new Date().toISOString();
      await env.DB.batch([
        env.DB.prepare(`UPDATE articles SET status = 'published', published_at = ?, updated_at = ? WHERE slug = ?`).bind(
          nowIso,
          nowIso,
          slug
        ),
        env.DB.prepare(`UPDATE content_queue SET status = 'published', updated_at = ? WHERE article_slug = ?`).bind(
          nowIso,
          slug
        ),
      ]);
      await purgeCaches(env, row.category_slug, slug);
      return Response.json({ ok: true, slug, status: "published", cachePurged: true });
    }

    return Response.json({ ok: false, error: "Not Found" }, { status: 404 });
  },
};
