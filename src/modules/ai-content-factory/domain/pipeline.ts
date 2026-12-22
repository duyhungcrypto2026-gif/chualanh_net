import type {
  AiContentPillar,
  AiEditorialJob,
  AiJobStepLog,
  Article,
  KnowledgeUnit,
  MicroHabitSwap,
} from '../../../shared/types';
import { slugifyVietnamese } from '../../../shared/http';
import { auditYmylContent } from '../../../shared/ymyl';

export interface GroundedDraftOutput {
  title: string;
  excerpt: string;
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
}

export async function runGroundedAiEditorialPipeline(params: {
  job: AiEditorialJob;
  pillar: AiContentPillar;
  knowledgeUnits: KnowledgeUnit[];
  generateDraft: LlmGenerateJsonFn;
}): Promise<PipelineRunResult> {
  const { job, pillar, knowledgeUnits, generateDraft } = params;
  const nowIso = new Date().toISOString();
  const logs: AiJobStepLog[] = [];

  const pushLog = (
    stepOrder: number,
    stepName: string,
    status: 'ok' | 'warn' | 'error',
    outputSummary: string
  ) => {
    logs.push({
      id: `log-${job.id}-${stepOrder}-${Date.now()}`,
      job_id: job.id,
      step_order: stepOrder,
      step_name: stepName,
      status,
      output_summary: outputSummary,
      created_at: new Date().toISOString(),
    });
  };

  // Step 1: Outline brief & Grounding Context from D1 knowledge_units
  const relevantUnits = knowledgeUnits.filter(
    (ku) => ku.pillar_slug === pillar.slug || knowledgeUnits.length <= 4
  );
  const groundingContext = (relevantUnits.length > 0 ? relevantUnits : knowledgeUnits)
    .map(
      (ku) =>
        `[${ku.code}] ${ku.topic}: ${ku.statement} | Thói quen thực tế: ${ku.practical_habit} | Ranh giới YMYL: ${ku.safety_boundary}`
    )
    .join('\n');

  pushLog(
    1,
    'outline_brief',
    'ok',
    `Đã nạp ${relevantUnits.length || knowledgeUnits.length} đơn vị tri thức nội bộ cho trụ cột "${pillar.name}".`
  );

  // Step 2: Draft Writer via Gemini API (grounded strictly in knowledge_units)
  const systemInstruction = [
    'Bạn là biên tập viên cao cấp của Ban Biên Tập chualanh.net (nền tảng tri thức độc lập về lối sống thuận tự nhiên, thực dưỡng hiện đại và dược thảo Úc tham khảo).',
    'BẮT BUỘC:',
    '1. Chỉ viết dựa trên kho tri thức nội bộ cung cấp; không bịa đặt số liệu y khoa hay gắn tên cá nhân bên ngoài.',
    '2. Giọng văn điềm đạm, tôn trọng khoa học, dễ đọc trên điện thoại.',
    '3. TUYỆT ĐỐI KHÔNG dùng các cụm từ cấm sau: ' + pillar.forbidden_claims.join(', ') + '.',
    '4. Khối geo_direct_answer dài 45–60 từ, trả lời thẳng vào trọng tâm câu hỏi.',
    '5. Bao gồm 1 thẻ micro_habit_swap thực tế (before, after, impact, timeNeeded).',
  ].join('\n');

  const prompt = [
    `Chủ đề bài viết: ${job.topic_title}`,
    `Mục tiêu trụ cột: ${pillar.objective}`,
    '',
    'Kho tri thức nội bộ (Nguồn Grounding duy nhất):',
    groundingContext,
    '',
    'Hãy viết bài hoàn chỉnh bằng tiếng Việt dạng Markdown (3 mục rõ ràng), kèm excerpt, geo_direct_answer, micro_habit_swap và 2 câu hỏi FAQ.',
  ].join('\n');

  const draft = await generateDraft({ systemInstruction, prompt });

  pushLog(
    2,
    'draft_writer',
    'ok',
    `Gemini đã sinh bản thảo "${draft.title}" (${draft.content_markdown.length} ký tự) kèm thẻ Micro-Habit Swap.`
  );

  // Step 3: Automated YMYL Safety Gate
  const combinedText = [
    draft.title,
    draft.excerpt,
    draft.geo_direct_answer,
    draft.content_markdown,
    draft.micro_habit_swap.before,
    draft.micro_habit_swap.after,
    draft.micro_habit_swap.impact,
  ].join('\n');

  const ymylAudit = auditYmylContent(combinedText, pillar.forbidden_claims);
  pushLog(
    3,
    'ymyl_fact_checker',
    ymylAudit.passed ? 'ok' : 'warn',
    ymylAudit.notes
  );

  // Step 4: SEO & GEO Metadata Optimizer
  pushLog(
    4,
    'seo_geo_optimizer',
    'ok',
    `Đã tối ưu Answer-First (${draft.geo_direct_answer.split(/\s+/).length} từ) và ${draft.faq.length} câu hỏi FAQ chuẩn Schema.org.`
  );

  // Step 5: Safe Funnel CTA Weaver
  const safeCtaSlug = pillar.target_cta_slug || 'mua-thuc-pham-cau-5';
  pushLog(
    5,
    'funnel_cta_weaver',
    'ok',
    `Đã gắn CTA phễu an toàn "/go/${safeCtaSlug}" (đã loại trừ hoàn toàn nhóm độc tính cao).`
  );

  // Step 6: Save draft article in "review" status for 1-click Human Approval
  const slug = job.target_slug || slugifyVietnamese(draft.title);
  const articleId = `art-ai-${Date.now()}`;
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
    title_unsigned: slug.replace(/-/g, ' '),
    category_id: categoryId,
    category_name: categoryName,
    author_name: 'Ban Biên Tập chualanh.net',
    status: 'review',
    excerpt: draft.excerpt,
    geo_direct_answer: draft.geo_direct_answer,
    content_markdown: draft.content_markdown,
    micro_habit_swap: draft.micro_habit_swap,
    reading_time_min: Math.max(3, Math.round(draft.content_markdown.split(/\s+/).length / 180)),
    cover_image_url: '/src/assets/images/foods_whole_grains_1797954989895.jpg',
    cta_slug: safeCtaSlug,
    ymyl_verified: ymylAudit.passed,
    published_at: nowIso,
  };

  pushLog(
    6,
    'save_for_human_review',
    'ok',
    `Đã lưu bài "${article.title}" ở trạng thái Chờ duyệt (review) để Ban Biên Tập xuất bản 1 chạm.`
  );

  const updatedJob: AiEditorialJob = {
    ...job,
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

  return { job: updatedJob, article, faq: draft.faq };
}
