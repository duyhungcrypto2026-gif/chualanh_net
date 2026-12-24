import type {
  AiContentPillar,
  AiEditorialJob,
  AiJobStepLog,
  AiPromptTemplate,
  Article,
  AustralianHerb,
  FoodItem,
  FunnelCtaMapping,
  HealingProtocol,
  KnowledgeUnit,
  MicroHabitSwap,
} from '../../../shared/types';
import { removeVietnameseAccents, slugifyVietnamese } from '../../../shared/http';
import { auditYmylContent } from '../../../shared/ymyl';
import { auditArticleDraft } from '../../../shared/articleAudit';

export interface GroundedDraftOutput {
  title: string;
  excerpt: string;
  meta_title?: string;
  meta_description?: string;
  geo_direct_answer: string;
  content_markdown: string;
  micro_habit_swap: MicroHabitSwap;
  faq: Array<{ q: string; a: string }>;
}

export type LlmGenerateJsonFn = (params: {
  systemInstruction: string;
  prompt: string;
}) => Promise<GroundedDraftOutput>;

export interface PipelineRunResult {
  job: AiEditorialJob;
  article: Article;
  faq: Array<{ q: string; a: string }>;
  metaTitle: string;
  metaDescription: string;
  usedKnowledgeUnitCodes: string[];
}

export function ensureUniqueSlug(baseSlug: string, existingSlugs: Iterable<string>): string {
  const taken = new Set(Array.from(existingSlugs, (s) => s.toLowerCase()));
  const clean = baseSlug.trim().toLowerCase() || `bai-viet-${Date.now()}`;
  if (!taken.has(clean)) return clean;
  let suffix = 2;
  while (taken.has(`${clean}-${suffix}`)) {
    suffix += 1;
  }
  return `${clean}-${suffix}`;
}

function estimateTokens(text: string): number {
  return Math.max(12, Math.ceil(text.length / 3.5));
}

function interpolateTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_match, key: string) => vars[key] ?? '');
}

/**
 * Pure Web Standards Gemini REST client for Cloudflare Workers (src/worker.ts).
 * Uses header-based authentication (x-goog-api-key) and zero Node.js built-ins.
 */
export async function callGeminiRestForDraft(
  apiKey: string,
  params: { systemInstruction: string; prompt: string }
): Promise<GroundedDraftOutput> {
  const endpoint =
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-helium:generateContent';

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
      'User-Agent': 'aistudio-build',
    },
    body: JSON.stringify({
      system_instruction: {
        parts: [{ text: params.systemInstruction }],
      },
      contents: [
        {
          role: 'user',
          parts: [{ text: params.prompt }],
        },
      ],
      generationConfig: {
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini REST API lỗi (${res.status}): ${errText.slice(0, 240)}`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!rawText) {
    throw new Error('Gemini REST API không trả về nội dung JSON hợp lệ.');
  }

  return JSON.parse(rawText) as GroundedDraftOutput;
}

/**
 * 6-Step Grounded AI Editorial Pipeline for chualanh.net
 * Grounded strictly in internal D1 tables (knowledge_units, food_items, australian_herbs, healing_protocols).
 */
export async function runGroundedAiEditorialPipeline(params: {
  job: AiEditorialJob;
  pillar: AiContentPillar;
  knowledgeUnits: KnowledgeUnit[];
  foods?: FoodItem[];
  herbs?: AustralianHerb[];
  protocols?: HealingProtocol[];
  templates?: AiPromptTemplate[];
  funnelCtas?: FunnelCtaMapping[];
  existingSlugs?: string[];
  generateDraft: LlmGenerateJsonFn;
}): Promise<PipelineRunResult> {
  const {
    job,
    pillar,
    knowledgeUnits,
    foods = [],
    herbs = [],
    protocols = [],
    templates = [],
    funnelCtas = [],
    existingSlugs = [],
    generateDraft,
  } = params;

  const nowIso = new Date().toISOString();
  const logs: AiJobStepLog[] = [];

  const pushLog = (
    stepOrder: number,
    stepName: string,
    status: 'ok' | 'warn' | 'error',
    inputSummary: string,
    outputSummary: string,
    tokens: number
  ) => {
    logs.push({
      id: `log-${crypto.randomUUID()}`,
      job_id: job.id,
      step_order: stepOrder,
      step_name: stepName,
      status,
      input_summary: inputSummary,
      output_summary: outputSummary,
      estimated_tokens: tokens,
      created_at: new Date().toISOString(),
    });
  };

  // Step 1: outline_brief — Build Grounded RAG context from internal D1 tables
  const relevantUnits = knowledgeUnits.filter(
    (ku) => ku.pillar_slug === pillar.slug || knowledgeUnits.length <= 4
  );
  const selectedUnits = relevantUnits.length > 0 ? relevantUnits : knowledgeUnits;
  const usedKnowledgeUnitCodes = selectedUnits.map((ku) => ku.code);

  const kuContext = selectedUnits
    .map(
      (ku) =>
        `[${ku.code}] ${ku.topic}: ${ku.statement} | Thói quen: ${ku.practical_habit} | Ranh giới YMYL: ${ku.safety_boundary}`
    )
    .join('\n');

  const foodContext = foods
    .slice(0, 6)
    .map(
      (f) =>
        `- Thực phẩm (${f.classification === 'prefer_q5' ? 'Câu 5 ưu tiên' : f.classification === 'avoid_q3' ? 'Câu 3 tạm tránh' : 'Có điều kiện'}): ${f.name} — ${f.summary}`
    )
    .join('\n');

  const herbContext = herbs
    .slice(0, 4)
    .map(
      (h) =>
        `- Dược thảo (${h.risk_level}): ${h.name} (${h.organ_system}) — Cảnh báo: ${h.safety_warning}`
    )
    .join('\n');

  const protocolContext = protocols
    .slice(0, 2)
    .map(
      (p) =>
        `- Phác đồ (${p.duration_days} ngày): ${p.title} — ${p.steps.map((s) => s.title).join('; ')}`
    )
    .join('\n');

  const fullGroundingContext = [
    '=== ĐƠN VỊ TRI THỨC GỐC ===',
    kuContext,
    foodContext ? `\n=== THỰC PHẨM CÂU 3 / CÂU 5 ===\n${foodContext}` : '',
    herbContext ? `\n=== HỒ SƠ DƯỢC THẢO ÚC & RỦI RO ===\n${herbContext}` : '',
    protocolContext ? `\n=== PHÁC ĐỒ THÓI QUEN ===\n${protocolContext}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const outlineTpl = templates.find((t) => t.step_name === 'outline_brief');
  const outlineBriefSummary = outlineTpl
    ? `Áp dụng mẫu "${outlineTpl.step_name}" với ${selectedUnits.length} KU, ${Math.min(foods.length, 6)} thực phẩm, ${Math.min(herbs.length, 4)} thảo mộc, ${Math.min(protocols.length, 2)} phác đồ.`
    : `Đã lập dàn ý thực tế hướng thói quen từ ${selectedUnits.length} KU, ${Math.min(foods.length, 6)} thực phẩm và ${Math.min(protocols.length, 2)} phác đồ nội bộ.`;

  pushLog(
    1,
    'outline_brief',
    'ok',
    `Trụ cột: ${pillar.name} | Chủ đề: ${job.topic_title}`,
    outlineBriefSummary,
    estimateTokens(fullGroundingContext)
  );

  // Step 2: draft_writer — Grounded generation via Gemini API
  const draftTpl = templates.find((t) => t.step_name === 'draft_writer');
  const baseSystemPrompt =
    draftTpl?.system_prompt ||
    'Bạn là biên tập viên cao cấp của Ban Biên Tập chualanh.net (nền tảng tri thức độc lập về lối sống thuận tự nhiên, thực dưỡng hiện đại và dược thảo Úc tham khảo).';

  const systemInstruction = [
    baseSystemPrompt,
    'QUY TẮC BẮT BUỘC:',
    '1. Chỉ viết dựa trên kho tri thức nội bộ cung cấp; tuyệt đối không bịa đặt số liệu lâm sàng và không chèn tên cá nhân hay kênh bên ngoài.',
    '2. Tác giả bắt buộc là Ban Biên Tập chualanh.net. Giọng văn điềm đạm, dễ đọc trên điện thoại, hướng tới thay đổi thói quen từng bước nhỏ không cực đoan.',
    '3. TUYỆT ĐỐI KHÔNG dùng các cụm từ cấm: ' + pillar.forbidden_claims.join(', ') + '.',
    '4. Không khuyên bỏ thuốc bác sĩ và không khuyến nghị tự dùng nhóm độc tính cao (Hạt mơ đắng Úc / Amygdalin).',
    '5. Khối geo_direct_answer dài 40–60 từ, trả lời thẳng trọng tâm cho AI Search.',
    '6. Bao gồm 1 đối tượng micro_habit_swap (before, after, impact, timeNeeded) và tối thiểu 2 câu hỏi FAQ.',
  ].join('\n');

  const userPrompt = draftTpl?.user_prompt_template
    ? interpolateTemplate(draftTpl.user_prompt_template, {
        topic_title: job.topic_title,
        pillar_objective: pillar.objective,
        knowledge_context: fullGroundingContext,
      }) +
      '\n\nTrả về JSON gồm: title, excerpt, meta_title, meta_description, geo_direct_answer, content_markdown (3 mục ## rõ ràng), micro_habit_swap (before, after, impact, timeNeeded), faq (mảng {q, a}).'
    : [
        `Chủ đề bài viết: ${job.topic_title}`,
        `Mục tiêu trụ cột: ${pillar.objective}`,
        '',
        fullGroundingContext,
        '',
        'Hãy viết bài hoàn chỉnh bằng tiếng Việt dạng Markdown (3 mục ## rõ ràng), kèm excerpt, meta_title, meta_description, geo_direct_answer (40–60 từ), micro_habit_swap và 2 câu hỏi FAQ.',
      ].join('\n');

  const draft = await generateDraft({ systemInstruction, prompt: userPrompt });

  pushLog(
    2,
    'draft_writer',
    'ok',
    `Prompt grounded (${userPrompt.length} ký tự)`,
    `Gemini đã sinh bản thảo "${draft.title}" (${draft.content_markdown.length} ký tự) kèm Micro-Habit Swap đứng tên Ban Biên Tập chualanh.net.`,
    estimateTokens(userPrompt + draft.content_markdown)
  );

  // Step 3: ymyl_fact_checker — Dual-layer deterministic auditArticleDraft (disclaimer-aware) + toxicity check
  const combinedText = [
    draft.title,
    draft.excerpt,
    draft.geo_direct_answer,
    draft.content_markdown,
    draft.micro_habit_swap?.before || '',
    draft.micro_habit_swap?.after || '',
    draft.micro_habit_swap?.impact || '',
  ].join('\n');

  const smartAudit = auditArticleDraft({
    title: draft.title,
    excerpt: draft.excerpt,
    geo_direct_answer: draft.geo_direct_answer,
    content_markdown: draft.content_markdown,
    micro_habit_swap: draft.micro_habit_swap,
    extraForbiddenClaims: pillar.forbidden_claims,
  });
  const ymylAudit = smartAudit.ymylPassed
    ? {
        passed: true,
        flaggedTerms: [] as string[],
        notes: `Điểm biên tập ${smartAudit.score}/100 — Đạt chuẩn an toàn YMYL (đã loại trừ câu miễn trừ hợp lệ khỏi báo động giả).`,
      }
    : auditYmylContent(combinedText, pillar.forbidden_claims);
  const normalizedBody = removeVietnameseAccents(combinedText);
  const mentionsHighToxicity =
    normalizedBody.includes('hat mo dang') || normalizedBody.includes('amygdalin');

  pushLog(
    3,
    'ymyl_fact_checker',
    ymylAudit.passed ? 'ok' : 'warn',
    `Màng lọc kép: điểm ${smartAudit.score}/100 (${smartAudit.blockers.length} blocker, ${smartAudit.warnings.length} cảnh báo)`,
    ymylAudit.notes +
      (mentionsHighToxicity
        ? ' Phát hiện nhắc tới nhóm độc tính cao — bật khóa chặn CTA thương mại.'
        : ''),
    estimateTokens(combinedText)
  );

  // Step 4: seo_geo_optimizer — Answer-First 40–60 words + Meta + FAQ JSON
  const metaTitle = (draft.meta_title || `${draft.title} | chualanh.net`).slice(0, 70);
  const metaDescription = (draft.meta_description || draft.excerpt).slice(0, 160);
  const geoWords = draft.geo_direct_answer.trim().split(/\s+/).filter(Boolean).length;
  const normalizedFaq = Array.isArray(draft.faq) ? draft.faq.filter((f) => f.q && f.a) : [];

  pushLog(
    4,
    'seo_geo_optimizer',
    'ok',
    `Tối ưu SEO/GEO cho /bai-viet/${job.target_slug || slugifyVietnamese(draft.title)}`,
    `Đã sinh Meta Title (${metaTitle.length} ký tự), Answer-First (${geoWords} từ) và ${normalizedFaq.length} câu hỏi FAQ chuẩn Schema.org.`,
    estimateTokens(metaTitle + metaDescription + draft.geo_direct_answer + JSON.stringify(normalizedFaq))
  );

  // Step 5: funnel_cta_weaver — Attach CTA strictly when ymyl_check_passed === true and not high_toxicity_risk
  let safeCtaSlug: string | null = null;
  let ctaLogStatus: 'ok' | 'warn' = 'ok';
  let ctaLogSummary = '';

  if (!ymylAudit.passed || mentionsHighToxicity) {
    safeCtaSlug = null;
    ctaLogStatus = 'warn';
    ctaLogSummary =
      'Đã CHẶN gắn nút CTA thương mại vì chưa đạt cổng YMYL hoặc có đề cập nhóm độc tính cao (high_toxicity_risk).';
  } else {
    const candidateSlug = pillar.target_cta_slug || 'mua-thuc-pham-cau-5';
    const enabledMatch =
      funnelCtas.length === 0
        ? candidateSlug
        : funnelCtas.find((c) => c.cta_slug === candidateSlug && c.is_enabled)?.cta_slug ||
          funnelCtas.find((c) => c.is_enabled)?.cta_slug ||
          null;
    safeCtaSlug = enabledMatch;
    ctaLogSummary = safeCtaSlug
      ? `Đã gắn CTA phễu an toàn "/go/${safeCtaSlug}" (đạt chuẩn YMYL, loại trừ hoàn toàn độc tính cao).`
      : 'Không tìm thấy CTA phễu đang bật; bài viết được giữ thuần giáo dục.';
  }

  pushLog(
    5,
    'funnel_cta_weaver',
    ctaLogStatus,
    `YMYL=${ymylAudit.passed ? 'PASS' : 'BLOCK'} | Target=${pillar.target_cta_slug}`,
    ctaLogSummary,
    45
  );

  // Step 6: save_for_review — Save draft article in "review" status & update job to pending_human_review
  const rawSlug = job.target_slug || slugifyVietnamese(draft.title);
  const slug = ensureUniqueSlug(rawSlug, existingSlugs);
  const articleId = `art-${crypto.randomUUID()}`;
  const categoryId =
    pillar.slug === 'nhip-sinh-hoc'
      ? 'cat-nhip-sinh-hoc'
      : pillar.slug === 'duoc-thao-an-toan'
      ? 'cat-duoc-thao'
      : 'cat-thuc-duong';
  const categoryName =
    pillar.slug === 'nhip-sinh-hoc'
      ? 'Nhịp sinh học & Thói quen'
      : pillar.slug === 'duoc-thao-an-toan'
      ? 'Dược thảo Úc tham khảo'
      : 'Thực dưỡng hiện đại';

  const article: Article = {
    id: articleId,
    slug,
    title: draft.title || job.topic_title,
    title_unsigned: removeVietnameseAccents(draft.title || job.topic_title),
    category_id: categoryId,
    category_name: categoryName,
    author_name: 'Ban Biên Tập chualanh.net',
    status: 'review',
    excerpt: draft.excerpt,
    geo_direct_answer: draft.geo_direct_answer,
    content_markdown: draft.content_markdown,
    micro_habit_swap: draft.micro_habit_swap,
    reading_time_min: Math.max(3, Math.round(draft.content_markdown.split(/\s+/).length / 180)),
    cover_image_url:
      pillar.slug === 'nhip-sinh-hoc'
        ? '/src/assets/images/protocol_morning_breath_1797954990975.webp'
        : pillar.slug === 'duoc-thao-an-toan'
        ? '/src/assets/images/herbs_australian_botanical_1797954988830.webp'
        : '/src/assets/images/foods_whole_grains_1797954989895.webp',
    cta_slug: safeCtaSlug,
    ymyl_verified: ymylAudit.passed,
    published_at: nowIso,
    updated_at: nowIso,
    reviewed_by_note: 'Bản nháp AI đang chờ Ban Biên Tập chualanh.net duyệt',
    source_ku_codes: usedKnowledgeUnitCodes,
  };

  pushLog(
    6,
    'save_for_review',
    'ok',
    `article_id=${articleId} | KU=[${usedKnowledgeUnitCodes.join(',')}]`,
    `Đã lưu bài "${article.title}" ở trạng thái Chờ duyệt (review) với slug "${slug}" kèm nguồn nội bộ [${usedKnowledgeUnitCodes.join(', ')}].`,
    35
  );

  const updatedJob: AiEditorialJob = {
    ...job,
    target_slug: slug,
    status: 'pending_human_review',
    ymyl_check_passed: ymylAudit.passed,
    ymyl_report: {
      flaggedTerms: ymylAudit.flaggedTerms,
      notes: ymylAudit.notes,
    },
    generated_article_id: articleId,
    error_message: null,
    updated_at: nowIso,
    step_logs: logs,
  };

  return {
    job: updatedJob,
    article,
    faq: normalizedFaq,
    metaTitle,
    metaDescription,
    usedKnowledgeUnitCodes,
  };
}
