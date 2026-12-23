/**
 * src/worker/domain/articleAudit.ts
 * Bộ kiểm duyệt tự động YMYL, Phản biện đa chiều, Chống văn AI & Chống bịa nguồn cho chualanh.net
 * Thuần TypeScript (Web Standards) — không dùng fs/path/os, chạy mượt trên Cloudflare Workers Free.
 */

export type AuditSeverity = 'blocker' | 'warning';

export interface AuditIssue {
  code:
    | 'BRAND_LEAK'
    | 'YMYL_CURE_CLAIM'
    | 'YMYL_STOP_MEDS'
    | 'MISSING_HEALTH_SENSITIVE_FLAG'
    | 'CTA_NOT_LOCKED_HIGH_TOXICITY'
    | 'SHALLOW_WORD_COUNT'
    | 'MISSING_GEO_DIRECT_ANSWER'
    | 'MISSING_COUNTERPOINT'
    | 'MISSING_STORY_OR_EXPERIMENT'
    | 'MISSING_TABLE_OR_DIAGRAM'
    | 'AI_CLICHE_OVERUSE'
    | 'UNVERIFIED_CITATION_RISK';
  severity: AuditSeverity;
  message: string;
}

export interface ArticleReference {
  id: string;
  title: string;
  source: string;
  year?: number;
  url?: string;
  verified: boolean;
}

export interface ArticleAuditInput {
  articleNumber: number;
  slug: string;
  title: string;
  contentHtml: string;
  geoDirectAnswer: string;
  healthSensitive: boolean;
  riskLevel?: 'standard' | 'health_sensitive' | 'high_toxicity_risk';
  ctaLocked?: boolean;
  references?: ArticleReference[];
}

export interface ArticleAuditResult {
  passed: boolean;
  wordCount: number;
  blockers: AuditIssue[];
  warnings: AuditIssue[];
}

const BANNED_EXTERNAL_NAMES = [
  'nguyễn công hầu',
  'lương trùng hưng',
  'trần ngọc tài',
  'duy vo',
  'duy võ',
  'võ quốc duy',
  'clb100',
  '@clb100',
  '@quocduy2401',
  'tiến khang',
  'phúc thọ',
];

const AI_CLICHE_PATTERNS = [
  /trong cuộc sống hiện đại ngày nay/gi,
  /sức khỏe là vốn quý nhất của con người/gi,
  /không thể phủ nhận rằng/gi,
  /hy vọng bài viết trên đã mang lại/gi,
  /tóm lại,\s*việc/gi,
];

const YMYL_CURE_PATTERNS = [
  /chữa khỏi hoàn toàn/gi,
  /trị dứt điểm ung thư/gi,
  /cam kết hết bệnh 100%/gi,
  /thần dược chữa bách bệnh/gi,
];

const YMYL_STOP_MEDS_PATTERNS = [
  /hãy bỏ hẳn thuốc tây/gi,
  /tự ý ngưng thuốc bác sĩ/gi,
  /không cần đi bệnh viện nữa/gi,
];

function stripHtmlTags(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Loại bỏ các đoạn disclaimer y khoa hợp lệ trước khi quét từ khóa nhạy cảm
 * (tránh báo động giả khi bài viết nói "không chữa khỏi" hoặc "không tự ý ngưng thuốc").
 */
function stripSafeNegations(text: string): string {
  return text
    .replace(/không\s+(thể\s+)?(chữa khỏi|trị dứt điểm|thay thế thuốc)/gi, '')
    .replace(/tuyệt đối không\s+tự ý ngưng thuốc/gi, '')
    .replace(/đừng\s+tự ý ngưng thuốc/gi, '');
}

export function auditArticleDraft(input: ArticleAuditInput): ArticleAuditResult {
  const issues: AuditIssue[] = [];
  const plainText = stripHtmlTags(input.contentHtml);
  const wordCount = plainText ? plainText.split(/\s+/).length : 0;
  const normalizedAll = `${input.title} ${input.geoDirectAnswer} ${plainText}`.toLowerCase();
  const textWithoutNegations = stripSafeNegations(normalizedAll);

  // 1. Kiểm tra độc lập thương hiệu chualanh.net
  for (const banned of BANNED_EXTERNAL_NAMES) {
    if (normalizedAll.includes(banned)) {
      issues.push({
        code: 'BRAND_LEAK',
        severity: 'blocker',
        message: `Phát hiện tên cá nhân/kênh ngoài không được phép xuất hiện trên chualanh.net: "${banned}".`,
      });
    }
  }

  // 2. Kiểm tra ranh giới an toàn YMYL
  for (const regex of YMYL_CURE_PATTERNS) {
    if (regex.test(textWithoutNegations)) {
      issues.push({
        code: 'YMYL_CURE_CLAIM',
        severity: 'blocker',
        message: `Vi phạm YMYL: phát hiện ngôn từ cam kết chữa khỏi bệnh (${regex.source}).`,
      });
    }
  }

  for (const regex of YMYL_STOP_MEDS_PATTERNS) {
    if (regex.test(textWithoutNegations)) {
      issues.push({
        code: 'YMYL_STOP_MEDS',
        severity: 'blocker',
        message: `Vi phạm YMYL: phát hiện ngôn từ khuyên bỏ thuốc kê đơn/bệnh viện (${regex.source}).`,
      });
    }
  }

  if (input.articleNumber >= 24 && !input.healthSensitive) {
    issues.push({
      code: 'MISSING_HEALTH_SENSITIVE_FLAG',
      severity: 'blocker',
      message: `Bài ${input.articleNumber} thuộc nhóm chủ đề nhạy cảm sức khỏe, bắt buộc bật healthSensitive = true.`,
    });
  }

  if (input.riskLevel === 'high_toxicity_risk' && !input.ctaLocked) {
    issues.push({
      code: 'CTA_NOT_LOCKED_HIGH_TOXICITY',
      severity: 'blocker',
      message: 'Bài cảnh báo độc tính cao (ví dụ Bài 35) bắt buộc khóa cứng CTA (ctaLocked = true).',
    });
  }

  // 3. Kiểm tra độ sâu bài viết (Chống viết cạn)
  if (wordCount < 1800) {
    issues.push({
      code: 'SHALLOW_WORD_COUNT',
      severity: 'blocker',
      message: `Bài viết hiện có ${wordCount} từ, chưa đạt ngưỡng chuyên sâu tối thiểu 1.800 từ.`,
    });
  }

  // 4. Kiểm tra khối GEO Direct Answer (40–70 từ)
  const geoWords = input.geoDirectAnswer.trim().split(/\s+/).filter(Boolean).length;
  if (geoWords < 35 || geoWords > 75) {
    issues.push({
      code: 'MISSING_GEO_DIRECT_ANSWER',
      severity: 'warning',
      message: `GEO Direct Answer nên dài 40–60 từ (hiện tại: ${geoWords} từ) để tối ưu AI Overviews.`,
    });
  }

  // 5. Kiểm tra khối Phản biện đa chiều 4 nhịp
  const hasCounterpoint = /data-block=["']counterpoint["']/i.test(input.contentHtml);
  if (!hasCounterpoint) {
    issues.push({
      code: 'MISSING_COUNTERPOINT',
      severity: 'blocker',
      message: 'Thiếu khối Phản biện đa chiều (<aside class="cl-counterpoint" data-block="counterpoint">).',
    });
  }

  // 6. Kiểm tra khối Câu chuyện & Thể nghiệm
  const hasStory = /data-block=["']story["']/i.test(input.contentHtml);
  const hasExperiment = /data-block=["']experiment["']/i.test(input.contentHtml);
  if (!hasStory || !hasExperiment) {
    issues.push({
      code: 'MISSING_STORY_OR_EXPERIMENT',
      severity: 'blocker',
      message: 'Thiếu khối Tình huống điển hình (data-block="story") hoặc Thể nghiệm 3–7 ngày (data-block="experiment").',
    });
  }

  // 7. Kiểm tra bảng định lượng & biểu đồ SVG
  const hasStructuredTable = /<thead[\s\S]*?<tbody/i.test(input.contentHtml);
  const hasDiagram = /data-diagram-slug=|\[diagram\s+slug=/i.test(input.contentHtml);
  if (!hasStructuredTable || !hasDiagram) {
    issues.push({
      code: 'MISSING_TABLE_OR_DIAGRAM',
      severity: 'warning',
      message: 'Bài viết nên có đủ bảng đối chiếu <thead>/<tbody> và biểu đồ SVG trực quan.',
    });
  }

  // 8. Kiểm tra cụm từ sáo rỗng AI
  let clicheCount = 0;
  for (const pattern of AI_CLICHE_PATTERNS) {
    const matches = plainText.match(pattern);
    if (matches) clicheCount += matches.length;
  }
  if (clicheCount >= 2) {
    issues.push({
      code: 'AI_CLICHE_OVERUSE',
      severity: 'blocker',
      message: `Phát hiện ${clicheCount} cụm từ sáo rỗng kiểu văn mẫu AI. Hãy viết lại bằng tình huống đời thực.`,
    });
  }

  // 9. Kiểm tra rủi ro bịa nguồn nghiên cứu
  const mentionsStudy = /nghiên cứu\s+(năm\s+\d{4}|của\s+đại học|lâm sàng)/i.test(plainText);
  const hasReferences = Array.isArray(input.references) && input.references.length > 0;
  if (mentionsStudy && !hasReferences) {
    issues.push({
      code: 'UNVERIFIED_CITATION_RISK',
      severity: 'blocker',
      message: 'Bài viết nhắc tới nghiên cứu/số liệu học thuật nhưng references_json đang trống.',
    });
  }

  const blockers = issues.filter((i) => i.severity === 'blocker');
  const warnings = issues.filter((i) => i.severity === 'warning');

  return {
    passed: blockers.length === 0,
    wordCount,
    blockers,
    warnings,
  };
}