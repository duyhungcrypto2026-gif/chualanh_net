import { auditYmylContent, normalizeForYmylMatch } from './ymyl';
import type { ArticleAuditItem, ArticleAuditReport, MicroHabitSwap } from './types';

/**
 * Valid YMYL disclaimer & negation phrases that MUST be stripped before scanning
 * for forbidden medical claims so legitimate disclaimers never cause false positives.
 */
export const SAFE_DISCLAIMER_EXCLUSIONS: readonly string[] = [
  'không thay thế thuốc chữa bệnh',
  'không phải là thuốc và không có tác dụng thay thế thuốc chữa bệnh',
  'không thay thế chẩn đoán, đơn thuốc hoặc phác đồ điều trị của bác sĩ',
  'không thay thế chẩn đoán hoặc điều trị của bác sĩ',
  'không thay thế phác đồ điều trị của bác sĩ',
  'không thay thế tư vấn y khoa',
  'không thay thế đơn thuốc',
  'không thay thế hóa trị',
  'không phải thần dược',
  'không khuyến nghị tự ý bỏ thuốc tây',
  'không tự ý bỏ thuốc tây',
  'tuyệt đối không bỏ thuốc tây',
  'tuyệt đối không ngưng thuốc tây',
  'không tự ý ngưng thuốc bác sĩ kê đơn',
  'không hứa hẹn chữa khỏi 100%',
  'không cam kết chữa khỏi 100%',
  'không có chuyện chữa khỏi 100%',
  'không sử dụng hạt mơ đắng trị bệnh',
  'không dùng hạt mơ đắng trị bệnh',
];

const SENSITIVE_MEDICAL_KEYWORDS: readonly string[] = [
  'ung thư',
  'hóa trị',
  'xạ trị',
  'tiểu đường',
  'cao huyết áp',
  'suy thận',
  'đột quỵ',
  'tim mạch',
];

const DISCLAIMER_PRESENCE_MARKERS: readonly string[] = [
  'bác sĩ',
  'y khoa',
  'không thay thế',
  'tham khảo',
];

export interface ArticleAuditInput {
  title: string;
  excerpt?: string;
  geo_direct_answer?: string;
  content_markdown: string;
  cover_image_url?: string | null;
  micro_habit_swap?: Partial<MicroHabitSwap> | null;
  extraForbiddenClaims?: string[];
}

export function stripSafeDisclaimers(text: string): string {
  let cleaned = normalizeForYmylMatch(text);
  for (const phrase of SAFE_DISCLAIMER_EXCLUSIONS) {
    const normPhrase = normalizeForYmylMatch(phrase);
    if (normPhrase) {
      cleaned = cleaned.split(normPhrase).join(' ');
    }
  }
  return cleaned.replace(/\s+/g, ' ').trim();
}

export function countVietnameseWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

/**
 * Smart deterministic editorial + YMYL scoring engine (0–100) with zero false positives
 * on legitimate medical disclaimers.
 */
export function auditArticleDraft(input: ArticleAuditInput): ArticleAuditReport {
  const blockers: ArticleAuditItem[] = [];
  const warnings: ArticleAuditItem[] = [];
  const passes: ArticleAuditItem[] = [];
  let score = 100;

  const title = (input.title || '').trim();
  const geoAnswer = (input.geo_direct_answer || '').trim();
  const markdown = (input.content_markdown || '').trim();
  const combinedRaw = `${title} ${input.excerpt || ''} ${geoAnswer} ${markdown}`;

  // 1. YMYL Forbidden Claims Scan (after stripping valid disclaimers)
  const sanitizedForYmyl = stripSafeDisclaimers(combinedRaw);
  const ymylRes = auditYmylContent(sanitizedForYmyl, input.extraForbiddenClaims || []);
  if (!ymylRes.passed) {
    blockers.push({
      code: 'YMYL_FORBIDDEN_CLAIM',
      label: 'Vi phạm ranh giới an toàn YMYL hoặc thương hiệu độc lập',
      detail: `Phát hiện cụm từ bị cấm: ${ymylRes.flaggedTerms.join(', ')}.`,
    });
    score -= 40;
  } else {
    passes.push({
      code: 'YMYL_CLEAN',
      label: 'Đạt chuẩn an toàn YMYL & độc lập thương hiệu',
      detail: 'Không có tuyên bố chữa khỏi cực đoan hay đề cập nguồn ngoài.',
    });
  }

  // 2. Title length check
  if (title.length < 15) {
    blockers.push({
      code: 'TITLE_TOO_SHORT',
      label: 'Tiêu đề bài viết quá ngắn',
      detail: 'Tiêu đề nên từ 25–75 ký tự để rõ nghĩa trên Google và AI Overviews.',
    });
    score -= 15;
  } else if (title.length > 85) {
    warnings.push({
      code: 'TITLE_TOO_LONG',
      label: 'Tiêu đề hơi dài (> 85 ký tự)',
      detail: `Hiện tại ${title.length} ký tự — nên rút gọn dưới 75 ký tự để không bị cắt trên kết quả tìm kiếm.`,
    });
    score -= 5;
  } else {
    passes.push({
      code: 'TITLE_OK',
      label: 'Độ dài tiêu đề đạt chuẩn SEO',
      detail: `${title.length} ký tự — gọn rõ cho cả điện thoại và Google Search.`,
    });
  }

  // 3. GEO Direct Answer (40–60 words ideal)
  const geoWords = countVietnameseWords(geoAnswer);
  if (geoWords === 0) {
    blockers.push({
      code: 'GEO_MISSING',
      label: 'Thiếu khối trả lời trực diện GEO (Answer-First)',
      detail: 'Cần đoạn tóm tắt 40–60 từ ở đầu bài để AI Search trích dẫn chính xác.',
    });
    score -= 15;
  } else if (geoWords < 30 || geoWords > 70) {
    warnings.push({
      code: 'GEO_WORD_COUNT',
      label: 'Độ dài khối GEO Answer-First chưa tối ưu',
      detail: `Hiện có ${geoWords} từ (khuyến nghị 40–60 từ).`,
    });
    score -= 8;
  } else {
    passes.push({
      code: 'GEO_OK',
      label: 'Khối GEO Answer-First đạt chuẩn trích dẫn AI',
      detail: `${geoWords} từ — vừa gọn trong ngưỡng tối ưu 40–60 từ.`,
    });
  }

  // 4. H2 Heading Structure
  const h2Matches = markdown.match(/^##\s+.+$/gm) || [];
  if (h2Matches.length < 2) {
    warnings.push({
      code: 'H2_STRUCTURE',
      label: 'Cấu trúc mục lục (H2) còn mỏng',
      detail: `Mới có ${h2Matches.length} tiêu đề H2 — nên có ít nhất 2 mục H2 để tự động sinh Mục lục (Auto-TOC).`,
    });
    score -= 8;
  } else {
    passes.push({
      code: 'H2_OK',
      label: `Cấu trúc mục lục rõ ràng (${h2Matches.length} mục H2)`,
      detail: 'Đủ điều kiện tự động hiển thị Auto-TOC trên trang đọc.',
    });
  }

  // 5. Cover Image
  if (!input.cover_image_url || !input.cover_image_url.trim()) {
    warnings.push({
      code: 'COVER_MISSING',
      label: 'Chưa gắn ảnh bìa chuẩn R2',
      detail: 'Nên tải hoặc chọn ảnh bìa từ thư viện chualanh-r2 để tối ưu OpenGraph.',
    });
    score -= 7;
  } else {
    passes.push({
      code: 'COVER_OK',
      label: 'Đã gắn ảnh bìa',
      detail: 'Sẵn sàng hiển thị trên thẻ bài viết và chia sẻ mạng xã hội.',
    });
  }

  // 6. Micro-Habit Swap Card
  const swap = input.micro_habit_swap;
  if (!swap || !swap.before?.trim() || !swap.after?.trim()) {
    warnings.push({
      code: 'MICRO_HABIT_MISSING',
      label: 'Chưa điền thẻ Đổi Thói Quen Nhỏ (MicroHabitSwapCard)',
      detail: 'Bổ sung thẻ đổi thói quen giúp độc giả bấm "Tôi sẽ thử hôm nay" lưu vào Checklist 7 ngày.',
    });
    score -= 8;
  } else {
    passes.push({
      code: 'MICRO_HABIT_OK',
      label: 'Có thẻ Đổi Thói Quen Nhỏ 1 chạm',
      detail: 'Cho phép độc giả chuyển hóa bài đọc thành hành động ngay trong Checklist.',
    });
  }

  // 7. Sensitive medical topic check -> ensure explicit reminder to consult physician
  const normRaw = normalizeForYmylMatch(combinedRaw);
  const foundSensitive = SENSITIVE_MEDICAL_KEYWORDS.filter((kw) =>
    normRaw.includes(normalizeForYmylMatch(kw))
  );
  if (foundSensitive.length > 0) {
    const hasDisclaimerMarker = DISCLAIMER_PRESENCE_MARKERS.some((m) =>
      normRaw.includes(normalizeForYmylMatch(m))
    );
    if (!hasDisclaimerMarker) {
      warnings.push({
        code: 'SENSITIVE_TOPIC_NO_DISCLAIMER',
        label: 'Đề cập chủ đề bệnh lý nhạy cảm chưa có câu nhắc tham khảo bác sĩ',
        detail: `Bài có nhắc tới (${foundSensitive.join(', ')}) — nên thêm rõ câu nhắc tham vấn bác sĩ chuyên khoa.`,
      });
      score -= 10;
    } else {
      passes.push({
        code: 'SENSITIVE_TOPIC_SAFE',
        label: 'Chủ đề nhạy cảm đã có khuyến nghị đồng hành cùng bác sĩ',
        detail: `Đã phát hiện lời nhắc y khoa đi kèm từ khóa: ${foundSensitive.join(', ')}.`,
      });
    }
  }

  // 8. AI Cliché overuse check (sync with worker/domain/articleAudit.ts)
  const aiClichePatterns = [
    /trong cuộc sống hiện đại ngày nay/gi,
    /sức khỏe là vốn quý nhất của con người/gi,
    /không thể phủ nhận rằng/gi,
    /hy vọng bài viết trên đã mang lại/gi,
    /tóm lại,\s*việc/gi,
  ];
  let clicheCount = 0;
  for (const pattern of aiClichePatterns) {
    const matches = combinedRaw.match(pattern);
    if (matches) clicheCount += matches.length;
  }
  if (clicheCount >= 2) {
    blockers.push({
      code: 'AI_CLICHE_OVERUSE',
      label: `Phát hiện ${clicheCount} cụm từ sáo rỗng kiểu văn mẫu AI`,
      detail: 'Hãy viết lại bằng tình huống đời thực và trải nghiệm bếp ăn tự nhiên.',
    });
    score -= 15;
  } else if (clicheCount === 1) {
    warnings.push({
      code: 'AI_CLICHE_SINGLE',
      label: 'Phát hiện 1 cụm từ mang sắc thái văn mẫu AI',
      detail: 'Nên diễn đạt tự nhiên và cụ thể hơn để giữ giọng văn biên tập độc lập.',
    });
    score -= 4;
  }

  // 9. Unverified citation risk check
  const mentionsStudy = /nghiên cứu\s+(năm\s+\d{4}|của\s+đại học|lâm sàng)/i.test(combinedRaw);
  const hasInlineCitation = /https?:\/\/|doi\.org|pubmed|tga\.gov\.au|who\.int|nguồn tham khảo/i.test(
    combinedRaw
  );
  if (mentionsStudy && !hasInlineCitation) {
    warnings.push({
      code: 'UNVERIFIED_CITATION_RISK',
      label: 'Nhắc tới nghiên cứu học thuật nhưng chưa gắn nguồn đối chiếu',
      detail: 'Cần bổ sung nguồn tham khảo xác thực (references_json hoặc liên kết tổ chức y khoa) để chống bịa nguồn.',
    });
    score -= 10;
  }

  return {
    score: Math.max(0, Math.min(100, score)),
    ymylPassed: ymylRes.passed,
    flaggedTerms: ymylRes.flaggedTerms,
    blockers,
    warnings,
    passes,
  };
}
