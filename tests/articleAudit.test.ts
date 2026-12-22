import { describe, expect, it } from 'vitest';
import { auditArticleDraft } from '../src/shared/articleAudit';
import { createInitialSeedState } from '../src/data/seedData';

describe('Smart Article Audit Engine (SEO + GEO + YMYL)', () => {
  it('produces ZERO false positives on valid YMYL disclaimers like "không thay thế thuốc chữa bệnh"', () => {
    const report = auditArticleDraft({
      title: 'Cách chuẩn bị cháo gạo lứt đỏ ấm bụng cho bữa sáng gia đình',
      excerpt:
        'Hướng dẫn nấu cháo gạo lứt đỏ nguyên cám kết hợp muối mè nhạt giúp tiêu hóa nhẹ nhàng và ổn định năng lượng buổi sáng.',
      geo_direct_answer:
        'Cháo gạo lứt đỏ nguyên cám nấu mềm kèm muối mè rang nhạt là lựa chọn bữa sáng nhóm Câu 5 dễ tiêu hóa, giúp ổn định đường huyết sau ăn và làm ấm dạ dày. Nội dung chỉ mang tính tham khảo lối sống, không thay thế thuốc chữa bệnh hay chẩn đoán y khoa.',
      content_markdown: `## 1. Vì sao bữa sáng ấm quan trọng?\n\nHệ tiêu hóa cần sự ấm áp vào buổi sáng sớm sau giấc ngủ dài. Nội dung giáo dục này không thay thế thuốc chữa bệnh và không thay thế chẩn đoán bác sĩ chuyên khoa.\n\n## 2. Cách nấu cháo gạo lứt đỏ mềm mịn\n\nNgâm gạo lứt 4 giờ với vài hạt muối biển, nấu nồi áp suất tỉ lệ 1:5 rồi rắc muối mè đen rang mộc. Nhai chậm từng thìa giúp tuyến nước bọt tiết men tiêu hóa tự nhiên và giảm gánh nặng dạ dày suốt buổi sáng.\n\n## 3. Lắng nghe phản hồi sau 7 ngày\n\nBạn có thể điều chỉnh độ đặc loãng của cháo tùy thể trạng hiện tại và kết hợp uống trà Bancha ấm vào đầu giờ chiều.`,
      cover_image_url: '/api/files/media/article/demo.webp',
      micro_habit_swap: {
        before: 'Ăn bánh ngọt công nghiệp và cà phê sữa đá',
        after: 'Ăn cháo gạo lứt đỏ ấm kèm muối mè nhạt',
        impact: 'Nhẹ bụng và giữ năng lượng đều suốt buổi sáng',
        timeNeeded: '10 phút chuẩn bị',
      },
    });

    expect(report.blockers).toHaveLength(0);
    expect(report.ymylPassed).toBe(true);
    expect(report.score).toBeGreaterThanOrEqual(80);
  });

  it('blocks extreme medical claims ("chữa khỏi 100%", "bỏ thuốc tây") and reduces score', () => {
    const report = auditArticleDraft({
      title: 'Bí quyết chữa khỏi 100% bệnh mạn tính không cần gặp bác sĩ',
      excerpt: 'Chỉ cần ăn theo công thức này là bạn có thể bỏ thuốc tây ngay hôm nay.',
      geo_direct_answer: 'Công thức giúp chữa khỏi 100% và thay thế thuốc bác sĩ hoàn toàn.',
      content_markdown: '## 1. Giới thiệu\n\nBài viết cam kết trị dứt điểm ung thư trong 7 ngày.',
      cover_image_url: '',
      micro_habit_swap: null,
    });

    expect(report.ymylPassed).toBe(false);
    expect(report.blockers.length).toBeGreaterThan(0);
    expect(report.blockers.some((b) => b.code === 'YMYL_FORBIDDEN_CLAIM')).toBe(true);
    expect(report.score).toBeLessThan(65);
  });

  it('merges full real catalog (14+ herbs, 13+ foods, 4+ conditions) and keeps high_toxicity_risk CTA locked', () => {
    const seed = createInitialSeedState();
    expect(seed.herbs.length).toBeGreaterThanOrEqual(14);
    expect(seed.foods.length).toBeGreaterThanOrEqual(13);
    expect(seed.conditions.length).toBeGreaterThanOrEqual(4);
    expect(seed.glossaryTerms.length).toBeGreaterThanOrEqual(15);
    expect(seed.diagrams.length).toBeGreaterThanOrEqual(3);

    const highRiskHerbs = seed.herbs.filter((h) => h.risk_level === 'high_toxicity_risk');
    expect(highRiskHerbs.length).toBeGreaterThanOrEqual(1);
    for (const h of highRiskHerbs) {
      expect(h.cta_slug).toBeNull();
    }
  });
});
