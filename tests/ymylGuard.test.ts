import { describe, expect, it } from 'vitest';
import { auditYmylContent, resolveSafeHerbCtaSlug } from '../src/shared/ymyl';
import { createInitialSeedState } from '../src/data/seedData';
import { runGroundedAiEditorialPipeline } from '../src/modules/ai-content-factory/domain/pipeline';

describe('YmylSafetyGuard & High-Toxicity CTA Blocking', () => {
  it('passes calm, educational macrobiotic copy without forbidden claims', () => {
    const result = auditYmylContent(
      'Nhai kỹ gạo lứt đỏ nấu mềm giúp giảm tải cho dạ dày và hỗ trợ nhịp tiêu hóa ổn định mỗi ngày.'
    );
    expect(result.passed).toBe(true);
    expect(result.flaggedTerms).toHaveLength(0);
  });

  it('blocks forbidden YMYL medical claims (case-insensitive)', () => {
    const result = auditYmylContent(
      'Sản phẩm THẦN DƯỢC này giúp Chữa Khỏi 100% và khuyên người bệnh bỏ ngay thuốc tây.'
    );
    expect(result.passed).toBe(false);
    expect(result.flaggedTerms).toContain('thần dược');
    expect(result.flaggedTerms).toContain('chữa khỏi 100%');
    expect(result.flaggedTerms).toContain('bỏ ngay thuốc tây');
  });

  it('strictly blocks purchase CTA when risk_level is high_toxicity_risk', () => {
    expect(
      resolveSafeHerbCtaSlug({
        risk_level: 'high_toxicity_risk',
        cta_slug: 'mua-hat-mo-dang',
      })
    ).toBeNull();

    expect(
      resolveSafeHerbCtaSlug({
        risk_level: 'moderate_caution',
        cta_slug: 'mua-liver-detox',
      })
    ).toBe('mua-liver-detox');

    expect(
      resolveSafeHerbCtaSlug({
        risk_level: 'low',
        cta_slug: 'mua-immune-reviver',
      })
    ).toBe('mua-immune-reviver');
  });

  it('executes 6-step grounded AI pipeline and strips CTA if YMYL or high-toxicity triggers', async () => {
    const seed = createInitialSeedState();
    const job = seed.aiJobs[0];
    const pillar = seed.aiPillars.find((p) => p.id === job.pillar_id)!;

    const safeRun = await runGroundedAiEditorialPipeline({
      job,
      pillar,
      knowledgeUnits: seed.knowledgeUnits,
      foods: seed.foods,
      herbs: seed.herbs,
      protocols: seed.protocols,
      templates: seed.aiTemplates,
      funnelCtas: seed.funnelCtas,
      generateDraft: async () => ({
        title: '7 ngày tập ăn gạo lứt đỏ êm bụng cho người mới',
        excerpt: 'Chuyển đổi từng bước nhẹ nhàng cho hệ tiêu hóa.',
        geo_direct_answer:
          'Người mới nên bắt đầu bằng 30% gạo lứt đỏ nấu mềm vào bữa trưa, nhai kỹ 40 lần để dạ dày thích nghi êm ái.',
        content_markdown: '## Bước 1\nNgâm gạo đủ 6 tiếng.\n## Bước 2\nNhai kỹ từng miếng.',
        micro_habit_swap: {
          before: 'Ăn cơm trắng nuốt nhanh',
          after: 'Pha 30% gạo lứt đỏ nấu mềm, nhai kỹ 40 lần',
          impact: 'Giảm đầy hơi và giữ năng lượng buổi chiều',
          timeNeeded: '15 phút',
        },
        faq: [{ q: 'Nên ngâm gạo lứt bao lâu?', a: 'Ngâm 6–8 tiếng rồi rửa sạch.' }],
      }),
    });

    expect(safeRun.job.step_logs).toHaveLength(6);
    expect(safeRun.job.ymyl_check_passed).toBe(true);
    expect(safeRun.article.cta_slug).toBe('mua-thuc-pham-cau-5');
    expect(safeRun.article.status).toBe('review');

    const unsafeRun = await runGroundedAiEditorialPipeline({
      job,
      pillar,
      knowledgeUnits: seed.knowledgeUnits,
      foods: seed.foods,
      herbs: seed.herbs,
      protocols: seed.protocols,
      templates: seed.aiTemplates,
      funnelCtas: seed.funnelCtas,
      generateDraft: async () => ({
        title: 'Cảnh báo hạt mơ đắng chứa Amygdalin',
        excerpt: 'Hồ sơ cảnh báo độc tính cao.',
        geo_direct_answer: 'Hạt mơ đắng chứa Amygdalin có nguy cơ ngộ độc cyanide.',
        content_markdown: '## Cảnh báo\nKhông tự ý dùng hạt mơ đắng.',
        micro_habit_swap: {
          before: 'Nghe mẹo truyền miệng thiếu kiểm chứng',
          after: 'Hỏi bác sĩ chuyên khoa trước mọi thay đổi',
          impact: 'An toàn sức khỏe tuyệt đối',
          timeNeeded: '5 phút',
        },
        faq: [{ q: 'Có nên dùng hạt mơ đắng?', a: 'Tuyệt đối không tự ý dùng.' }],
      }),
    });

    expect(unsafeRun.article.cta_slug).toBeNull();
    expect(unsafeRun.job.step_logs[4].status).toBe('warn');
  });
});
