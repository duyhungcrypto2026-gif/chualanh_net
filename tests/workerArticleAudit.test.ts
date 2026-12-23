import { describe, expect, it } from 'vitest';
import { auditArticleDraft } from '../src/worker/domain/articleAudit';

function buildDeepHtml(extraHtml = ''): string {
  const fillerSentence =
    'Chuyển sang cơm gạo lứt đỏ nguyên cám kết hợp canh củ sen nấu mềm, nhai kỹ từng miếng và ngủ trước khung giờ vàng 22 giờ giúp hệ tiêu hóa nhẹ nhàng hơn mỗi ngày.';
  const bodyParagraphs = Array.from({ length: 65 }, (_, idx) => `<p>${idx + 1}. ${fillerSentence}</p>`).join('\n');
  return `
    <h2>1. Bối cảnh bữa ăn thực tế</h2>
    <aside class="cl-story" data-block="story"><p>Một gia đình tại TP.HCM đổi bữa tối muộn sang ăn nhẹ trước 18h30.</p></aside>
    ${bodyParagraphs}
    <aside class="cl-counterpoint" data-block="counterpoint"><p>Phản biện 4 nhịp: Nội dung này không thể chữa khỏi bệnh mạn tính và tuyệt đối không tự ý ngưng thuốc bác sĩ kê đơn.</p></aside>
    <table><thead><tr><th>Nhóm</th><th>Gợi ý</th></tr></thead><tbody><tr><td>Câu 5</td><td>Gạo lứt đỏ</td></tr></tbody></table>
    <div data-diagram-slug="thap-thuc-pham-cau-5"></div>
    <aside class="cl-experiment" data-block="experiment"><p>Thể nghiệm 7 ngày: ghi chép giấc ngủ và độ ấm bụng.</p></aside>
    ${extraHtml}
  `;
}

const VALID_GEO_ANSWER =
  'Chuyển dần sang bữa cơm ngũ cốc nguyên hạt nhóm Câu số 5, nhai kỹ mỗi miếng và kết thúc bữa tối trước 18 giờ 30 giúp giảm áp lực tiêu hóa ban đêm và hỗ trợ giấc ngủ sâu hơn. Nội dung chỉ mang tính giáo dục lối sống, không thay thế thuốc hay phác đồ bác sĩ.';

describe('Worker Domain Article Audit (src/worker/domain/articleAudit.ts)', () => {
  it('passes a deep, compliant article with safe YMYL negations and structured blocks', () => {
    const res = auditArticleDraft({
      articleNumber: 12,
      slug: 'bat-dau-thuc-duong-hien-dai',
      title: 'Bắt đầu thực dưỡng hiện đại trong 7 ngày nhẹ nhàng',
      contentHtml: buildDeepHtml(),
      geoDirectAnswer: VALID_GEO_ANSWER,
      healthSensitive: false,
      riskLevel: 'standard',
    });

    expect(res.passed).toBe(true);
    expect(res.wordCount).toBeGreaterThanOrEqual(1800);
    expect(res.blockers).toHaveLength(0);
    expect(res.warnings).toHaveLength(0);
  });

  it('blocks brand leaks, YMYL cure/stop-meds claims deterministically across repeated calls', () => {
    const failingInput = {
      articleNumber: 35,
      slug: 'bai-canh-bao-doc-tinh',
      title: 'Cảnh báo bài viết có tên Tiến Khang và cam kết chữa khỏi hoàn toàn',
      contentHtml: '<p>Hãy bỏ hẳn thuốc tây ngay lập tức theo hướng dẫn của CLB100.</p>',
      geoDirectAnswer: 'Quá ngắn.',
      healthSensitive: false,
      riskLevel: 'high_toxicity_risk' as const,
      ctaLocked: false,
    };

    const run1 = auditArticleDraft(failingInput);
    const run2 = auditArticleDraft(failingInput);

    for (const res of [run1, run2]) {
      expect(res.passed).toBe(false);
      const codes = res.blockers.map((b) => b.code);
      expect(codes).toContain('BRAND_LEAK');
      expect(codes).toContain('YMYL_CURE_CLAIM');
      expect(codes).toContain('YMYL_STOP_MEDS');
      expect(codes).toContain('MISSING_HEALTH_SENSITIVE_FLAG');
      expect(codes).toContain('CTA_NOT_LOCKED_HIGH_TOXICITY');
      expect(codes).toContain('SHALLOW_WORD_COUNT');
      expect(codes).toContain('MISSING_COUNTERPOINT');
      expect(codes).toContain('MISSING_STORY_OR_EXPERIMENT');
    }
  });

  it('blocks AI cliche overuse and unverified academic citations when references are empty', () => {
    const res = auditArticleDraft({
      articleNumber: 25,
      slug: 'nhip-sinh-hoc-giac-ngu',
      title: 'Nhịp sinh học và giấc ngủ sâu',
      contentHtml: buildDeepHtml(
        '<p>Trong cuộc sống hiện đại ngày nay, không thể phủ nhận rằng sức khỏe là vốn quý nhất của con người. Nghiên cứu năm 2024 cho thấy ngủ sớm rất tốt.</p>'
      ),
      geoDirectAnswer: VALID_GEO_ANSWER,
      healthSensitive: true,
      references: [],
    });

    const codes = res.blockers.map((b) => b.code);
    expect(codes).toContain('AI_CLICHE_OVERUSE');
    expect(codes).toContain('UNVERIFIED_CITATION_RISK');

    // Once verified references are provided and cliches removed, it passes
    const cleanRes = auditArticleDraft({
      articleNumber: 25,
      slug: 'nhip-sinh-hoc-giac-ngu',
      title: 'Nhịp sinh học và giấc ngủ sâu',
      contentHtml: buildDeepHtml('<p>Nghiên cứu năm 2024 ghi nhận mối liên hệ giữa giờ ăn tối và melatonin.</p>'),
      geoDirectAnswer: VALID_GEO_ANSWER,
      healthSensitive: true,
      references: [
        {
          id: 'ref-1',
          title: 'Circadian Timing of Eating and Sleep Quality',
          source: 'Sleep Medicine Reviews',
          year: 2024,
          verified: true,
        },
      ],
    });
    expect(cleanRes.passed).toBe(true);
  });
});
